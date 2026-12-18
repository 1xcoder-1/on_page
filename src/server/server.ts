import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import path from "node:path";
import { clientConfig, type OnpageOptions } from "../shared/config";
import { hashSource } from "../shared/hash";
import { EditHistory, type FileStore } from "../shared/history";
import type { Intent } from "../shared/ops";
import type { Outcome } from "../shared/outcome";

export type { ClientConfig, OnpageOptions } from "../shared/config";

export interface Sidecar {
  token: string;
  url: string;
}

interface SidecarStart {
  options: string;
  promise: Promise<void>;
}

const shared = globalThis as typeof globalThis & {
  __onpageSidecars?: Map<string, SidecarStart>;
};

export function startSidecarOnce(
  root: string,
  options: OnpageOptions
): Promise<void> {
  const resolved = path.resolve(root);
  const sidecars = shared.__onpageSidecars ?? new Map<string, SidecarStart>();
  shared.__onpageSidecars = sidecars;
  const signature = JSON.stringify(options);
  const existing = sidecars.get(resolved);
  if (existing?.options === signature) {
    return existing.promise;
  }

  const entry: SidecarStart = {
    options: signature,
    promise: Promise.resolve(),
  };
  const promise = (existing?.promise ?? Promise.resolve())
    .then(() => startSidecar(resolved, options))
    .catch((error: unknown) => {
      if (sidecars.get(resolved) === entry) {
        sidecars.delete(resolved);
      }
      console.error(
        `onpage: ${error instanceof Error ? error.message : String(error)}`
      );
    });
  entry.promise = promise;
  sidecars.set(resolved, entry);
  return promise;
}

export function sidecarAddress(root: string): Sidecar {
  const port =
    20_000 + (Number.parseInt(hashSource(root).slice(0, 6), 16) % 20_000);
  return { token: persistentToken(root), url: `http://127.0.0.1:${port}` };
}

export async function startSidecar(
  root: string,
  options: OnpageOptions
): Promise<void> {
  const { url, token } = sidecarAddress(root);
  const port = Number(new URL(url).port);
  if (await listen(port, root, token, options)) {
    return;
  }
  if (await isOurs(url, root)) {
    const response = await fetch(`${url}/configure`, {
      body: JSON.stringify(options),
      headers: { "content-type": "application/json", "x-onpage-token": token },
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(
        `Couldn't configure the existing sidecar (${response.status}).`
      );
    }
    return;
  }
  throw new Error(
    `port ${port} is taken by something else. Free it and restart your dev server.`
  );
}

function persistentToken(root: string): string {
  const file = path.join(root, "node_modules", ".cache", "onpage", "token");
  try {
    return readFileSync(file, "utf8").trim();
  } catch {
    // The token is written below on the first run.
  }
  const token = randomBytes(24).toString("hex");
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, token);
  } catch (error) {
    throw new Error(
      `can't write its token to ${path.relative(root, file)}. It is what stops other pages from editing your files, so the sidecar won't start without it.`,
      { cause: error }
    );
  }
  return token;
}

