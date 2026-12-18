import { posToDOMRect } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import {
  Bold,
  Check,
  ChevronDown,
  Code,
  ImagePlus,
  Italic,
  Link,
  Strikethrough,
} from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { type ClientConfig, COMPONENT_REGISTRY } from "../shared/config";
import { readJsxProps, writeJsxProps } from "../shared/jsx";
import { Anchored } from "./anchored";
import { errorText } from "./api";
import { markOpen } from "./editor";
import type { Run } from "./run";

const SHOW_DELAY = 600;

const LANGUAGES = [
  "bash",
  "css",
  "diff",
  "html",
  "js",
  "json",
  "jsx",
  "md",
  "mdx",
  "python",
  "sql",
  "ts",
  "tsx",
  "yaml",
];

function readSelectedNodes(current: Run["editor"]["state"]["selection"]) {
  if (!(current instanceof NodeSelection)) {
    return { jsxInfo: null, jsxRaw: null, selectedImage: null };
  }
  const selectedImage =
    current.node.type.name === "image"
      ? (current.node.attrs as { alt?: string | null; title?: string | null })
      : null;
  const jsxRaw =
    current.node.type.name === "jsxBlock"
      ? ((current.node.attrs as { raw?: string }).raw ?? null)
      : null;
  return {
    jsxInfo: jsxRaw ? readJsxProps(jsxRaw) : null,
    jsxRaw,
    selectedImage,
  };
}

