import { Popover } from "@base-ui/react/popover";
import { Tooltip } from "@base-ui/react/tooltip";
import {
  Check,
  Code2,
  Keyboard,
  List,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { type Corner, startCornerDrag } from "./corner-drag";
import { createTips, REDO_TIP, Tips, UNDO_TIP } from "./toolbar-tip";

export const OUTLINE_COLORS = [
  { name: "Gray", value: "oklch(70.8% 0 0)" },
  { name: "Sky", value: "oklch(74.6% 0.16 232.661)" },
  { name: "Violet", value: "oklch(70.2% 0.183 293.541)" },
  { name: "Pink", value: "oklch(71.8% 0.202 349.761)" },
  { name: "Orange", value: "oklch(75% 0.183 55.934)" },
  { name: "Emerald", value: "oklch(76.5% 0.177 163.223)" },
] as const;

const MarkIcon = () => (
  <svg
    aria-hidden="true"
    className="mark"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
  >
    <g className="mark-box">
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    </g>
    <g className="mark-pen">
      <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
    </g>
  </svg>
);

const REVERTED_FOR = 1200;
export function Toolbar({
  busy,
  changed,
  changedFiles = [],
  corner,
  editing,
  inline,
  outline,
  onCorner,
  onHistory,
  onInfo,
  onOpen,
  onOutline,
  onRedo,
  onRevert,
  onToggle,
  onUndo,
  redoable,
  shortcut = "alt+e",
}: {
  busy: boolean;
  changed: number;
  changedFiles?: string[];
  corner: Corner;
  editing: boolean;
  inline: boolean;
  outline: string;
  onCorner: (corner: Corner) => void;
  onHistory?: (
    file: string
  ) => Promise<{ afterHash: string; group?: string; timestamp: number }[]>;
  onInfo?: () => void;
  onOpen?: () => void;
  onOutline: (color: string) => void;
  onRedo?: () => void;
  onRevert: (file?: string, index?: number) => Promise<boolean>;
  onToggle: () => void;
  onUndo?: () => void;
  redoable: number;
  shortcut?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [bar, setBar] = useState<HTMLDivElement | null>(null);
  const current = OUTLINE_COLORS.findIndex((color) => color.value === outline);
  const outlineName = OUTLINE_COLORS[current]?.name ?? "Custom";
  const next = OUTLINE_COLORS[(current + 1) % OUTLINE_COLORS.length];
  if (confirming && !editing) {
    setConfirming(false);
  }
  const nothingChanged = changed === 0;
  const above = corner.startsWith("bottom");
  const [tips] = useState(createTips);
  const side = above ? "top" : "bottom";

  return (
    <div
      className="bar"
      data-corner={corner}
      data-inline={inline ? "" : undefined}
      data-mode={editing ? "edit" : "read"}
      onPointerDown={
        inline ? undefined : (event) => startCornerDrag(event, corner, onCorner)
      }
      ref={setBar}
    >
      <button
        aria-label={editing ? "Stop editing" : "Edit this page"}
        aria-pressed={editing}
        className="trigger"
        data-busy={busy ? "" : undefined}
        onClick={onToggle}
        type="button"
      >
        <MarkIcon />
      </button>
      <div className="tray" inert={!editing}>
        <Tips
          container={bar}
          disabled={confirming || !editing}
          handle={tips}
          side={side}
        >
          <div className="tray-items">
            <span className="sep" />
            {onUndo && (
              <Tooltip.Trigger
                aria-disabled={nothingChanged}
                aria-keyshortcuts="Meta+Z Control+Z"
                aria-label="Undo"
                className="action"
                disabled={nothingChanged}
                handle={tips}
                onClick={() => nothingChanged || onUndo()}
                payload={UNDO_TIP}
              >
                <Undo2 size={16} />
              </Tooltip.Trigger>
            )}
            {onRedo && (
              <Tooltip.Trigger
                aria-disabled={redoable === 0}
                aria-keyshortcuts="Meta+Shift+Z Control+Shift+Z"
                aria-label="Redo"
                className="action"
                disabled={redoable === 0}
                handle={tips}
                onClick={() => redoable === 0 || onRedo()}
                payload={REDO_TIP}
              >
                <Redo2 size={16} />
              </Tooltip.Trigger>
            )}
            <Popover.Root
              onOpenChange={(open) => setConfirming(open && !nothingChanged)}
              open={confirming}
            >
              <Tooltip.Trigger
                aria-disabled={nothingChanged}
                aria-label="Revert all"
                className="action"
                disabled={nothingChanged}
                handle={tips}
                payload="Revert all"
                render={<Popover.Trigger />}
              >
                <RotateCcw size={16} />
              </Tooltip.Trigger>
              <Popover.Portal container={bar}>
                <Popover.Positioner align="start" side={side} sideOffset={12}>
                  <Popover.Popup className="confirm">
                    <RevertConfirm
                      changed={changed}
                      changedFiles={changedFiles}
                      onHistory={onHistory}
                      onRevert={onRevert}
                    />
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
            <span className="sep" />
            {onInfo && (
              <Tooltip.Trigger
                aria-label="Front matter"
                className="action"
                handle={tips}
                onClick={onInfo}
                payload="Front matter"
              >
                <List size={16} />
              </Tooltip.Trigger>
            )}
            {onOpen && (
              <Tooltip.Trigger
                aria-label="Open in editor"
                className="action"
                handle={tips}
                onClick={onOpen}
                payload="Open in editor"
              >
                <Code2 size={16} />
              </Tooltip.Trigger>
            )}
            <Popover.Root>
              <Tooltip.Trigger
                aria-label="Shortcuts"
                className="action"
                handle={tips}
                payload="Shortcuts"
                render={<Popover.Trigger />}
              >
                <Keyboard size={16} />
              </Tooltip.Trigger>
              <Popover.Portal container={bar}>
                <Popover.Positioner align="start" side={side} sideOffset={12}>
                  <Popover.Popup className="confirm">
                    <ShortcutCard shortcut={shortcut} />
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
            <Tooltip.Trigger
              aria-label={`Theme: ${outlineName}`}
              className="action"
              handle={tips}
              onClick={() => onOutline(next.value)}
              payload="Theme"
            >
              <span className="swatch" style={{ background: outline }} />
            </Tooltip.Trigger>
          </div>
        </Tips>
      </div>
    </div>
  );
}

function isMacOs(): boolean {
  return (
    typeof navigator !== "undefined" &&
    /mac|iphone|ipad/i.test(navigator.platform)
  );
}

function formatKeyCombo(combo: string, mac: boolean): string {
  const parts = combo
    .toLowerCase()
    .split("+")
    .map((p) => p.trim());
  const mapped = parts.map((part) => {
    if (part === "mod") {
      return mac ? "⌘" : "Ctrl";
    }
    if (part === "alt") {
      return mac ? "⌥" : "Alt";
    }
    if (part === "shift") {
      return mac ? "⇧" : "Shift";
    }
    if (part === "ctrl") {
      return mac ? "⌃" : "Ctrl";
    }
    if (part === "meta") {
      return mac ? "⌘" : "Win";
    }
    return part.length === 1 ? part.toUpperCase() : part;
  });
  return mac ? mapped.join("") : mapped.join("+");
}

function ShortcutCard({ shortcut }: { shortcut: string }) {
  const mac = isMacOs();
  const rows = [
    ["Toggle edit", formatKeyCombo(shortcut, mac)],
    ["Undo", formatKeyCombo("mod+z", mac)],
    ["Redo", formatKeyCombo("mod+shift+z", mac)],
    ["Bold", formatKeyCombo("mod+b", mac)],
    ["Italic", formatKeyCombo("mod+i", mac)],
    ["Slash menu", "/"],
    ["Close block", "Esc"],
  ] as const;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        minWidth: 180,
      }}
    >
      {rows.map(([label, keys]) => (
        <div
          key={label}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            fontSize: "0.85em",
          }}
        >
          <span>{label}</span>
          <kbd>{keys}</kbd>
        </div>
      ))}
    </div>
  );
}

