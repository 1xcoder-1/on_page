import type { ClientConfig } from "../shared/config";
import { EditHistory, type FileStore } from "../shared/history";
import { settle } from "../shared/outcome";
import type { Backend } from "./api";

export function memoryBackend(store: FileStore, config: ClientConfig): Backend {
  const history = new EditHistory(store);

  return {
    changes: () => Promise.resolve(history.changes()),
    config: () => Promise.resolve(config),
    edit: async (name, hash, intent, group) =>
      settle(await history.edit(name, hash, intent, group)),
    history: (name) => Promise.resolve({ entries: history.fileHistory(name) }),
    redo: async (name) => settle(await history.redo(name)),
    revert: async (name, index) => {
      if (name) {
        const result = await history.revertFile(name, index);
        return {
          reverted: result.reverted ? [name] : [],
          skipped: result.skipped ? [name] : [],
        };
      }
      return history.revertAll();
    },
    source: (name) => history.source(name),
    undo: async (name) => settle(await history.undo(name)),
    upload: async (file) => ({ url: await dataUrl(file) }),
  };
}

function dataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("error", () =>
      reject(new Error("Couldn't read the image."))
    );
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.readAsDataURL(file);
  });
}