export function Bubble({
  run,
  config,
  onRoutes,
}: {
  run: Run;
  config: ClientConfig;
  onRoutes?: () => Promise<string[]>;
}) {
  const { editor } = run;
  const { from, to, empty } = editor.state.selection;
  const hasText = editor.state.doc.textBetween(from, to).length > 0;

  const selection = `${from}:${to}`;
  const inCode = editor.isActive("codeBlock");
  const language = (editor.getAttributes("codeBlock").language ?? "") as string;
  const meta = (editor.getAttributes("codeBlock").meta ?? "") as string;
  const { jsxInfo, jsxRaw, selectedImage } = readSelectedNodes(
    editor.state.selection
  );
  const [imageField, setImageField] = useState<HTMLInputElement | null>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const settled = useSettledSelection(editor.view.dom, selection);
  const selecting = !(
    empty ||
    !hasText ||
    inCode ||
    !settled ||
    !editor.view.hasFocus()
  );
  const { draft, linking, open, setDraft } = useLinkDraft(
    selection,
    selecting,
    linkField,
    inCode || Boolean(selectedImage) || Boolean(jsxInfo)
  );

  const chain = () => editor.chain().focus();
  const languageTrigger = useRef<HTMLButtonElement>(null);
  const [languageMenu, setLanguageMenu] = useState(false);
  const [languageActive, setLanguageActive] = useState(0);
  const languages = languageList(language);

  useEffect(() => {
    if (!languageMenu) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const trigger = languageTrigger.current;
      const root = trigger?.getRootNode();
      const menu =
        root instanceof ShadowRoot
          ? root.querySelector(".language-menu")
          : null;
      const path = event.composedPath();
      if (
        trigger &&
        !(path.includes(trigger) || (menu && path.includes(menu)))
      ) {
        setLanguageMenu(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => window.removeEventListener("pointerdown", onPointerDown, true);
  }, [languageMenu]);

  const chooseLanguage = (item: string) => {
    editor
      .chain()
      .focus()
      .updateAttributes("codeBlock", { language: item || null })
      .run();
    setLanguageMenu(false);
  };

  const openLanguageMenu = () => {
    setLanguageActive(Math.max(0, languages.indexOf(language)));
    setLanguageMenu(true);
  };

  const languageKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape" && languageMenu) {
      event.preventDefault();
      setLanguageMenu(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!languageMenu) {
        openLanguageMenu();
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setLanguageActive((index) =>
        Math.min(languages.length - 1, Math.max(0, index + step))
      );
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && languageMenu) {
      event.preventDefault();
      chooseLanguage(languages[languageActive] ?? "");
    }
  };

  const button = (
    label: ReactNode,
    name: string,
    active: boolean,
    action: () => void
  ) => (
    <button
      aria-label={name}
      aria-pressed={active}
      key={name}
      onClick={action}
      onMouseDown={(e) => e.preventDefault()}
      type="button"
    >
      {label}
    </button>
  );

  const toggleJsxMark = (mark: ClientConfig["marks"][number]) => {
    const type = editor.schema.marks.jsx;
    const instance = type.create({
      close: `</${mark.tag}>`,
      name: mark.tag,
      open: markOpen(mark),
    });
    const active = editor.isActive("jsx", { open: markOpen(mark) });
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        if (active) {
          tr.removeMark(from, to, instance);
        } else {
          tr.addMark(from, to, instance);
        }
        return true;
      })
      .run();
  };

  const openImagePicker = () => {
    imageField?.click();
  };

  const pickImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) {
      return;
    }
    try {
      const { url } = await run.upload(file);
      if (selectedImage) {
        editor.chain().focus().updateAttributes("image", { src: url }).run();
      } else {
        editor
          .chain()
          .focus()
          .insertContent({ attrs: { alt: "", src: url }, type: "image" })
          .run();
      }
    } catch (error) {
      run.onError(errorText(error));
    }
  };

  const inTable = editor.isActive("table");

  let panel: ReactNode;
  if (draft !== null) {
    panel = (
      <LinkForm
        draft={draft}
        linkField={linkField}
        onApply={(href) => {
          if (href) {
            chain().extendMarkRange("link").setLink({ href }).run();
          } else {
            chain().extendMarkRange("link").unsetLink().run();
          }
          setDraft(null);
        }}
        onCancel={() => {
          setDraft(null);
          editor.commands.focus();
        }}
        onDraft={setDraft}
        onRoutes={onRoutes}
      />
    );
  } else if (inCode) {
    panel = (
      <>
        <button
          aria-activedescendant={
            languageMenu ? `onpage-language-${languageActive}` : undefined
          }
          aria-controls="onpage-language-menu"
          aria-expanded={languageMenu}
          aria-label="Code language"
          className="language-trigger"
          onClick={() => {
            setLanguageActive(Math.max(0, languages.indexOf(language)));
            setLanguageMenu(!languageMenu);
          }}
          onKeyDown={languageKeyDown}
          onMouseDown={(event) => event.preventDefault()}
          ref={languageTrigger}
          role="combobox"
          type="button"
        >
          <span>{language || "Plain text"}</span>
          <ChevronDown size={12} />
        </button>
        <MetaInput editor={editor} meta={meta} />
      </>
    );
  } else if (selectedImage) {
    panel = (
      <ImagePanel
        button={button}
        editor={editor}
        onReplace={openImagePicker}
        selectedImage={selectedImage}
      />
    );
  } else if (jsxInfo && jsxRaw) {
    panel = (
      <JsxPropsPanel
        editor={editor}
        name={jsxInfo.name}
        props={jsxInfo.props}
        raw={jsxRaw}
      />
    );
  } else {
    panel = (
      <>
        {button(<Bold size={16} />, "Bold", editor.isActive("bold"), () =>
          chain().toggleBold().run()
        )}
        {button(<Italic size={16} />, "Italic", editor.isActive("italic"), () =>
          chain().toggleItalic().run()
        )}
        {button(
          <Strikethrough size={16} />,
          "Strike",
          editor.isActive("strike"),
          () => chain().toggleMark("strike").run()
        )}
        {button(<Code size={16} />, "Code", editor.isActive("code"), () =>
          chain().toggleCode().run()
        )}
        {button(<Link size={16} />, "Link", editor.isActive("link"), () =>
          setDraft(
            (editor.getAttributes("link").href as string | undefined) ?? ""
          )
        )}
        {button(<ImagePlus size={16} />, "Image", false, openImagePicker)}
        <input
          accept="image/*"
          className="image-field"
          onChange={pickImage}
          ref={setImageField}
          type="file"
        />
        {config.marks.length > 0 && <span className="sep" />}
        {config.marks.map((mark) =>
          button(
            mark.name,
            mark.name,
            editor.isActive("jsx", { open: markOpen(mark) }),
            () => toggleJsxMark(mark)
          )
        )}
        {inTable && (
          <TableActions button={button} chain={chain} editor={editor} />
        )}
      </>
    );
  }

  return (
    <>
      <Anchored
        className="panel toolbar"
        context={editor.view.dom}
        focus={linking ? linkField : undefined}
        gap={8}
        open={open}
        placement="top"
        rect={() => posToDOMRect(editor.view, from, to)}
      >
        {panel}
      </Anchored>
      <LanguageMenu
        chooseLanguage={chooseLanguage}
        editor={editor}
        languageActive={languageActive}
        languageMenu={languageMenu && inCode}
        languages={languages}
        languageTrigger={languageTrigger}
        setLanguageActive={setLanguageActive}
      />
    </>
  );
}

function languageList(language: string): string[] {
  return [
    "",
    ...(language && !LANGUAGES.includes(language) ? [language] : []),
    ...LANGUAGES,
  ];
}

