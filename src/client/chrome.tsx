import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ClientConfig } from "../shared/config";
import { BlockControls } from "./block-controls";
import { pageHasBlocks } from "./blocks";
import { Bubble } from "./bubble";
import { slashItems } from "./commands";
import { CORNERS, type Corner } from "./corner-drag";
import type { EditingHost } from "./page";
import { usePageClicks } from "./page-clicks";
import type { Run } from "./run";
import { type FrontmatterData, INITIAL_SESSION, Session } from "./session";
import { Slash } from "./slash";
import { OUTLINE_COLORS, Toolbar } from "./toolbar";

const MODES = ["read", "edit"] as const;
type Mode = (typeof MODES)[number];

const MODE_KEY = "onpage:mode";
const OUTLINE_KEY = "onpage:outline";
const CORNER_KEY = "onpage:corner";
const OUTLINES: string[] = OUTLINE_COLORS.map((color) => color.value);
const noSlash = () => null;

function readStored<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T
): T {
  try {
    const saved = localStorage.getItem(key);
    return allowed.find((value) => value === saved) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function useStored<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T
) {
  const [value, setValue] = useState(() => readStored(key, allowed, fallback));
  useEffect(() => {
    writeStored(key, value);
  }, [key, value]);
  return [value, setValue] as const;
}

function subscribeToBlocks(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}

const subscribeToNothing = () => () => undefined;
const noSaving = () => false;

function ChromeToolbar({
  busy,
  changed,
  changedFiles,
  corner,
  editing,
  inline,
  outline,
  redoable,
  session,
  setCorner,
  setFrontmatter,
  setMode,
  setOutline,
  shortcut,
}: {
  busy: boolean;
  changed: number;
  changedFiles: string[];
  corner: Corner;
  editing: boolean;
  inline: boolean;
  outline: string;
  redoable: number;
  session: Session;
  setCorner: (corner: Corner) => void;
  setFrontmatter: (data: FrontmatterData | null) => void;
  setMode: (update: (mode: Mode) => Mode) => void;
  setOutline: (color: string) => void;
  shortcut: string;
}) {
  return (
    <Toolbar
      busy={busy}
      changed={changed}
      changedFiles={changedFiles}
      corner={corner}
      editing={editing}
      inline={inline}
      onCorner={setCorner}
      onHistory={(file) => session.fileHistory(file)}
      onInfo={() => {
        setFrontmatter(null);
        void session.frontmatter().then((data) => setFrontmatter(data));
      }}
      onOpen={session.canOpen ? () => session.openInEditor() : undefined}
      onOutline={setOutline}
      onRedo={session.canRedo ? () => session.redo() : undefined}
      onRevert={(file, index) => session.revert(file, index)}
      onToggle={() => setMode(toggled)}
      onUndo={session.canUndo ? () => session.undo() : undefined}
      outline={outline}
      redoable={redoable}
      shortcut={shortcut}
    />
  );
}

export function Chrome({
  editingHost,
  host,
  inline,
  shortcut,
}: {
  editingHost: EditingHost;
  host: HTMLElement;
  inline: boolean;
  shortcut?: string;
}) {
  const [mode, setMode] = useStored(MODE_KEY, MODES, "read");
  const [outline, setOutline] = useStored(
    OUTLINE_KEY,
    OUTLINES,
    OUTLINE_COLORS[0].value
  );
  const [stored, setCorner] = useStored(CORNER_KEY, CORNERS, "top-right");
  const [frontmatter, setFrontmatter] = useState<FrontmatterData | null>(null);
  const corner = inline ? "bottom-left" : stored;
  const [session] = useState(() => new Session(editingHost));
  const [page, setPage] = useState<HTMLDivElement | null>(null);
  const { changed, config, connectionError, notice, redoable, run, writing } =
    useSyncExternalStore(
      session.subscribe,
      session.getSnapshot,
      () => INITIAL_SESSION
    );
  const hasBlocks = useSyncExternalStore(
    subscribeToBlocks,
    pageHasBlocks,
    () => false
  );
  const saving = useSyncExternalStore(
    run ? run.subscribe : subscribeToNothing,
    run ? () => run.getSnapshot().saving : noSaving,
    noSaving
  );

  useEffect(() => session.load(), [session]);

  useEffect(() => {
    document.documentElement.dataset.onpageMode = mode;
    session.setEditable(mode === "edit");
    return () => {
      delete document.documentElement.dataset.onpageMode;
    };
  }, [mode, session]);

  useEffect(() => {
    host.style.setProperty("--outline", outline);
    document.documentElement.style.setProperty("--onpage-outline", outline);
    return () => {
      document.documentElement.style.removeProperty("--onpage-outline");
    };
  }, [outline, host]);

  useExternalSync(mode, session);

  useShortcuts({
    editing: mode === "edit",
    hasRun: () => session.getSnapshot().run !== null,
    onClose: () => {
      void session.close();
    },
    onLeave: () => setMode("read"),
    onRedo: session.canRedo ? () => session.redo() : undefined,
    onToggle: () => setMode(toggled),
    onUndo: session.canUndo ? () => session.undo() : undefined,
    shortcut: shortcut ?? "alt+e",
  });
  usePageClicks(host, session, mode === "edit");

  if (!config) {
    return connectionError ? (
      <ConnectionNotice
        corner={corner}
        error={connectionError}
        onRetry={() => session.load()}
      />
    ) : null;
  }

  return (
    <ChromeBody
      busy={saving || writing}
      changed={changed}
      config={config}
      corner={corner}
      frontmatter={frontmatter}
      hasBlocks={hasBlocks}
      host={host}
      inline={inline}
      mode={mode}
      notice={notice}
      outline={outline}
      page={page}
      redoable={redoable}
      run={run}
      session={session}
      setCorner={setCorner}
      setFrontmatter={setFrontmatter}
      setMode={setMode}
      setOutline={setOutline}
      setPage={setPage}
      shortcut={shortcut}
    />
  );
}

function ChromeBody({
  busy,
  changed,
  config,
  corner,
  frontmatter,
  hasBlocks,
  host,
  inline,
  mode,
  notice,
  outline,
  page,
  redoable,
  run,
  session,
  setCorner,
  setFrontmatter,
  setMode,
  setOutline,
  setPage,
  shortcut,
}: {
  busy: boolean;
  changed: number;
  config: ClientConfig;
  corner: Corner;
  frontmatter: FrontmatterData | null;
  hasBlocks: boolean;
  host: HTMLElement;
  inline: boolean;
  mode: Mode;
  notice: string | null;
  outline: string;
  page: HTMLDivElement | null;
  redoable: number;
  run: Run | null;
  session: Session;
  setCorner: (corner: Corner) => void;
  setFrontmatter: (data: FrontmatterData | null) => void;
  setMode: (update: (mode: Mode) => Mode) => void;
  setOutline: (color: string) => void;
  setPage: (node: HTMLDivElement | null) => void;
  shortcut?: string;
}) {
  if (!hasBlocks && !redoable && changed === 0) {
    return null;
  }

  const editing = mode === "edit";
  const toolbar = (
    <ChromeToolbar
      busy={busy}
      changed={changed}
      changedFiles={session.getSnapshot().changedFiles}
      corner={corner}
      editing={editing}
      inline={inline}
      outline={outline}
      redoable={redoable}
      session={session}
      setCorner={setCorner}
      setFrontmatter={setFrontmatter}
      setMode={setMode}
      setOutline={setOutline}
      shortcut={shortcut ?? "alt+e"}
    />
  );

  return (
    <>
      <div className="page" ref={setPage}>
        {editing && (
          <BlockControls
            host={host}
            inserts={slashItems(config, "")}
            lineOf={session.canOpen ? session.lineOf : undefined}
            onDelete={(block) => session.removeBlock(block)}
            onInsert={(block, item) =>
              session.insertAfter(block, item.insert ?? item.apply)
            }
            onMove={(block, target) => session.moveBlock(block, target)}
            pageOrigin={() =>
              page?.getBoundingClientRect() ?? { left: 0, top: 0 }
            }
          />
        )}
        {run && (
          <RunMenu
            config={config}
            key={run.id}
            onRoutes={() => session.routes()}
            run={run}
          />
        )}
      </div>
      <div className="layer">
        {!inline && toolbar}
        {frontmatter && (
          <FrontmatterPanel
            data={frontmatter}
            onClose={() => setFrontmatter(null)}
            session={session}
          />
        )}
        {notice && (
          <div className="notice" data-corner={corner} role="status">
            {notice}
          </div>
        )}
      </div>
      {inline && toolbar}
    </>
  );
}

function RunMenu({
  config,
  onRoutes,
  run,
}: {
  config: ClientConfig;
  onRoutes: () => Promise<string[]>;
  run: Run;
}) {
  const slash = useSyncExternalStore(
    run.slash.subscribe,
    run.slash.getSnapshot,
    noSlash
  );
  return slash ? (
    <Slash run={run} slash={slash} />
  ) : (
    <Bubble config={config} onRoutes={onRoutes} run={run} />
  );
}

function FrontmatterPanel({
  data,
  onClose,
  session,
}: {
  data: FrontmatterData;
  onClose: () => void;
  session: Session;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(() => ({
    ...data.values,
  }));
  const [removed, setRemoved] = useState<string[]>([]);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");

  const remove = (key: string) => {
    setDraft(
      Object.fromEntries(Object.entries(draft).filter(([name]) => name !== key))
    );
    setRemoved([...removed, key]);
  };

  const add = () => {
    const key = newKey.trim();
    if (!key || Object.hasOwn(draft, key)) {
      return;
    }
    setDraft({ ...draft, [key]: newValue });
    setRemoved(removed.filter((name) => name !== key));
    setNewKey("");
    setNewValue("");
  };

  const save = () => {
    void session
      .saveFrontmatter(data.file, data.hash, data.text, draft, removed)
      .then((saved) => saved && onClose());
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div aria-label="Front matter" className="frontmatter" role="dialog">
      <div className="frontmatter-head">
        <span>{data.file.split("/").at(-1)}</span>
        <button aria-label="Close" onClick={onClose} type="button">
          ×
        </button>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        {Object.keys(draft).map((key) => (
          <div className="frontmatter-row" key={key}>
            <label>
              <span>{key}</span>
              <input
                onChange={(event) =>
                  setDraft({ ...draft, [key]: event.target.value })
                }
                value={draft[key]}
              />
            </label>
            <button
              aria-label={`Remove ${key}`}
              onClick={() => remove(key)}
              type="button"
            >
              ×
            </button>
          </div>
        ))}
        {Object.keys(draft).length === 0 && (
          <p className="frontmatter-empty">
            No front matter keys in this file.
          </p>
        )}
        <div className="frontmatter-add">
          <input
            aria-label="New key"
            onChange={(event) => setNewKey(event.target.value)}
            placeholder="key"
            value={newKey}
          />
          <input
            aria-label="New value"
            onChange={(event) => setNewValue(event.target.value)}
            placeholder="value"
            value={newValue}
          />
          <button onClick={add} type="button">
            Add
          </button>
        </div>
        <button className="frontmatter-save" type="submit">
          Save
        </button>
      </form>
    </div>
  );
}

const toggled = (mode: Mode): Mode => (mode === "edit" ? "read" : "edit");

function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut
    .toLowerCase()
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);
  const key = parts.at(-1);
  if (!key) {
    return false;
  }
  const mods = new Set(parts.slice(0, -1));
  const needMod = mods.has("mod");
  const needAlt = mods.has("alt");
  const needCtrl = mods.has("ctrl");
  const needMeta = mods.has("meta");
  const needShift = mods.has("shift");
  const mod = event.metaKey || event.ctrlKey;
  if (
    event.altKey !== needAlt ||
    event.shiftKey !== needShift ||
    (needMod ? !mod : event.ctrlKey !== needCtrl || event.metaKey !== needMeta)
  ) {
    return false;
  }
  const expectedCode = key.length === 1 ? `Key${key.toUpperCase()}` : null;
  return event.key.toLowerCase() === key || event.code === expectedCode;
}

