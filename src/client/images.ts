import type { Node as PMNode } from "@tiptap/pm/model";
import { Plugin, Selection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { errorText } from "./api";

export interface ImageInput {
  onError: (message: string) => void;
  upload: (file: File) => Promise<{ url: string }>;
}

const GENERIC =
  /^(image|img|screenshot|screen shot|clipboard|untitled|paste)([-_ ]?\d+)?$/i;
const IMAGE_EXTENSION = /\.(avif|gif|jpe?g|png|svg|webp)$/i;

const pending = new WeakMap<EditorView, Set<Promise<void>>>();

export function pendingImages(view: EditorView): Promise<void> {
  const tasks = pending.get(view);
  return tasks && tasks.size > 0
    ? Promise.all(tasks).then(() => undefined)
    : Promise.resolve();
}

export function imageInput({ upload, onError }: ImageInput) {
  return new Plugin({
    props: {
      handleDrop(view, event) {
        const files = [...(event.dataTransfer?.files ?? [])];
        if (files.length === 0) {
          return false;
        }
        event.preventDefault();
        const images = files.filter(isImage);
        if (images.length === 0) {
          onError("Only images can be dropped here.");
          return true;
        }
        const at =
          view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ??
          view.state.selection.from;
        return insert(view, images, at, upload, onError);
      },
      handlePaste(view, event) {
        const images = [...(event.clipboardData?.files ?? [])].filter(isImage);
        if (images.length === 0) {
          return false;
        }
        event.preventDefault();
        return insert(view, images, view.state.selection.from, upload, onError);
      },
    },
  });
}

function isImage(file: File): boolean {
  const name = file.name.toLowerCase();
  if (name.endsWith(".svg")) {
    return false;
  }
  return file.type.startsWith("image/") || IMAGE_EXTENSION.test(name);
}

function insert(
  view: EditorView,
  files: File[],
  at: number,
  upload: ImageInput["upload"],
  onError: ImageInput["onError"]
): boolean {
  const place = placeFor(view, at);
  const ids = files.map(
    (_, index) =>
      `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`
  );
  const uploadNode = view.state.schema.nodes.imageUpload;
  const { tr } = view.state;

  if (place.block) {
    tr.insert(
      place.at,
      view.state.schema.nodes.paragraph.create(
        null,
        ids.map((id) => uploadNode.create({ id }))
      )
    );
  } else {
    let pos = place.at;
    for (const id of ids) {
      tr.insert(pos, uploadNode.create({ id }));
      pos += 1;
    }
  }
  tr.setMeta("addToHistory", false);
  view.dispatch(tr);

  for (const [index, file] of files.entries()) {
    const id = ids[index];
    if (id) {
      track(view, finish(view, file, id, upload, onError));
    }
  }
  return true;
}

function track(view: EditorView, task: Promise<void>) {
  const tasks = pending.get(view) ?? new Set<Promise<void>>();
  tasks.add(task);
  pending.set(view, tasks);
  task
    .finally(() => {
      tasks.delete(task);
      if (tasks.size === 0) {
        pending.delete(view);
      }
    })
    .catch(() => undefined);
}

async function finish(
  view: EditorView,
  file: File,
  id: string,
  upload: ImageInput["upload"],
  onError: ImageInput["onError"]
) {
  try {
    const { url } = await upload(file);
    if (!view.isDestroyed) {
      replace(view, id, url, altFromName(file.name));
    }
  } catch (error) {
    if (!view.isDestroyed) {
      remove(view, id);
      onError(`Couldn't add ${file.name || "the image"}: ${errorText(error)}`);
    }
  }
}

function replace(view: EditorView, id: string, src: string, alt: string) {
  const found = find(view, id);
  if (!found) {
    return;
  }
  const image = view.state.schema.nodes.image.create({ alt, src, title: null });
  const taken = view.state.tr
    .delete(found.pos, found.pos + found.node.nodeSize)
    .setMeta("addToHistory", false);
  view.dispatch(taken);
  view.dispatch(view.state.tr.insert(found.pos, image));
}

function remove(view: EditorView, id: string) {
  const found = find(view, id);
  if (found) {
    view.dispatch(
      view.state.tr
        .delete(found.pos, found.pos + found.node.nodeSize)
        .setMeta("addToHistory", false)
    );
  }
}

function find(
  view: EditorView,
  id: string
): { node: PMNode; pos: number } | null {
  let found: { node: PMNode; pos: number } | null = null;
  view.state.doc.descendants((node, pos) => {
    if (found) {
      return false;
    }
    if (node.type.name === "imageUpload" && node.attrs.id === id) {
      found = { node, pos };
      return false;
    }
    return true;
  });
  return found;
}

function placeFor(
  view: EditorView,
  at: number
): { at: number; block: boolean } {
  const size = view.state.doc.content.size;
  const $at = view.state.doc.resolve(Math.max(0, Math.min(at, size)));
  if (isTextblock($at.parent)) {
    return { at: $at.pos, block: false };
  }
  const near = Selection.near($at);
  if (isTextblock(near.$from.parent)) {
    return { at: near.from, block: false };
  }
  if ($at.depth === 0) {
    return { at: $at.pos, block: true };
  }
  return { at: $at.after(1), block: true };
}

function isTextblock(node: PMNode): boolean {
  return node.isTextblock && node.type.name !== "codeBlock";
}

function altFromName(name: string): string {
  const stem = name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return GENERIC.test(stem) ? "" : stem;
}
