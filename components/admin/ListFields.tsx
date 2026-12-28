"use client";

import { AdminGhostButton, inputClass, textareaClass } from "@/components/admin/CmsHooks";

const caption = "text-[11px] uppercase tracking-[0.18em] text-charcoal/45";

/** Add, remove and reorder rows. Blank rows are allowed while typing and dropped on save. */
export function Rows<T>({
  label,
  items,
  blank,
  onChange,
  render,
}: {
  label: string;
  items: T[];
  blank: T;
  onChange: (items: T[]) => void;
  render: (item: T, set: (next: T) => void, addBelow: () => void) => React.ReactNode;
}) {
  const move = (i: number, by: number) => {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  const insert = (at: number) => onChange([...items.slice(0, at), blank, ...items.slice(at)]);

  return (
    <div className="space-y-2">
      <span className={caption}>{label}</span>
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-1">
          <div className="min-w-0 flex-1 space-y-2">
            {render(
              item,
              (next) => onChange(items.map((old, j) => (j === i ? next : old))),
              () => insert(i + 1)
            )}
          </div>
          <AdminGhostButton onClick={() => i > 0 && move(i, -1)}>↑</AdminGhostButton>
          <AdminGhostButton onClick={() => i < items.length - 1 && move(i, 1)}>↓</AdminGhostButton>
          <AdminGhostButton danger onClick={() => onChange(items.filter((_, j) => j !== i))}>
            ✕
          </AdminGhostButton>
        </div>
      ))}
      <AdminGhostButton onClick={() => insert(items.length)}>+ Add</AdminGhostButton>
    </div>
  );
}

const onEnter = (action: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === "Enter") {
    e.preventDefault();
    action();
  }
};

export function ListField(props: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <Rows
      label={props.label}
      items={props.value}
      blank=""
      onChange={props.onChange}
      render={(item, set, addBelow) => (
        <input
          className={inputClass}
          value={item}
          autoFocus={item === ""}
          onChange={(e) => set(e.target.value)}
          onKeyDown={onEnter(addBelow)}
        />
      )}
    />
  );
}

export function PairsField(props: {
  label: string;
  value: { label: string; value: string }[];
  onChange: (value: { label: string; value: string }[]) => void;
}) {
  return (
    <Rows
      label={props.label}
      items={props.value}
      blank={{ label: "", value: "" }}
      onChange={props.onChange}
      render={(item, set, addBelow) => (
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className={inputClass}
            placeholder="Label, e.g. Reach"
            value={item.label}
            onChange={(e) => set({ ...item, label: e.target.value })}
          />
          <input
            className={inputClass}
            placeholder="Value, e.g. +120%"
            value={item.value}
            onChange={(e) => set({ ...item, value: e.target.value })}
            onKeyDown={onEnter(addBelow)}
          />
        </div>
      )}
    />
  );
}

export function FaqField(props: {
  label: string;
  value: { q: string; a: string }[];
  onChange: (value: { q: string; a: string }[]) => void;
}) {
  return (
    <Rows
      label={props.label}
      items={props.value}
      blank={{ q: "", a: "" }}
      onChange={props.onChange}
      render={(item, set) => (
        <>
          <input
            className={inputClass}
            placeholder="Question"
            value={item.q}
            onChange={(e) => set({ ...item, q: e.target.value })}
          />
          <textarea
            className={textareaClass}
            placeholder="Answer"
            value={item.a}
            onChange={(e) => set({ ...item, a: e.target.value })}
          />
        </>
      )}
    />
  );
}
