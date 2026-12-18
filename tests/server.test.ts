import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  sidecarAddress,
  startSidecar,
  startSidecarOnce,
} from "../src/server/server";

const root = mkdtempSync(path.join(tmpdir(), "onpage-"));
const file = "posts/hello/content.mdx";
const { url, token } = sidecarAddress(root);
const call = (route: string, init: RequestInit = {}) =>
  fetch(`${url}${route}`, {
    ...init,
    headers: { "x-onpage-token": token, ...init.headers },
  });
const json = (body: unknown) => ({
  body: JSON.stringify(body),
  headers: { "content-type": "application/json" },
  method: "POST",
});
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
const image = (name: string, body: Buffer = PNG): RequestInit => ({
  body: new Uint8Array(body),
  headers: {
    "content-type": "image/png",
    "x-onpage-name": encodeURIComponent(name),
  },
  method: "POST",
});

beforeAll(async () => {
  mkdirSync(path.join(root, "posts/hello"), { recursive: true });
  writeFileSync(path.join(root, file), "# Hello\n\nFirst.\n");
  await startSidecar(root, {});
});

describe("sidecar", () => {
  it("starts independent sidecars for different project roots", async () => {
    const firstRoot = mkdtempSync(path.join(tmpdir(), "onpage-first-"));
    const secondRoot = mkdtempSync(path.join(tmpdir(), "onpage-second-"));
    await Promise.all([
      startSidecarOnce(firstRoot, {
        snippets: [{ name: "First", source: "<First />" }],
      }),
      startSidecarOnce(secondRoot, {
        snippets: [{ name: "Second", source: "<Second />" }],
      }),
    ]);

    const first = sidecarAddress(firstRoot);
    const second = sidecarAddress(secondRoot);
    const [firstConfig, secondConfig] = await Promise.all(
      [first, second].map(async (address) => {
        const response = await fetch(`${address.url}/config`, {
          headers: { "x-onpage-token": address.token },
        });
        return response.json();
      })
    );

    expect(firstConfig).toMatchObject({
      snippets: [{ name: "First", source: "<First />" }],
    });
    expect(secondConfig).toMatchObject({
      snippets: [{ name: "Second", source: "<Second />" }],
    });
  });

  it("reconfigures a root's existing sidecar when its options change", async () => {
    const configuredRoot = mkdtempSync(path.join(tmpdir(), "onpage-options-"));
    await startSidecarOnce(configuredRoot, {
      snippets: [{ name: "First", source: "<First />" }],
    });
    await startSidecarOnce(configuredRoot, {
      snippets: [{ name: "Second", source: "<Second />" }],
    });

    const configuredAddress = sidecarAddress(configuredRoot);
    const response = await fetch(`${configuredAddress.url}/config`, {
      headers: { "x-onpage-token": configuredAddress.token },
    });
    await expect(response.json()).resolves.toMatchObject({
      snippets: [{ name: "Second", source: "<Second />" }],
    });
  });

  it("rejects a missing token", async () => {
    expect((await fetch(`${url}/source?file=${file}`)).status).toBe(401);
  });

  it("refuses files outside the root or that aren't MDX", async () => {
    expect((await call(`/source?file=../../etc/passwd`)).status).toBe(400);
    expect((await call(`/source?file=package.json`)).status).toBe(400);
  });

  it("answers 404 for a file that isn't there", async () => {
    const response = await call(`/source?file=posts/missing.mdx`);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toContain("missing.mdx");
  });

  it("identifies itself without handing out the project path", async () => {
    const response = await fetch(`${url}/health`);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.name).toBe("onpage");
    expect(body.root).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain(root);
  });

  it("applies ops, rejects stale ones and undoes", async () => {
    const { hash } = await (await call(`/source?file=${file}`)).json();
    const op = { end: 15, expected: "First.", start: 9, text: "Second." };
    const ok = await call(
      "/edit",
      json({ file, hash, intent: { kind: "replace", op } })
    );
    expect(ok.status).toBe(200);
    expect(readFileSync(path.join(root, file), "utf8")).toBe(
      "# Hello\n\nSecond.\n"
    );

    const stale = await call(
      "/edit",
      json({ file, hash, intent: { kind: "replace", op } })
    );
    expect(stale.status).toBe(409);

    expect((await call("/undo", json({ file }))).status).toBe(200);
    expect(readFileSync(path.join(root, file), "utf8")).toBe(
      "# Hello\n\nFirst.\n"
    );
    expect((await (await call("/changes")).json()).redos).toBe(1);

    expect((await call("/redo", json({ file }))).status).toBe(200);
    expect(readFileSync(path.join(root, file), "utf8")).toBe(
      "# Hello\n\nSecond.\n"
    );
    expect((await call("/redo", json({ file }))).status).toBe(404);

    expect((await call("/undo", json({ file }))).status).toBe(200);
    expect(readFileSync(path.join(root, file), "utf8")).toBe(
      "# Hello\n\nFirst.\n"
    );
  });

  it("reverts every changed file to before the first edit", async () => {
    const before = readFileSync(path.join(root, file), "utf8");
    for (const text of ["One.", "Two."]) {
      const { hash, source } = await (
        await call(`/source?file=${file}`)
      ).json();
      const start = source.indexOf("\n\n") + 2;
      const end = source.length - 1;
      await call(
        "/edit",
        json({
          file,
          hash,
          intent: {
            kind: "replace",
            op: { end, expected: source.slice(start, end), start, text },
          },
        })
      );
    }
    expect((await (await call("/changes")).json()).files).toEqual([file]);
    const result = await (await call("/revert", { method: "POST" })).json();
    expect(result).toEqual({ reverted: [file], skipped: [] });
    expect(readFileSync(path.join(root, file), "utf8")).toBe(before);
    expect((await (await call("/changes")).json()).files).toEqual([]);
  });

  it("stores a pasted image under public/uploads", async () => {
    const response = await call(
      "/upload",
      image("Screenshot 2026-11-29 at 10.00.00.png")
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { path: string; url: string };
    expect(body.url).toMatch(
      /^\/uploads\/screenshot-2026-11-29-at-10-00-00-[a-f0-9]{10}\.png$/
    );
    expect(readFileSync(path.join(root, body.path)).equals(PNG)).toBe(true);
  });

  it("names uploaded images from their content and reuses them", async () => {
    const first = (await (
      await call("/upload", image("photo.png"))
    ).json()) as { url: string };
    const second = (await (
      await call("/upload", image("photo.png"))
    ).json()) as { url: string };
    expect(second.url).toBe(first.url);
  });

  it("keeps an uploaded image inside public/uploads", async () => {
    const body = (await (
      await call("/upload", image("../../evil.png"))
    ).json()) as { path: string };
    expect(body.path).toMatch(/^public\/uploads\/evil-[a-f0-9]{10}\.png$/);
    expect(readFileSync(path.join(root, body.path)).equals(PNG)).toBe(true);
  });

  it("serves an image at /uploads, and passes any other path through", async () => {
    const body = (await (
      await call("/upload", image("direct.png"))
    ).json()) as { url: string };
    const served = await fetch(`${url}${body.url}`);
    expect(served.status).toBe(200);
    expect(Buffer.from(await served.arrayBuffer()).equals(PNG)).toBe(true);
    expect((await call(body.url.replace(".png", ".txt"))).status).toBe(404);
    expect((await call("/uploads/.cache/@onppage/onpage/token")).status).toBe(404);

    const anonymous = await fetch(`${url}${body.url}`);
    expect(anonymous.status).toBe(200);
  });

  it("refuses a file that isn't an image and one without a token", async () => {
    const text = await call("/upload", {
      body: new Uint8Array(Buffer.from("not an image")),
      headers: { "x-onpage-name": "notes.txt" },
      method: "POST",
    });
    expect(text.status).toBe(415);
    expect((await text.json()).error).toContain(
      "PNG, JPEG, GIF, WebP, AVIF or SVG"
    );

    const anonymous = await fetch(`${url}/upload`, {
      body: new Uint8Array(PNG),
      method: "POST",
    });
    expect(anonymous.status).toBe(401);
  });

  it("answers CORS preflight for this machine and the local network only", async () => {
    const local = await fetch(`${url}/edit`, {
      headers: { origin: "http://localhost:3000" },
      method: "OPTIONS",
    });
    expect(local.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3000"
    );
    const network = await fetch(`${url}/edit`, {
      headers: { origin: "http://172.16.227.17:3000" },
      method: "OPTIONS",
    });
    expect(network.headers.get("access-control-allow-origin")).toBe(
      "http://172.16.227.17:3000"
    );
    const remote = await fetch(`${url}/edit`, {
      headers: { origin: "https://evil.example" },
      method: "OPTIONS",
    });
    expect(remote.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("serves uploads at /uploads when only the folder is set", async () => {
    await call("/configure", json({ uploads: { folder: "assets/served" } }));
    const body = (await (
      await call("/upload", image("folder only.png"))
    ).json()) as { path: string; url: string };
    expect(body.url).toMatch(/^\/uploads\/folder-only-[a-f0-9]{10}\.png$/);
    expect(readFileSync(path.join(root, body.path)).equals(PNG)).toBe(true);

    const served = await call(body.url);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await served.arrayBuffer()).equals(PNG)).toBe(true);

    await call("/configure", json({}));
  });

  it("writes uploads where the uploads option points", async () => {
    const configured = await call(
      "/configure",
      json({ uploads: { folder: "assets/img", url: "/assets/img" } })
    );
    expect(configured.status).toBe(204);
    const body = (await (
      await call("/upload", image("configured.png"))
    ).json()) as { path: string; url: string };
    expect(body.url).toMatch(/^\/assets\/img\/configured-[a-f0-9]{10}\.png$/);
    expect(body.path).toMatch(/^assets\/img\/configured-[a-f0-9]{10}\.png$/);
    expect(readFileSync(path.join(root, body.path)).equals(PNG)).toBe(true);

    await call(
      "/configure",
      json({ uploads: { folder: "../assets/uploads", url: "/assets/uploads" } })
    );
    const sibling = (await (
      await call("/upload", image("sibling.png"))
    ).json()) as { path: string; url: string };
    expect(sibling.url).toMatch(
      /^\/assets\/uploads\/sibling-[a-f0-9]{10}\.png$/
    );
    expect(readFileSync(path.join(root, sibling.path)).equals(PNG)).toBe(true);

    const served = await call(sibling.url);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await served.arrayBuffer()).equals(PNG)).toBe(true);
    expect((await call("/assets/uploads/%2e%2e/sibling.png")).status).toBe(404);
    expect((await call("/assets/uploads/sibling.txt")).status).toBe(404);

    await call("/configure", json({}));
  });
});
