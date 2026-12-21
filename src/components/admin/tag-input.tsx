"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";

export function TagInput({ id, value, onChange }: { id: string; value: string[]; onChange: (tags: string[]) => void }) {
  const t = useT();
  const [draft, setDraft] = useState("");

  function commit(raw: string) {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < 20) next.push(p.slice(0, 40));
    onChange(next);
    setDraft("");
  }

  return (
    <div className="input flex min-h-10 flex-wrap items-center gap-1.5 py-1.5">
      {value.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-0.5 pr-1 pl-2.5 text-xs">
          {tag}
          <button
            type="button"
            className="grid size-4 place-items-center rounded-full hover:bg-bg"
            aria-label={fmt(t.admin.posts.removeTag, { tag })}
            onClick={() => onChange(value.filter((x) => x !== tag))}
          >
            <Icon name="x" className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => (e.target.value.includes(",") ? commit(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => draft && commit(draft)}
        className="min-w-24 flex-1 bg-transparent text-sm outline-none"
        aria-describedby={`${id}-hint`}
      />
    </div>
  );
}