async function isOurs(url: string, root: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}/health`);
    const body = (await response.json()) as { name?: string; site?: string };
    return body.name === "onpage" && body.site === hashSource(root);
  } catch {
    return false;
  }
}

function listen(
  port: number,
  root: string,
  token: string,
  options: OnpageOptions
): Promise<boolean> {
  const context: Context = {
    history: new EditHistory(fileStore(root)),
    options,
    root,
    token,
  };
  const server = createServer((req, res) => {
    handle(req, res, context).catch((error: unknown) => {
      const status = error instanceof FileError ? error.status : 500;
      send(res, status, {
        error: error instanceof Error ? error.message : String(error),
      });
    });
  });

  return new Promise((resolve) => {
    server.once("error", () => resolve(false));
    server.listen(port, "127.0.0.1", () => {
      server.unref();
      resolve(true);
    });
  });
}

interface Context {
  history: EditHistory;
  options: OnpageOptions;
  root: string;
  token: string;
}

const IMAGE_NAME = /^[a-z0-9-]+-[a-f0-9]{10}\.[a-z0-9]+$/;

function fileStore(root: string): FileStore {
  return {
    read: async (file) => {
      const source = await readFile(path.join(root, file), "utf8");
      return { hash: hashSource(source), source };
    },
    write: async (file, source) => {
      await writeFile(path.join(root, file), source);
      return hashSource(source);
    },
  };
}

const PRIVATE_HOST =
  /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost|.+\.local|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;

function isPrivateOrigin(origin: string): boolean {
  try {
    return PRIVATE_HOST.test(new URL(origin).hostname);
  } catch {
    return false;
  }
}

function uploadBase(context: Context): string {
  return path.posix.join("/", context.options.uploads?.url ?? "/uploads");
}

function isUploadRequest(req: IncomingMessage, context: Context): boolean {
  return (
    req.method === "GET" &&
    new URL(req.url ?? "/", "http://127.0.0.1").pathname.startsWith(
      `${uploadBase(context)}/`
    )
  );
}

function mayRequest(req: IncomingMessage, context: Context): boolean {
  return (
    req.headers["x-onpage-token"] === context.token ||
    isUploadRequest(req, context)
  );
}

async function handle(
  req: IncomingMessage,
  res: ServerResponse,
  context: Context
) {
  const origin = req.headers.origin;
  if (origin && isPrivateOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader(
      "Access-Control-Allow-Headers",
      "content-type, x-onpage-name, x-onpage-token"
    );
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

    res.setHeader("Access-Control-Allow-Private-Network", "true");
  }
  if (req.method === "OPTIONS") {
    return send(res, 204);
  }

  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  if (url.pathname === "/health") {
    return send(res, 200, { name: "onpage", site: hashSource(context.root) });
  }

  if (isUploadRequest(req, context)) {
    return serveUpload(
      res,
      context,
      url.pathname.slice(uploadBase(context).length + 1)
    );
  }
  if (origin && !isPrivateOrigin(origin)) {
    return send(res, 403, { error: "Origin not allowed." });
  }
  if (!mayRequest(req, context)) {
    return send(res, 401, { error: "Bad token." });
  }

  switch (`${req.method} ${url.pathname}`) {
    case "GET /config":
      return send(res, 200, clientConfig(context.options));

    case "POST /configure":
      if (origin) {
        return send(res, 403, {
          error: "Only the Next config can reconfigure the sidecar.",
        });
      }
      context.options = JSON.parse(
        await readBody(req, 100_000)
      ) as OnpageOptions;
      return send(res, 204);

    case "GET /source": {
      const file = resolveFile(context.root, url.searchParams.get("file"));
      return send(res, 200, await context.history.source(file));
    }

    case "POST /edit": {
      const body = JSON.parse(await readBody(req, 5_000_000)) as {
        file: string;
        hash: string;
        intent: Intent;
        group?: string;
      };
      const file = resolveFile(context.root, body.file);
      return reply(
        res,
        await context.history.edit(file, body.hash, body.intent, body.group)
      );
    }

    case "POST /upload": {
      const name = decoded(req.headers["x-onpage-name"]);
      let data: Buffer;
      try {
        data = await readBuffer(
          req,
          IMAGE_LIMIT,
          "That image is too large. Keep it under 20 MB."
        );
      } catch (error) {
        return send(res, 413, {
          error:
            error instanceof Error ? error.message : "That image is too large.",
        });
      }
      try {
        return send(
          res,
          200,
          await saveImage(context.root, name, data, context.options.uploads)
        );
      } catch (error) {
        return send(res, 415, {
          error:
            error instanceof Error
              ? error.message
              : "Couldn't save that image.",
        });
      }
    }

    case "POST /undo": {
      const body = JSON.parse(await readBody(req, 10_000)) as { file: string };
      return reply(
        res,
        await context.history.undo(resolveFile(context.root, body.file))
      );
    }

    case "POST /redo": {
      const body = JSON.parse(await readBody(req, 10_000)) as { file: string };
      return reply(
        res,
        await context.history.redo(resolveFile(context.root, body.file))
      );
    }

    case "GET /changes":
      return send(res, 200, context.history.changes());

    case "GET /history": {
      const file = resolveFile(
        context.root,
        url.searchParams.get("file") ?? ""
      );
      return send(res, 200, { entries: context.history.fileHistory(file) });
    }

    case "GET /routes":
      return send(res, 200, { routes: await collectRoutes(context.root) });

    case "POST /highlight":
      return handleHighlight(req, res, context);

    case "POST /open":
      return handleOpen(req, res, context);

    case "POST /revert":
      return handleRevert(req, res, context);

    default:
      return send(res, 404, { error: "Not found." });
  }
}

async function handleOpen(
  req: IncomingMessage,
  res: ServerResponse,
  context: Context
) {
  const body = JSON.parse(await readBody(req, 10_000)) as {
    file: string;
    line?: number;
  };
  const resolved = resolveFile(context.root, body.file);
  const line = Math.max(1, Number(body.line) || 1);
  const editor = process.env.VISUAL || process.env.EDITOR || "code";
  const target = `${resolved}:${line}`;
  const args = /\b(?:code|cursor|codium|windsurf)(?:\.cmd|\.exe)?$/i.test(
    editor
  )
    ? ["-g", target]
    : [target];
  try {
    const child = spawn(editor, args, {
      detached: true,
      shell: process.platform === "win32",
      stdio: "ignore",
    });
    child.unref();
    return send(res, 200, { ok: true });
  } catch (error) {
    return send(res, 500, {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function handleHighlight(
  req: IncomingMessage,
  res: ServerResponse,
  context: Context
) {
  const body = JSON.parse(await readBody(req, 100_000)) as {
    code: string;
    language?: string;
    meta?: string;
  };
  const tokens = context.options.highlight
    ? await context.options.highlight(body.code, body.language ?? "", body.meta)
    : null;
  return send(res, 200, { tokens: tokens ?? [] });
}

async function handleRevert(
  req: IncomingMessage,
  res: ServerResponse,
  context: Context
) {
  const raw = await readBody(req, 10_000);
  const body = raw.trim()
    ? (JSON.parse(raw) as { file?: string; index?: number })
    : {};
  if (!body.file) {
    return send(res, 200, await context.history.revertAll());
  }
  const resolved = resolveFile(context.root, body.file);
  const result = await context.history.revertFile(resolved, body.index);
  return send(res, 200, {
    reverted: result.reverted ? [resolved] : [],
    skipped: result.skipped ? [resolved] : [],
  });
}

const ROUTE_DIRS = [
  "src/app",
  "app",
  "src/pages",
  "pages",
  "src/content",
  "content",
  "docs",
];
const PAGE_FILE = /^(?:page|index)\.(?:[jt]sx?|mdx?|astro|svelte|vue)$/;

async function collectRoutes(root: string): Promise<string[]> {
  const routes = new Set<string>();
  for (const dir of ROUTE_DIRS) {
    const base = path.join(root, dir);
    await scanRoutes(base, "", routes, 0);
  }
  return [...routes].sort();
}

async function scanRoutes(
  dir: string,
  prefix: string,
  routes: Set<string>,
  depth: number
) {
  if (depth > 4) {
    return;
  }
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const name = entry.name;
    if (
      name.startsWith(".") ||
      name.startsWith("_") ||
      name === "api" ||
      name === "node_modules"
    ) {
      continue;
    }
    if (entry.isDirectory()) {
      const segment = /^\(.+\)$/.test(name) ? prefix : `${prefix}/${name}`;
      await scanRoutes(path.join(dir, name), segment, routes, depth + 1);
    } else if (PAGE_FILE.test(name)) {
      routes.add(prefix || "/");
    } else if (/\.(?:mdx?|astro|svelte|vue)$/.test(name)) {
      const stem = name.replace(/\.[^.]+$/, "");
      routes.add(`${prefix}/${stem}`);
    }
  }
}

function reply(res: ServerResponse, outcome: Outcome) {
  if (outcome.ok) {
    return send(res, 200, outcome);
  }
  return send(res, outcome.reason === "conflict" ? 409 : 404, outcome);
}

class FileError extends Error {
  override name = "FileError";
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function refused(root: string, target: string): boolean {
  return (
    !target.startsWith(path.resolve(root) + path.sep) ||
    !/\.mdx?$/.test(target) ||
    target.includes(`${path.sep}node_modules${path.sep}`)
  );
}

function resolveFile(root: string, file: string | null | undefined): string {
  if (!file) {
    throw new FileError("Missing file.", 400);
  }
  const resolved = path.resolve(root, file);
  if (refused(root, resolved)) {
    throw new FileError(`Refusing to touch ${file}.`, 400);
  }
  let real: string;
  try {
    real = realpathSync(resolved);
  } catch {
    throw new FileError(`There is no ${file} to open.`, 404);
  }
  if (refused(root, real)) {
    throw new FileError(`Refusing to touch ${file}.`, 400);
  }
  return path.relative(root, resolved).split(path.sep).join("/");
}

const IMAGE_LIMIT = 20 * 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  avif: "image/avif",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
};

async function serveUpload(
  res: ServerResponse,
  context: Context,
  name: string
) {
  const uploads = context.options.uploads ?? {};
  const extension = path.extname(name).slice(1).toLowerCase();
  const type = IMAGE_TYPES[extension];
  const folder = path.resolve(context.root, uploads.folder ?? "public/uploads");
  const file = path.resolve(folder, name);
  const relative = path.relative(folder, file);
  if (
    !type ||
    !IMAGE_NAME.test(relative) ||
    relative.startsWith("..") ||
    path.isAbsolute(relative)
  ) {
    return send(res, 404, { error: "Not found." });
  }
  const data = await readFile(file).catch(() => null);
  if (!data) {
    return send(res, 404, { error: "Not found." });
  }
  res.statusCode = 200;
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-type", type);
  res.end(data);
}

function decoded(value: string | string[] | undefined): string {
  if (typeof value !== "string") {
    return "";
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function hasBytes(data: Buffer, bytes: number[]): boolean {
  return (
    data.length >= bytes.length &&
    bytes.every((byte, index) => data[index] === byte)
  );
}

function imageExtension(data: Buffer): string | null {
  if (hasBytes(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "png";
  }
  if (hasBytes(data, [0xff, 0xd8, 0xff])) {
    return "jpg";
  }
  const head = data.toString("ascii", 0, Math.min(data.length, 12));
  if (head.startsWith("GIF87a") || head.startsWith("GIF89a")) {
    return "gif";
  }
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") {
    return "webp";
  }
  if (head.slice(4, 8) === "ftyp" && /^avi[fs]$/.test(head.slice(8, 12))) {
    return "avif";
  }
  return isSvg(data) ? "svg" : null;
}

function isSvg(data: Buffer): boolean {
  return data
    .slice(0, 512)
    .toString("utf8")
    .trimStart()
    .replace(/^<\?xml[^>]*\?>\s*/i, "")
    .startsWith("<svg");
}

async function saveImage(
  root: string,
  name: string,
  data: Buffer,
  uploads: OnpageOptions["uploads"] = {}
) {
  const extension = imageExtension(data);
  if (!extension) {
    throw new Error("Use a PNG, JPEG, GIF, WebP, AVIF or SVG image.");
  }
  if (data.length > IMAGE_LIMIT) {
    throw new Error("That image is too large. Keep it under 20 MB.");
  }
  const file = imageName(name, extension, data);
  await writeImage(root, uploads, file, data);
  const folder = uploads?.folder ?? "public/uploads";
  const written = folder
    .split(/[\\/]+/)
    .filter(Boolean)
    .join("/");
  const base = (uploads?.url ?? "/uploads").replace(/^\/+|\/+$/g, "");
  return { path: `${written}/${file}`, url: `/${base}/${file}` };
}

async function writeImage(
  root: string,
  uploads: OnpageOptions["uploads"],
  file: string,
  data: Buffer
) {
  const folder = uploads?.folder ?? "public/uploads";
  const target = path.resolve(root, folder);
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, file), data);
}

function imageName(name: string, extension: string, data: Buffer): string {
  const stem = path
    .basename(name || "image")
    .replace(/\.[^.]+$/, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036F]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 10);
  return `${stem || "image"}-${hash}.${extension}`;
}

function readBody(req: IncomingMessage, limit: number): Promise<string> {
  return readBuffer(req, limit).then((buffer) => buffer.toString("utf8"));
}

function readBuffer(
  req: IncomingMessage,
  limit: number,
  tooLarge = "Request body too large."
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    req.on("data", (chunk: Buffer) => {
      if (settled) {
        return;
      }
      size += chunk.length;
      if (size > limit) {
        settled = true;
        chunks.length = 0;
        reject(new Error(tooLarge));
      } else {
        chunks.push(chunk);
      }
    });
    req.on("end", () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks));
      }
    });
    req.on("error", (error) => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    });
  });
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status;
  if (body === undefined) {
    return res.end();
  }
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(body));
}
