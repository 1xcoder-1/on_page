import { describe, expect, it } from "vitest";
import { uploadsProxy, uploadsUrl } from "../src/shared/config";

const SIDECAR = "http://127.0.0.1:40000";

describe("uploads options", () => {
  it("serves a folder at /uploads when no url is given", () => {
    expect(uploadsUrl({ uploads: { folder: "../assets/uploads" } })).toBe(
      "/uploads"
    );
    expect(
      uploadsProxy(SIDECAR, { uploads: { folder: "../assets/uploads" } })
    ).toEqual({
      destination: `${SIDECAR}/uploads/:file*`,
      source: "/uploads/:file*",
    });
  });

  it("uses the configured url without its slashes", () => {
    expect(
      uploadsUrl({ uploads: { folder: "../assets", url: "/assets/uploads/" } })
    ).toBe("/assets/uploads");
    expect(uploadsProxy(SIDECAR, { uploads: { url: "assets" } })).toEqual({
      destination: `${SIDECAR}/assets/:file*`,
      source: "/assets/:file*",
    });
  });

  it("adds no rewrite when uploads is not configured", () => {
    expect(uploadsUrl({})).toBeNull();
    expect(uploadsProxy(SIDECAR, {})).toBeNull();
  });
});
