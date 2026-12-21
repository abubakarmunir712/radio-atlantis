"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { parseEmbedUrl } from "@/lib/embed";
import { Select } from "@/components/ui/select";

function Btn({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(ev) => ev.preventDefault()} // keep the editor selection
      onClick={onClick}
      className={`grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-sm transition-colors disabled:opacity-40 ${
        active ? "bg-brand/20 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />;

export function Toolbar({ editor, onUpload, onLibrary }: { editor: Editor; onUpload: () => void; onLibrary: () => void }) {
  const e = useT().admin.editor;
  const [popover, setPopover] = useState<null | "link" | "embed">(null);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");

  const s = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      block: ed.isActive("heading", { level: 2 }) ? "h2" : ed.isActive("heading", { level: 3 }) ? "h3" : "p",
      bold: ed.isActive("bold"),
      italic: ed.isActive("italic"),
      underline: ed.isActive("underline"),
      strike: ed.isActive("strike"),
      link: ed.isActive("link"),
      bullet: ed.isActive("bulletList"),
      ordered: ed.isActive("orderedList"),
      quote: ed.isActive("blockquote"),
      code: ed.isActive("codeBlock"),
      left: ed.isActive({ textAlign: "left" }),
      center: ed.isActive({ textAlign: "center" }),
      right: ed.isActive({ textAlign: "right" }),
      table: ed.isActive("table"),
      canUndo: ed.can().undo(),
      canRedo: ed.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  function openPopover(kind: "link" | "embed") {
    setErr("");
    setUrl(kind === "link" ? (editor.getAttributes("link").href ?? "") : "");
    setPopover((p) => (p === kind ? null : kind));
  }

  function apply() {
    if (popover === "link") {
      const href = url.trim();
      if (!href) chain().extendMarkRange("link").unsetLink().run();
      else {
        const safe = /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : `https://${href}`;
        chain().extendMarkRange("link").setLink({ href: safe }).run();
      }
    } else if (popover === "embed") {
      if (!parseEmbedUrl(url)) return setErr(e.embedInvalid);
      chain().setEmbed(url).run();
    }
    setPopover(null);
  }

  return (
    <div className="sticky top-14 z-10 border-b border-border bg-surface lg:top-0">
      <div role="toolbar" aria-label={e.toolbar} className="flex flex-wrap items-center gap-0.5 p-1.5">
        <Select
          aria-label={e.paragraph}
          size="sm"
          preventFocusSteal
          value={s.block}
          onChange={(v) => {
            if (v === "p") chain().setParagraph().run();
            else chain().toggleHeading({ level: v === "h2" ? 2 : 3 }).run();
          }}
          options={[
            { value: "p", label: e.paragraph },
            { value: "h2", label: e.h2 },
            { value: "h3", label: e.h3 },
          ]}
        />
        <Sep />
        <Btn label={e.bold} active={s.bold} onClick={() => chain().toggleBold().run()}>
          <b>B</b>
        </Btn>
        <Btn label={e.italic} active={s.italic} onClick={() => chain().toggleItalic().run()}>
          <i>I</i>
        </Btn>
        <Btn label={e.underline} active={s.underline} onClick={() => chain().toggleUnderline().run()}>
          <u>U</u>
        </Btn>
        <Btn label={e.strike} active={s.strike} onClick={() => chain().toggleStrike().run()}>
          <s>S</s>
        </Btn>
        <Btn label={e.link} active={s.link || popover === "link"} onClick={() => openPopover("link")}>
          <Icon name="link" className="size-4" />
        </Btn>
        <Sep />
        <Btn label={e.bulletList} active={s.bullet} onClick={() => chain().toggleBulletList().run()}>
          •≡
        </Btn>
        <Btn label={e.orderedList} active={s.ordered} onClick={() => chain().toggleOrderedList().run()}>
          1≡
        </Btn>
        <Btn label={e.blockquote} active={s.quote} onClick={() => chain().toggleBlockquote().run()}>
          ❝
        </Btn>
        <Btn label={e.codeBlock} active={s.code} onClick={() => chain().toggleCodeBlock().run()}>
          {"</>"}
        </Btn>
        <Btn label={e.hr} onClick={() => chain().setHorizontalRule().run()}>
          ―
        </Btn>
        <Sep />
        <Btn label={e.alignLeft} active={s.left} onClick={() => chain().setTextAlign("left").run()}>
          ⇤
        </Btn>
        <Btn label={e.alignCenter} active={s.center} onClick={() => chain().setTextAlign("center").run()}>
          ↔
        </Btn>
        <Btn label={e.alignRight} active={s.right} onClick={() => chain().setTextAlign("right").run()}>
          ⇥
        </Btn>
        <Sep />
        <Btn label={e.image} onClick={onUpload}>
          <Icon name="upload" className="size-4" />
        </Btn>
        <Btn label={e.library} onClick={onLibrary}>
          <Icon name="image" className="size-4" />
        </Btn>
        <Btn label={e.embed} active={popover === "embed"} onClick={() => openPopover("embed")}>
          <Icon name="play" className="size-3.5" />
        </Btn>
        <Btn label={e.table} active={s.table} onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          ▦
        </Btn>
        <Sep />
        <Btn label={e.undo} disabled={!s.canUndo} onClick={() => chain().undo().run()}>
          ↶
        </Btn>
        <Btn label={e.redo} disabled={!s.canRedo} onClick={() => chain().redo().run()}>
          ↷
        </Btn>
      </div>

      {s.table && (
        <div className="flex flex-wrap gap-1 border-t border-border px-1.5 py-1 text-xs">
          {[
            [e.addRow, () => chain().addRowAfter().run()],
            [e.addCol, () => chain().addColumnAfter().run()],
            [e.delRow, () => chain().deleteRow().run()],
            [e.delCol, () => chain().deleteColumn().run()],
            [e.delTable, () => chain().deleteTable().run()],
          ].map(([label, fn]) => (
            <button key={label as string} type="button" onMouseDown={(ev) => ev.preventDefault()} onClick={fn as () => void} className="rounded-full px-2 py-1 text-muted hover:bg-surface-2 hover:text-fg">
              {label as string}
            </button>
          ))}
        </div>
      )}

      {popover && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border p-2">
          <input
            autoFocus
            type="url"
            value={url}
            onChange={(ev) => setUrl(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                apply();
              } else if (ev.key === "Escape") setPopover(null);
            }}
            placeholder={popover === "link" ? "https://" : "https://youtube.com/watch?v=…"}
            aria-label={popover === "link" ? e.linkUrl : e.embedUrl}
            className="input h-8 max-w-md flex-1 py-1"
          />
          <button type="button" className="btn-primary h-8 py-0" onClick={apply}>
            {e.apply}
          </button>
          {popover === "link" && s.link && (
            <button type="button" className="btn-ghost h-8 py-0" onClick={() => (chain().extendMarkRange("link").unsetLink().run(), setPopover(null))}>
              {e.unlink}
            </button>
          )}
          {err && (
            <span role="alert" className="text-xs text-danger">
              {err}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
