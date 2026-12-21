"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { useEffect, useRef, useState } from "react";
import { MediaPicker } from "@/components/admin/media/media-picker";
import { useToast } from "@/components/admin/toast";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { parseEmbedUrl } from "@/lib/embed";
import { ACCEPT, uploadImage } from "@/lib/client/upload";
import type { MediaView } from "@/lib/queries/media";
import { Embed } from "./embed-node";
import { Figure, type FigureAttrs } from "./figure-node";
import { uploadProgress } from "./upload-store";
import { Toolbar } from "./toolbar";

export function RichEditor({ initialHtml, onChange, label }: { initialHtml: string; onChange: (html: string) => void; label: string }) {
  const t = useT();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const editorRef = useRef<Editor | null>(null);

  /** Insert a placeholder figure, upload, then swap in the real URL. */
  function uploadFiles(files: File[], pos?: number) {
    const ed = editorRef.current;
    if (!ed) return;
    for (const file of files.filter((f) => ACCEPT.split(",").includes(f.type))) {
      const uploadId = crypto.randomUUID();
      const blobUrl = URL.createObjectURL(file);
      uploadProgress.set(uploadId, 0);
      ed.chain().focus().insertFigure({ src: blobUrl, uploadId, alt: "" }, pos).run();

      const patch = (fn: (attrs: FigureAttrs, nodePos: number) => void) => {
        ed.state.doc.descendants((node, nodePos) => {
          if (node.type.name === "figure" && node.attrs.uploadId === uploadId) {
            fn(node.attrs as FigureAttrs, nodePos);
            return false;
          }
        });
      };

      uploadImage(file, { onProgress: (pct) => uploadProgress.set(uploadId, pct) })
        .then((m) => {
          patch((attrs, nodePos) => {
            ed.view.dispatch(
              ed.state.tr
                .setNodeMarkup(nodePos, undefined, { ...attrs, src: m.url, width: m.width, height: m.height, mediaId: m.id, alt: attrs.alt || m.alt, uploadId: null })
                .setMeta("addToHistory", false),
            );
          });
        })
        .catch((err: Error) => {
          toast(fmt(t.admin.editor.uploadFailed, { error: err.message }), "error");
          patch((_attrs, nodePos) => {
            const node = ed.state.doc.nodeAt(nodePos);
            if (node) ed.view.dispatch(ed.state.tr.delete(nodePos, nodePos + node.nodeSize).setMeta("addToHistory", false));
          });
        })
        .finally(() => {
          uploadProgress.clear(uploadId);
          URL.revokeObjectURL(blobUrl);
        });
    }
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: null, target: null } },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center", "right"] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: t.admin.editor.placeholder }),
      Figure,
      Embed,
    ],
    content: initialHtml,
    editorProps: {
      attributes: { class: "rt min-h-[24rem] px-4 py-4 sm:px-6 focus:outline-none", "aria-label": label, role: "textbox", "aria-multiline": "true" },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length) {
          // Turn a pasted bare YouTube/Vimeo link into an embed.
          const text = event.clipboardData?.getData("text/plain")?.trim() ?? "";
          if (/^https?:\/\/\S+$/.test(text) && parseEmbedUrl(text) && editorRef.current?.state.selection.empty) {
            const para = editorRef.current.state.selection.$from.parent;
            if (para.type.name === "paragraph" && para.content.size === 0) {
              editorRef.current.chain().setEmbed(text).run();
              return true;
            }
          }
          return false;
        }
        event.preventDefault();
        uploadFiles(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length) return false;
        event.preventDefault();
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        uploadFiles(files, pos);
        return true;
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  function insertFromLibrary(m: MediaView) {
    editor?.chain().focus().insertFigure({ src: m.url, width: m.width, height: m.height, mediaId: m.id, alt: m.alt, caption: m.caption }).run();
    setPickerOpen(false);
  }

  return (
    <div className="overflow-clip rounded-xl border border-border bg-bg focus-within:border-muted">
      {editor ? (
        <Toolbar editor={editor} onUpload={() => fileInput.current?.click()} onLibrary={() => setPickerOpen(true)} />
      ) : (
        <div className="h-11 border-b border-border bg-surface" />
      )}
      {editor ? <EditorContent editor={editor} /> : <div className="min-h-[24rem] animate-pulse" />}
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          uploadFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <MediaPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={insertFromLibrary} />
      <WordCount editor={editor} />
    </div>
  );
}

function WordCount({ editor }: { editor: Editor | null }) {
  const t = useT();
  const words = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? editor.state.doc.textContent.split(/\s+/).filter(Boolean).length : 0),
  });
  return <p className="border-t border-border px-4 py-1.5 text-right text-xs text-muted tabular-nums">{fmt(t.admin.editor.words, { n: words ?? 0 })}</p>;
}