function MetaInput({ editor, meta }: { editor: Run["editor"]; meta: string }) {
  return (
    <input
      aria-label="Code meta"
      className="image-label"
      onChange={(event) =>
        editor
          .chain()
          .updateAttributes("codeBlock", {
            meta: event.target.value || null,
          })
          .run()
      }
      placeholder="meta"
      value={meta}
    />
  );
}

function LanguageMenu({
  chooseLanguage,
  editor,
  languageActive,
  languageMenu,
  languageTrigger,
  languages,
  setLanguageActive,
}: {
  chooseLanguage: (item: string) => void;
  editor: Run["editor"];
  languageActive: number;
  languageMenu: boolean;
  languageTrigger: React.RefObject<HTMLButtonElement | null>;
  languages: string[];
  setLanguageActive: (index: number) => void;
}) {
  const activeLanguage = (editor.getAttributes("codeBlock").language ??
    "") as string;
  const currentLanguage = (item: string) =>
    (item || null) === (activeLanguage || null);

  return (
    <Anchored
      className="menu language-menu"
      context={editor.view.dom}
      gap={6}
      label="Code language"
      open={languageMenu}
      placement="bottom-start"
      rect={() => languageTrigger.current?.getBoundingClientRect() ?? null}
      role="listbox"
    >
      {languages.map((item, index) => (
        <button
          aria-selected={currentLanguage(item)}
          data-active={index === languageActive ? "" : undefined}
          id={`onpage-language-${index}`}
          key={item || "plain"}
          onClick={() => chooseLanguage(item)}
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => setLanguageActive(index)}
          role="option"
          tabIndex={-1}
          type="button"
        >
          <span>{item || "Plain text"}</span>
          <span className="menu-check">
            {currentLanguage(item) && <Check size={16} />}
          </span>
        </button>
      ))}
    </Anchored>
  );
}