function RevertConfirm({
  changed,
  changedFiles,
  onHistory,
  onRevert,
}: {
  changed: number;
  changedFiles: string[];
  onHistory?: (
    file: string
  ) => Promise<{ afterHash: string; group?: string; timestamp: number }[]>;
  onRevert: (file?: string, index?: number) => Promise<boolean>;
}) {
  const [reverting, setReverting] = useState(false);
  const [reverted, setReverted] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [entries, setEntries] = useState<
    { afterHash: string; group?: string; timestamp: number }[]
  >([]);

  useEffect(() => {
    if (!reverted) {
      return;
    }
    const timer = setTimeout(() => setReverted(false), REVERTED_FOR);
    return () => clearTimeout(timer);
  }, [reverted]);

  const loadFileHistory = async (file: string) => {
    if (selectedFile === file) {
      setSelectedFile(null);
      setEntries([]);
      return;
    }
    setSelectedFile(file);
    if (onHistory) {
      setEntries(await onHistory(file));
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {changedFiles.map((file) => {
        const label = file.split(/[/\\]/).pop() ?? file;
        const expanded = selectedFile === file;
        return (
          <div
            key={file}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                onClick={() => {
                  loadFileHistory(file).catch(() => undefined);
                }}
                style={{ flex: 1, textAlign: "left" }}
                type="button"
              >
                {label}
              </button>
              <button
                disabled={reverting}
                onClick={async () => {
                  setReverting(true);
                  await onRevert(file);
                  setReverting(false);
                }}
                type="button"
              >
                Revert
              </button>
            </div>
            {expanded && entries.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                  paddingLeft: 8,
                }}
              >
                {entries.map((entry, index) => (
                  <button
                    disabled={reverting}
                    key={`${entry.afterHash}-${index}`}
                    onClick={async () => {
                      setReverting(true);
                      await onRevert(file, index);
                      setReverting(false);
                      setSelectedFile(null);
                    }}
                    style={{
                      textAlign: "left",
                      fontSize: "0.85em",
                      opacity: 0.85,
                    }}
                    type="button"
                  >
                    {new Date(entry.timestamp).toLocaleTimeString()}
                    {entry.group ? ` · ${entry.group}` : ""}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <button
        data-reverted={reverted ? "" : undefined}
        disabled={changed === 0 && !reverting && !reverted}
        onClick={async () => {
          if (reverting || reverted) {
            return;
          }
          setReverting(true);
          const done = await onRevert();
          setReverting(false);
          setReverted(done);
        }}
        type="button"
      >
        <span className="swap">
          <span data-shown={reverted ? undefined : ""}>
            <Trash2 size={16} />
          </span>
          <span data-shown={reverted ? "" : undefined}>
            <Check size={16} />
          </span>
        </span>
        Revert all
      </button>
    </div>
  );
}