function ConnectionNotice({
  corner,
  error,
  onRetry,
}: {
  corner: Corner;
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="layer">
      <div
        className="notice connection-notice"
        data-corner={corner}
        role="alert"
      >
        <span>{error}</span>
        <button onClick={onRetry} type="button">
          Retry
        </button>
      </div>
    </div>
  );
}

function useExternalSync(mode: Mode, session: Session) {
  useEffect(() => {
    if (mode !== "edit") {
      return;
    }
    const sync = () => {
      if (document.visibilityState === "visible") {
        session.refreshChanges();
      }
    };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [mode, session]);
}

function useShortcuts(options: {
  editing: boolean;
  hasRun: () => boolean;
  onClose: () => void;
  onLeave: () => void;
  onRedo?: () => void;
  onToggle: () => void;
  onUndo?: () => void;
  shortcut: string;
}) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const current = optionsRef.current;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (matchesShortcut(event, current.shortcut)) {
        event.preventDefault();
        current.onToggle();
        return;
      }
      const saveExit = mod && !event.altKey && !event.shiftKey && key === "s";
      if (
        current.editing &&
        (saveExit ||
          (event.key === "Escape" && !(event.defaultPrevented || isTyping())))
      ) {
        if (saveExit) {
          event.preventDefault();
        }
        if (current.hasRun()) {
          current.onClose();
        } else {
          current.onLeave();
        }
        return;
      }
      const step = event.shiftKey ? current.onRedo : current.onUndo;
      if (
        !(current.editing && mod && step) ||
        key !== "z" ||
        current.hasRun() ||
        isTyping()
      ) {
        return;
      }
      event.preventDefault();
      step();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function isTyping() {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return (
    active instanceof HTMLElement &&
    (active.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))
  );
}
