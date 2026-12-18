import type { ClientConfig } from "../shared/config";
import type { Changes } from "../shared/history";
import type { Intent, Op } from "../shared/ops";
import { isOutcome, settle } from "../shared/outcome";

export { ConflictError } from "../shared/outcome";

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export interface Backend {
  changes: () => Promise<Changes>;
  config: () => Promise<ClientConfig>;
  edit: (
    file: string,
    hash: string,
    intent: Intent,
    group?: string
  ) => Promise<{ hash: string; ops: Op[] }>;
  history?: (file: string) => Promise<{
    entries: { afterHash: string; group?: string; timestamp: number }[];
  }>;
  open?: (file: string, line: number) => Promise<void>;
  redo: (file: string) => Promise<{ hash: string }>;
  revert: (
    file?: string,
    index?: number
  ) => Promise<{ reverted: string[]; skipped: string[] }>;
  routes?: () => Promise<{ routes: string[] }>;
  source: (file: string) => Promise<{ source: string; hash: string }>;
  undo: (file: string) => Promise<{ hash: string }>;
  upload: (file: File) => Promise<{ url: string }>;
}

const injected = (
  globalThis as typeof globalThis & {
    __onpage?: { open?: boolean; token?: string; url?: string };
  }
).__onpage;

const envUrl =
  typeof process === "undefined"
    ? undefined
    : process.env.NEXT_PUBLIC_ONPAGE_URL;
const envToken =
  typeof process === "undefined"
    ? undefined
    : process.env.NEXT_PUBLIC_ONPAGE_TOKEN;
const envOpen =
  typeof process === "undefined"
    ? undefined
    : process.env.NEXT_PUBLIC_ONPAGE_OPEN;

const url = envUrl ?? injected?.url;
const sidecarToken = envToken ?? injected?.token ?? "";
const sidecarOpen = envOpen !== "false" && injected?.open !== false;

const UPLOAD_TIMEOUT = 120_000;

export const configured = Boolean(url);

const post = (body: unknown): RequestInit => ({
  body: JSON.stringify(body),
  headers: { "content-type": "application/json" },
  method: "POST",
});

export function sidecarBackend(
  address: string,
  token: string,
  canOpen = true
): Backend {
  const open = async (file: string, line: number) => {
    const params = new URLSearchParams({
      column1: "1",
      file,
      line1: String(line),
    });
    const nextResponse = await fetch(`/__nextjs_launch-editor?${params}`).catch(
      () => null
    );
    if (nextResponse?.ok) {
      return;
    }
    await request("/open", post({ file, line }));
  };
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${address}${path}`, {
      ...init,
      headers: { "x-onpage-token": token, ...init.headers },
    });
    const body = (await response.json().catch(() => ({}))) as T & {
      error?: string;
    };
    if (isOutcome(body)) {
      settle(body);
    }
    if (!response.ok) {
      throw new Error(body.error ?? `onpage: ${response.status}`);
    }
    return body;
  }

  return {
    changes: () => request<Changes>("/changes"),
    config: () => request<ClientConfig>("/config"),
    edit: (file, hash, intent, group) =>
      request<{ hash: string; ops: Op[] }>(
        "/edit",
        post({ file, group, hash, intent })
      ),
    history: (file) =>
      request<{
        entries: { afterHash: string; group?: string; timestamp: number }[];
      }>(`/history?file=${encodeURIComponent(file)}`),
    ...(canOpen ? { open } : {}),
    redo: (file) => request<{ hash: string }>("/redo", post({ file })),
    revert: (file, index) =>
      file
        ? request<{ reverted: string[]; skipped: string[] }>(
            "/revert",
            post({ file, index })
          )
        : request<{ reverted: string[]; skipped: string[] }>("/revert", {
            method: "POST",
          }),
    routes: () => request<{ routes: string[] }>("/routes"),
    source: (file) =>
      request<{ source: string; hash: string }>(
        `/source?file=${encodeURIComponent(file)}`
      ),
    undo: (file) => request<{ hash: string }>("/undo", post({ file })),
    upload: async (file) => {
      let response: Response;
      try {
        response = await fetch(`${address}/upload`, {
          body: file,
          headers: {
            "content-type": file.type || "application/octet-stream",
            "x-onpage-name": encodeURIComponent(file.name),
            "x-onpage-token": token,
          },
          method: "POST",
          signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
        });
      } catch (error) {
        throw new Error(
          error instanceof DOMException && error.name === "TimeoutError"
            ? "The upload took too long. Check that `next dev` is still running."
            : errorText(error),
          { cause: error }
        );
      }
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        url?: string;
      };
      if (!(response.ok && body.url)) {
        throw new Error(body.error ?? `onpage: ${response.status}`);
      }
      return { url: body.url };
    },
  };
}

export const sidecar = sidecarBackend(url ?? "", sidecarToken, sidecarOpen);