function useLinkDraft(
  selection: string,
  selecting: boolean,
  field: RefObject<HTMLInputElement | null>,
  force: boolean
) {
  const [link, setLink] = useState<{
    at: string;
    dismissed: boolean;
    href: string;
  } | null>(null);

  if (link && !link.dismissed && link.at !== selection) {
    setLink({ ...link, dismissed: true });
  }
  if (link?.dismissed && selecting) {
    setLink(null);
  }
  const linking = link !== null && !link.dismissed && link.at === selection;
  const open = linking || selecting || force;

  useEffect(() => {
    if (!linking) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const panel = field.current?.closest(".toolbar");
      if (!(panel && event.composedPath().includes(panel))) {
        setLink((current) => current && { ...current, dismissed: true });
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => window.removeEventListener("pointerdown", onPointerDown, true);
  }, [linking, field]);

  return {
    draft: linking || !open ? (link?.href ?? null) : null,
    linking,
    open,
    setDraft: (href: string | null) =>
      setLink(href === null ? null : { at: selection, dismissed: false, href }),
  };
}

function LinkForm({
  draft,
  linkField,
  onApply,
  onCancel,
  onDraft,
  onRoutes,
}: {
  draft: string;
  linkField: RefObject<HTMLInputElement | null>;
  onApply: (href: string) => void;
  onCancel: () => void;
  onDraft: (value: string) => void;
  onRoutes?: () => Promise<string[]>;
}) {
  const [routes, setRoutes] = useState<string[]>([]);
  useEffect(() => {
    if (!onRoutes) {
      return;
    }
    let active = true;
    onRoutes()
      .then((items) => {
        if (active) {
          setRoutes(items);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [onRoutes]);

  const query = draft.trim().toLowerCase();
  const matches = routes
    .filter((route) => !query || route.toLowerCase().includes(query))
    .slice(0, 5);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft.trim());
      }}
    >
      <input
        aria-label="Link URL"
        className="link-input"
        list={routes.length ? "onpage-route-list" : undefined}
        onChange={(event) => onDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        placeholder="Paste a link or pick a route"
        ref={linkField}
        value={draft}
      />
      {matches.length > 0 && (
        <datalist id="onpage-route-list">
          {matches.map((route) => (
            <option key={route} value={route}>
              {route}
            </option>
          ))}
        </datalist>
      )}
    </form>
  );
}

function JsxPropsPanel({
  editor,
  name,
  props,
  raw,
}: {
  editor: Run["editor"];
  name: string;
  props: Record<string, boolean | string>;
  raw: string;
}) {
  const schema = COMPONENT_REGISTRY[name]?.props ?? [];
  const schemaByName = new Map(schema.map((item) => [item.name, item]));
  const merged: Record<string, boolean | string> = {};
  for (const item of schema) {
    merged[item.name] =
      item.type === "boolean"
        ? Boolean(item.default ?? false)
        : String(item.default ?? "");
  }
  for (const [key, value] of Object.entries(props)) {
    merged[key] = value;
  }
  const entries = Object.entries(merged);
  return (
    <>
      <span className="hint">{`<${name}>`}</span>
      {entries.map(([key, value]) => {
        const def = schemaByName.get(key);
        if (def?.type === "enum" && def.options?.length) {
          return (
            <select
              aria-label={key}
              className="image-label"
              key={key}
              onChange={(event) =>
                editor
                  .chain()
                  .updateAttributes("jsxBlock", {
                    raw: writeJsxProps(raw, {
                      ...merged,
                      [key]: event.target.value,
                    }),
                  })
                  .run()
              }
              value={String(value)}
            >
              {def.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          );
        }
        return typeof value === "boolean" ? (
          <button
            className="action"
            data-active={value ? "" : undefined}
            key={key}
            onClick={() =>
              editor
                .chain()
                .updateAttributes("jsxBlock", {
                  raw: writeJsxProps(raw, { ...merged, [key]: !value }),
                })
                .run()
            }
            type="button"
          >
            {key}
          </button>
        ) : (
          <input
            aria-label={key}
            className="image-label"
            key={key}
            onChange={(event) =>
              editor
                .chain()
                .updateAttributes("jsxBlock", {
                  raw: writeJsxProps(raw, {
                    ...merged,
                    [key]: event.target.value,
                  }),
                })
                .run()
            }
            placeholder={key}
            value={value}
          />
        );
      })}
    </>
  );
}

function ImagePanel({
  button,
  editor,
  onReplace,
  selectedImage,
}: {
  button: (
    content: ReactNode,
    label: string,
    active: boolean,
    onClick: () => void,
    disabled?: boolean
  ) => ReactNode;
  editor: Run["editor"];
  onReplace: () => void;
  selectedImage: { alt?: string | null; title?: string | null };
}) {
  return (
    <>
      {button(<ImagePlus size={16} />, "Replace image", false, onReplace)}
      <input
        aria-label="Image description"
        className="image-label"
        onChange={(event) =>
          editor
            .chain()
            .updateAttributes("image", { alt: event.target.value })
            .run()
        }
        placeholder="Describe the image"
        value={selectedImage.alt ?? ""}
      />
      <input
        aria-label="Image caption"
        className="image-label"
        onChange={(event) =>
          editor
            .chain()
            .updateAttributes("image", { title: event.target.value })
            .run()
        }
        placeholder="Caption"
        value={selectedImage.title ?? ""}
      />
    </>
  );
}

function TableActions({
  button,
  chain,
  editor,
}: {
  button: (
    label: ReactNode,
    name: string,
    active: boolean,
    action: () => void
  ) => ReactNode;
  chain: () => ReturnType<Run["editor"]["chain"]>;
  editor: Run["editor"];
}) {
  return (
    <>
      <span className="sep" />
      {button("Row ↑", "Add row before", false, () =>
        chain().addRowBefore().run()
      )}
      {button("Row ↓", "Add row after", false, () =>
        chain().addRowAfter().run()
      )}
      {button("Col ←", "Add column before", false, () =>
        chain().addColumnBefore().run()
      )}
      {button("Col →", "Add column after", false, () =>
        chain().addColumnAfter().run()
      )}
      {button("Row −", "Delete row", false, () => chain().deleteRow().run())}
      {button("Col −", "Delete column", false, () =>
        chain().deleteColumn().run()
      )}
      {button(
        "Header",
        "Toggle header row",
        editor.isActive("tableHeader"),
        () => chain().toggleHeaderRow().run()
      )}
      {button("Table −", "Delete table", false, () =>
        chain().deleteTable().run()
      )}
    </>
  );
}

function useSettledSelection(target: HTMLElement, selection: string) {
  const [pressed, setPressed] = useState(false);
  const [settledOn, setSettledOn] = useState<string | null>(null);

  useEffect(() => {
    const press = () => {
      setPressed(true);
      setSettledOn(null);
    };
    const release = () => setPressed(false);
    target.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      target.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [target]);

  useEffect(() => {
    if (pressed) {
      return;
    }
    const timer = setTimeout(() => setSettledOn(selection), SHOW_DELAY);
    return () => clearTimeout(timer);
  }, [pressed, selection]);

  return !pressed && settledOn === selection;
}
