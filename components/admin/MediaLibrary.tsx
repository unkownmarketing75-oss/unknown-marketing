"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

type Media = { url: string; width: number; height: number };

const thumb = (url: string) => url.replace("/image/upload/", "/image/upload/c_fill,w_300,h_300/");

export function MediaGrid({ onPick }: { onPick: (url: string) => void }) {
  const [items, setItems] = useState<Media[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [status, setStatus] = useState("Loading…");

  const load = useCallback(async (cursor?: string) => {
    const res = await fetch(`/api/admin/media${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`);
    const body = await res.json().catch(() => null);
    if (!res.ok) return setStatus(body?.error || "Could not load the library.");
    setItems((old) => (cursor ? [...old, ...body.items] : body.items));
    setNext(body.next);
    setStatus(body.items.length || cursor ? "" : "No photos uploaded yet.");
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      {status && <p className="mb-3 text-sm text-charcoal/55">{status}</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {items.map((m) => (
          <button
            key={m.url}
            type="button"
            onClick={() => onPick(m.url)}
            title={`${m.width} × ${m.height}`}
            className="aspect-square overflow-hidden border border-charcoal/10 hover:border-nude"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(m.url)} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {next && (
        <button type="button" className="mt-4 text-sm underline" onClick={() => load(next)}>
          Load more
        </button>
      )}
    </div>
  );
}

export function MediaLibrary({
  onPick,
  onClose,
}: {
  onPick: (url: string) => void;
  onClose: () => void;
}) {
  // Rendered on <body>: a blurred parent panel would otherwise trap the "fixed" overlay.
  return createPortal(
    <div
      role="dialog"
      aria-label="Photo library"
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/70 p-4"
    >
      <div className="max-h-[85vh] w-full max-w-4xl overflow-y-auto bg-sand p-5">
        <div className="mb-4 flex justify-between">
          <h2 className="font-display text-2xl">Photo library</h2>
          <button type="button" onClick={onClose} className="text-sm underline">
            Close
          </button>
        </div>
        <MediaGrid onPick={onPick} />
      </div>
    </div>,
    document.body
  );
}
