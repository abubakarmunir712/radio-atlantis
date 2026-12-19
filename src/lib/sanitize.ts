import sanitizeHtml from "sanitize-html";

// Strict allowlist for rich text produced by the Tiptap editor. Applied when
// content is saved AND again when it is rendered.

const EMBED_SRC = /^https:\/\/(?:www\.youtube-nocookie\.com\/embed\/[\w-]{6,20}|player\.vimeo\.com\/video\/\d{1,15})(?:\?[\w=&.-]*)?$/;
const IMG_SRC = /^(?:\/uploads\/[\w/.-]+|https:\/\/[^\s"'<>]+)$/;
const ALIGN = new Set(["left", "center", "right"]);
const SIZE = new Set(["small", "medium", "large", "full"]);

const base: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "h2", "h3", "strong", "b", "em", "i", "u", "s", "a", "br",
    "ul", "ol", "li", "blockquote", "pre", "code", "hr",
    "table", "thead", "tbody", "tr", "th", "td", "colgroup", "col",
    "figure", "figcaption", "img", "div", "iframe",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height", "data-media-id"],
    figure: ["data-align", "data-size"],
    div: ["data-embed", "class"],
    iframe: ["src", "title", "allow", "allowfullscreen", "loading", "referrerpolicy"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
    p: ["style"],
    h2: ["style"],
    h3: ["style"],
    ol: ["start"],
    pre: ["class"],
    code: ["class"],
  },
  allowedClasses: { div: ["rt-embed"], code: [/^language-[\w-]+$/] as unknown as string[] },
  allowedStyles: {
    "*": { "text-align": [/^(left|right|center|justify)$/] },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"] },
  allowProtocolRelative: false,
  allowedIframeHostnames: ["www.youtube-nocookie.com", "player.vimeo.com"],
  disallowedTagsMode: "discard",
  exclusiveFilter: (frame) => {
    if (frame.tag === "img") return !IMG_SRC.test(frame.attribs.src ?? "");
    if (frame.tag === "iframe") return !EMBED_SRC.test(frame.attribs.src ?? "");
    if (frame.tag === "div") return frame.attribs["data-embed"] !== "youtube" && frame.attribs["data-embed"] !== "vimeo";
    return false;
  },
  transformTags: {
    a: (tagName, attribs) => {
      const href = attribs.href ?? "";
      const external = /^https?:\/\//i.test(href);
      const out: Record<string, string> = { href };
      if (external || attribs.target === "_blank") {
        out.target = "_blank";
        out.rel = "noopener noreferrer nofollow";
      }
      return { tagName, attribs: out };
    },
    figure: (tagName, attribs) => {
      const out: Record<string, string> = {};
      if (ALIGN.has(attribs["data-align"])) out["data-align"] = attribs["data-align"];
      if (SIZE.has(attribs["data-size"])) out["data-size"] = attribs["data-size"];
      return { tagName, attribs: out };
    },
    img: (tagName, attribs) => {
      const out: Record<string, string> = { src: attribs.src ?? "", alt: attribs.alt ?? "" };
      for (const k of ["width", "height"] as const) {
        const n = Number(attribs[k]);
        if (Number.isInteger(n) && n > 0 && n < 20000) out[k] = String(n);
      }
      if (/^\d+$/.test(attribs["data-media-id"] ?? "")) out["data-media-id"] = attribs["data-media-id"];
      return { tagName, attribs: out };
    },
  },
};

/** Sanitize editor HTML before storing it. */
export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, base)
    .replace(/<p>(?:\s|<br \/>)*<\/p>/g, "")
    .trim();
}

const renderOptions: sanitizeHtml.IOptions = {
  ...base,
  allowedAttributes: {
    ...base.allowedAttributes,
    img: [...(base.allowedAttributes as Record<string, string[]>).img, "loading", "decoding"],
  },
  transformTags: {
    ...base.transformTags,
    img: (tagName, attribs) => {
      const r = (base.transformTags!.img as sanitizeHtml.Transformer)(tagName, attribs);
      return { tagName: r.tagName, attribs: { ...r.attribs, loading: "lazy", decoding: "async" } };
    },
    iframe: (tagName, attribs) => ({
      tagName,
      attribs: {
        src: attribs.src ?? "",
        title: attribs.title || "Embedded video",
        allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen",
        allowfullscreen: "",
        loading: "lazy",
        referrerpolicy: "strict-origin-when-cross-origin",
      },
    }),
  },
};

/** Sanitize stored HTML again at render time (defence in depth). */
export function renderContent(html: string): string {
  return sanitizeHtml(html, renderOptions);
}

/** Plain-text version for excerpts, meta descriptions and RSS. */
export function toPlainText(html: string, max = 300): string {
  const spaced = html.replace(/<\/(?:p|h2|h3|li|figcaption|blockquote|pre|td|th)>|<br\s*\/?>/gi, "$& ");
  const text = sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
