// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { Chrome } from "../src/client/chrome";
import { demoHost } from "../src/client/demo-page";
import { clientConfig } from "../src/shared/config";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("Chrome DOM & shortcuts", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    delete document.documentElement.dataset.onpageMode;
    localStorage.clear();
  });

  it("mounts Toolbar in top-right and toggles edit mode via custom shortcut", async () => {
    const block = document.createElement("div");
    block.dataset.onpageFile = "content.mdx";
    block.dataset.onpageStart = "0";
    block.dataset.onpageEnd = "6";
    block.dataset.onpageType = "paragraph";
    block.dataset.onpageV = "demo";
    block.textContent = "Hello.";
    document.body.append(block);

    const host = document.createElement("onpage-ui");
    const shadow = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadow.append(container);
    document.body.append(host);

    const editingHost = demoHost({ "content.mdx": "Hello." }, clientConfig({}));
    const root = createRoot(container);

    await act(async () => {
      root.render(
        createElement(Chrome, {
          editingHost,
          host,
          inline: false,
          shortcut: "ctrl+shift+e",
        })
      );
      await new Promise((resolve) => {
        setTimeout(resolve, 20);
      });
    });

    const bar = shadow.querySelector<HTMLElement>(".bar");
    expect(bar).not.toBeNull();
    expect(bar?.dataset.corner).toBe("top-right");
    expect(document.documentElement.dataset.onpageMode).toBe("read");

    await act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          code: "KeyE",
          ctrlKey: true,
          key: "E",
          shiftKey: true,
        })
      );
    });

    expect(document.documentElement.dataset.onpageMode).toBe("edit");

    await act(() => {
      root.unmount();
    });
  });
});
