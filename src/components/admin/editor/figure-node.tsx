"use client";

import { TextSelection } from "@tiptap/pm/state";
import { Node, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { Icon } from "@/components/icons";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { useUploadProgress } from "./upload-store";

export type FigureAlign = "left" | "center" | "right";
export type FigureSize = "small" | "medium" | "large" | "full";

export type FigureAttrs = {
  src: string;
  alt: string;
  caption: string;
  align: FigureAlign;
  size: FigureSize;
  width: number | null;
  height: number | null;
  mediaId: number | null;
  uploadId: string | null;
};

declare module "@tiptap/react" {
  interface Commands<ReturnType> {
    figure: { insertFigure: (attrs: Partial<FigureAttrs>, pos?: number) => ReturnType };
  }
}

const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);

/**
 * Image block: <figure data-align data-size><img><figcaption></figure>.
 * Alt text, caption, alignment and size are node attributes edited in the node view.
 */
export const Figure = Node.create({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: "", rendered: false },
      alt: { default: "", rendered: false },
      caption: { default: "", rendered: false },
      align: { default: "center", rendered: false },
      size: { default: "large", rendered: false },
      width: { default: null, rendered: false },
      height: { default: null, rendered: false },
      mediaId: { default: null, rendered: false },
      // Transient, while an upload is in flight. Never serialized.
      uploadId: { default: null, rendered: false },
    };
  },

  parseHTML() {
    const fromImg = (img: HTMLImageElement) => ({
      src: img.getAttribute("src") ?? "",
      alt: img.getAttribute("alt") ?? "",
      width: num(img.getAttribute("width")),
      height: num(img.getAttribute("height")),
      mediaId: num(img.getAttribute("data-media-id")),
    });
    return [
      {
        tag: "figure",
        getAttrs: (el) => {
          const img = (el as HTMLElement).querySelector("img");
          if (!img) return false;
          return {
            ...fromImg(img),
            caption: (el as HTMLElement).querySelector("figcaption")?.textContent?.trim() ?? "",
            align: (el as HTMLElement).getAttribute("data-align") || "center",
            size: (el as HTMLElement).getAttribute("data-size") || "large",
          };
        },
      },
      { tag: "img[src]", getAttrs: (el) => fromImg(el as HTMLImageElement) },
    ];
  },

  renderHTML({ node }) {
    const a = node.attrs as FigureAttrs;
    const img: Record<string, string> = { src: a.src, alt: a.alt };
    if (a.width) img.width = String(a.width);
    if (a.height) img.height = String(a.height);
    if (a.mediaId) img["data-media-id"] = String(a.mediaId);
    const children: unknown[] = [["img", img]];
    if (a.caption) children.push(["figcaption", {}, a.caption]);
    return ["figure", { "data-align": a.align, "data-size": a.size }, ...children] as never;
  },

  addCommands() {
    return {
      insertFigure:
        (attrs, pos) =>
        ({ chain, state }) =>
          chain()
            .insertContentAt(pos ?? { from: state.selection.from, to: state.selection.to }, { type: this.name, attrs }, { updateSelection: true })
            // Leave a text cursor after the image so the next paste/typing doesn't replace it.
            .command(({ tr, state }) => {
              const end = tr.selection.to;
              const next = tr.doc.nodeAt(end);
              if (!next?.isTextblock) tr.insert(end, state.schema.nodes.paragraph.create());
              tr.setSelection(TextSelection.create(tr.doc, end + 1));
              return true;
            })
            .run(),
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureView);
  },
});

const ALIGNS: FigureAlign[] = ["left", "center", "right"];
// Labels are dictionary keys under t.admin.editor.
const SIZES = [
  { v: "small", key: "sizeSmall" },
  { v: "medium", key: "sizeMedium" },
  { v: "large", key: "sizeLarge" },
  { v: "full", key: "sizeFull" },
] as const satisfies readonly { v: FigureSize; key: string }[];
const ALIGN_KEYS = { left: "alignLeft", center: "alignCenter", right: "alignRight" } as const;

function FigureView({ node, updateAttributes, deleteNode, selected, editor }: NodeViewProps) {
  const t = useT();
  const a = node.attrs as FigureAttrs;
  const pct = useUploadProgress(a.uploadId);
  const uploading = a.uploadId !== null;
  const editable = editor.isEditable;

  return (
    <NodeViewWrapper as="figure" data-align={a.align} data-size={a.size} className={`relative ${selected ? "rt-selected" : ""}`}>
      <div className="relative" data-drag-handle>
        {/* eslint-disable-next-line @next/next/no-img-element -- editor preview, may be a blob: URL */}
        <img src={a.src} alt={a.alt} width={a.width ?? undefined} height={a.height ?? undefined} className={uploading ? "opacity-50" : ""} draggable={false} />
        {uploading && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="w-2/3 max-w-xs rounded-lg bg-black/75 p-3 text-center text-sm text-white" role="status">
              {fmt(t.admin.editor.uploading, { pct: pct ?? 0 })}
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full bg-brand transition-[width]" style={{ width: `${pct ?? 0}%` }} />
              </div>
            </div>
          </div>
        )}
        {!a.alt && !uploading && (
          <span className="absolute top-2 left-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-black">{t.admin.editor.altMissing}</span>
        )}
      </div>
      {a.caption && !selected && <figcaption>{a.caption}</figcaption>}

      {selected && editable && !uploading && (
        <div contentEditable={false} className="not-prose mt-2 space-y-2 rounded-lg border border-border bg-surface p-3 text-sm" onKeyDown={(e) => e.stopPropagation()}>
          <label className="block">
            <span className="mb-1 block text-xs text-muted">{t.admin.editor.alt}</span>
            <input className="input" value={a.alt} placeholder={t.admin.editor.altHint} onChange={(e) => updateAttributes({ alt: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-muted">{t.admin.editor.caption}</span>
            <input className="input" value={a.caption} onChange={(e) => updateAttributes({ caption: e.target.value })} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label={t.admin.editor.align} className="flex gap-1">
              {ALIGNS.map((al) => (
                <button
                  key={al}
                  type="button"
                  aria-pressed={a.align === al}
                  title={t.admin.editor[ALIGN_KEYS[al]]}
                  onClick={() => updateAttributes({ align: al })}
                  className={`rounded-full px-2 py-1 text-xs ${a.align === al ? "bg-brand text-brand-contrast" : "bg-surface-2"}`}
                >
                  {t.admin.editor[ALIGN_KEYS[al]]}
                </button>
              ))}
            </div>
            <div role="group" aria-label={t.admin.editor.size} className="flex gap-1">
              {SIZES.map((s) => (
                <button
                  key={s.v}
                  type="button"
                  aria-pressed={a.size === s.v}
                  onClick={() => updateAttributes({ size: s.v })}
                  className={`rounded-full px-2 py-1 text-xs ${a.size === s.v ? "bg-brand text-brand-contrast" : "bg-surface-2"}`}
                >
                  {t.admin.editor[s.key]}
                </button>
              ))}
            </div>
            <button type="button" onClick={deleteNode} className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-danger hover:bg-danger/10">
              <Icon name="trash" className="size-3.5" />
              {t.admin.editor.removeImage}
            </button>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}
