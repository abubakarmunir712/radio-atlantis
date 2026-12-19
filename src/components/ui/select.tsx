"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

export type SelectOption<T extends string | number> = {
  value: T;
  label: React.ReactNode;
  /** Plain text for type-ahead when `label` isn't a string. */
  textValue?: string;
  /** e.g. a font preview. */
  style?: React.CSSProperties;
};

type Props<T extends string | number> = {
  value: T;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  /** Pair with <label htmlFor={id}> (e.g. the admin Field component). */
  id?: string;
  "aria-label"?: string;
  /** "md" looks like the .input fields; "sm" is a compact pill for toolbars. */
  size?: "md" | "sm";
  className?: string;
  disabled?: boolean;
  /** Keep focus where it was (e.g. in the editor) after picking an option. */
  preventFocusSteal?: boolean;
};

const MAX_H = 288;
const GAP = 6;

/**
 * A styled replacement for <select>: a button with role="combobox" and a
 * listbox popup (WAI-ARIA "select-only combobox"). Keyboard: Up/Down/Home/End
 * move, Enter/Space pick, Escape/Tab close, typing jumps to a match.
 * The popup is position: fixed next to the trigger so it isn't clipped by
 * scroll containers and still works inside a modal <dialog>.
 */
export function Select<T extends string | number>({
  value,
  onChange,
  options,
  id,
  "aria-label": ariaLabel,
  size = "md",
  className = "",
  disabled,
  preventFocusSteal,
}: Props<T>) {
  const autoId = useId();
  const triggerId = id ?? `sel-${autoId}`;
  const listId = `${triggerId}-list`;
  const optId = (i: number) => `${triggerId}-opt-${i}`;

  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  const place = useCallback(() => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - GAP * 2;
    const above = r.top - GAP * 2;
    const up = below < Math.min(MAX_H, 160) && above > below;
    setPos({
      left: Math.min(r.left, window.innerWidth - Math.max(r.width, 160) - 8),
      width: r.width,
      ...(up ? { bottom: window.innerHeight - r.top + GAP } : { top: r.bottom + GAP }),
      maxHeight: Math.min(MAX_H, up ? above : below),
    });
  }, []);

  function openList(at = selectedIndex) {
    if (disabled) return;
    place();
    setActive(at);
    setOpen(true);
  }

  function close(refocus = true) {
    setOpen(false);
    if (refocus && !preventFocusSteal) trigger.current?.focus();
  }

  function pick(i: number) {
    const o = options[i];
    close();
    if (o && o.value !== value) onChange(o.value);
  }

  // Keep the popup attached while open; close on outside press.
  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onMove = () => place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!trigger.current?.contains(t) && !list.current?.contains(t)) close(false);
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
      document.removeEventListener("pointerdown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, place]);

  // Keep the active option in view.
  useEffect(() => {
    if (open) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  function typeahead(key: string) {
    const now = Date.now();
    const t = typed.current;
    t.text = now - t.at > 600 ? key : t.text + key;
    t.at = now;
    const q = t.text.toLowerCase();
    const text = (o: SelectOption<T>) => (o.textValue ?? (typeof o.label === "string" ? o.label : String(o.value))).toLowerCase();
    const from = open ? active : selectedIndex;
    // Repeating one letter cycles through matches; otherwise match the prefix.
    const cycle = q.length > 1 && [...q].every((c) => c === q[0]);
    const order = options.map((_, i) => (from + (cycle || q.length === 1 ? 1 : 0) + i) % options.length);
    const hit = order.find((i) => text(options[i]).startsWith(cycle ? q[0] : q));
    if (hit === undefined) return;
    if (open) setActive(hit);
    else if (options[hit].value !== value) onChange(options[hit].value);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1;
    const move = (i: number) => (open ? setActive(Math.max(0, Math.min(last, i))) : openList(Math.max(0, Math.min(last, i))));
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (e.altKey) openList();
        else move(open ? active + 1 : selectedIndex);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (open && e.altKey) pick(active);
        else move(open ? active - 1 : selectedIndex);
        break;
      case "Home":
        e.preventDefault();
        move(0);
        break;
      case "End":
        e.preventDefault();
        move(last);
        break;
      case "PageDown":
      case "PageUp":
        if (open) {
          e.preventDefault();
          move(active + (e.key === "PageDown" ? 8 : -8));
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) pick(active);
        else openList();
        break;
      case "Escape":
        if (open) {
          // Don't also close a surrounding dialog.
          e.preventDefault();
          e.stopPropagation();
          close();
        }
        break;
      case "Tab":
        if (open) setOpen(false);
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(e.key);
    }
  }

  const sizing = size === "sm" ? "h-8 rounded-full bg-surface-2 pl-3 pr-2 text-sm hover:bg-border/60" : "input pr-2.5 text-left";

  return (
    <>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optId(active) : undefined}
        disabled={disabled}
        onMouseDown={preventFocusSteal ? (e) => e.preventDefault() : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        className={`inline-flex items-center justify-between gap-2 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${sizing} ${
          open && size === "md" ? "border-brand" : ""
        } ${className}`}
      >
        <span className="truncate" style={selected?.style}>
          {selected?.label}
        </span>
        <Icon name="chevronDown" className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && pos && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-labelledby={triggerId}
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          style={{ position: "fixed", left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: Math.max(pos.width, 160), maxHeight: pos.maxHeight }}
          className="z-[100] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-1.5 text-sm text-fg shadow-(--shadow-lg)"
        >
          {options.map((o, i) => {
            const isSelected = i === selectedIndex;
            return (
              <li
                key={String(o.value)}
                id={optId(i)}
                role="option"
                aria-selected={isSelected}
                onPointerMove={() => active !== i && setActive(i)}
                onClick={() => pick(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 ${i === active ? "bg-surface-2" : ""} ${
                  isSelected ? "font-semibold" : ""
                }`}
              >
                <span className="truncate" style={o.style}>
                  {o.label}
                </span>
                <Icon name="check" className={`size-4 shrink-0 text-brand-ink ${isSelected ? "" : "invisible"}`} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
