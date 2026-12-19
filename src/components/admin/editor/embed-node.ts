import { Node } from "@tiptap/react";
import { parseEmbedUrl } from "@/lib/embed";

declare module "@tiptap/react" {
  interface Commands<ReturnType> {
    embed: { setEmbed: (url: string) => ReturnType };
  }
}

/** YouTube (nocookie) / Vimeo embed: <div class="rt-embed" data-embed><iframe></div>. */
export const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      provider: { default: "youtube", rendered: false },
      src: { default: "", rendered: false },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-embed]",
        getAttrs: (el) => {
          const src = (el as HTMLElement).querySelector("iframe")?.getAttribute("src") ?? "";
          const e = parseEmbedUrl(src);
          return e ? { provider: e.provider, src: e.src } : false;
        },
      },
    ];
  },

  renderHTML({ node }) {
    return [
      "div",
      { class: "rt-embed", "data-embed": node.attrs.provider },
      ["iframe", { src: node.attrs.src, title: node.attrs.provider === "vimeo" ? "Vimeo video" : "YouTube video", allowfullscreen: "true" }],
    ];
  },

  addCommands() {
    return {
      setEmbed:
        (url) =>
        ({ commands }) => {
          const e = parseEmbedUrl(url);
          if (!e) return false;
          return commands.insertContent({ type: this.name, attrs: { provider: e.provider, src: e.src } });
        },
    };
  },
});
