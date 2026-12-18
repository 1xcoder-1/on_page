import { describe, expect, it } from "vitest";
import type { Backend } from "../src/client/api";
import { Session } from "../src/client/session";

function makeSession(config: Backend["config"]) {
  const backend = {
    changes: () =>
      Promise.resolve({ edits: 0, files: [], redoFiles: [], redos: 0 }),
    config,
  } as unknown as Backend;
  const session = new Session({
    backend,
    sync: {
      applied: () => undefined,
      moving: () => () => undefined,
      open: () => ({
        close: () => Promise.resolve(true),
        track: () => undefined,
      }),
      refreshes: false,
      removing: () => () => undefined,
      reverted: () => undefined,
    },
  });
  return session;
}

const nextTurn = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });

describe("sidecar connection state", () => {
  it("shows a retryable error when configuration cannot load", async () => {
    const session = makeSession(() =>
      Promise.reject(new Error("Connection refused"))
    );

    session.load();
    await nextTurn();

    expect(session.getSnapshot().connectionError).toContain(
      "Onpage couldn't connect to its local sidecar"
    );
    expect(session.getSnapshot().connectionError).toContain(
      "Connection refused"
    );
  });

  it("clears the connection error when retry succeeds", async () => {
    let attempts = 0;
    const session = makeSession(() => {
      attempts++;
      if (attempts === 1) {
        return Promise.reject(new Error("Connection refused"));
      }
      return Promise.resolve({ marks: [], smartypants: false, snippets: [] });
    });

    session.load();
    await nextTurn();
    session.load();
    await nextTurn();

    expect(session.getSnapshot().connectionError).toBeNull();
    expect(session.getSnapshot().config).toEqual({
      marks: [],
      smartypants: false,
      snippets: [],
    });
  });
});
