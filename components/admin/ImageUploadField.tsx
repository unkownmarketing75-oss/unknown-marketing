"use client";

import { useEffect, useRef, useState } from "react";
import { formatBytes } from "@/lib/image-compress";
import { uploadToCloudinary } from "@/lib/upload";
import { AdminGhostButton, inputClass } from "@/components/admin/CmsHooks";
import { MediaLibrary } from "@/components/admin/MediaLibrary";

type Size = { width: number; height: number };

export function ImageUploadField({
  label,
  value,
  onChange,
  ratio,
  recommended,
  hint,
  previewWidth = "100%",
  overlay,
  folder = "unknown/uploads",
  contain = false,
  onBusy,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  /** Recommended aspect ratio as [width, height], e.g. [16, 9]. */
  ratio: [number, number];
  /** Recommended pixel size, e.g. { width: 2400, height: 1350 }. */
  recommended: Size;
  hint?: string;
  previewWidth?: string;
  /** Extra layer drawn over the preview, e.g. the site's text-legibility gradient. */
  overlay?: React.ReactNode;
  folder?: string;
  /** Show the whole image (logos) instead of cropping it. */
  contain?: boolean;
  /** Lets the editor lock itself, so nothing typed during an upload is overwritten. */
  onBusy?: (busy: boolean) => void;
}) {
  const [size, setSize] = useState<(Size & { src: string }) | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value) return;
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (!cancelled) {
        setSize({ src: value, width: img.naturalWidth, height: img.naturalHeight });
      }
    };
    img.onerror = () => {
      if (!cancelled) setSize(null);
    };
    img.src = value;
    return () => {
      cancelled = true;
    };
  }, [value]);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    onBusy?.(true);
    setStatus("Optimizing and uploading…");
    try {
      const result = await uploadToCloudinary(file, folder);
      onChange(result.url);
      setStatus(
        result.bytes < result.originalBytes
          ? `Uploaded ${formatBytes(result.bytes)} (from ${formatBytes(result.originalBytes)}). Remember to save.`
          : "Uploaded. Remember to save."
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      onBusy?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const [rw, rh] = ratio;
  const shown = value && size?.src === value ? size : null;
  const ratioOff =
    shown && Math.abs(shown.width / shown.height / (rw / rh) - 1) > 0.08;
  const lowRes = shown && shown.width < recommended.width * 0.75;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] tracking-[0.18em] uppercase text-charcoal/45">
          {label}
        </span>
        <span className="text-[11px] text-charcoal/45">
          Recommended {rw}:{rh} · {recommended.width} × {recommended.height} px
        </span>
      </div>

      <div
        className="relative overflow-hidden border border-dashed border-charcoal/20 bg-charcoal/5"
        style={{ aspectRatio: `${rw} / ${rh}`, width: previewWidth, maxWidth: "100%" }}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt=""
              className={`absolute inset-0 h-full w-full ${contain ? "object-contain" : "object-cover"}`}
            />
            {overlay}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-charcoal/40">
            No photo yet · {rw}:{rh}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label
          className={`inline-flex cursor-pointer border border-charcoal/20 px-4 py-2 text-[11px] tracking-[0.18em] uppercase transition hover:bg-charcoal hover:text-sand ${
            busy ? "pointer-events-none opacity-50" : ""
          }`}
        >
          {busy ? "Uploading…" : value ? "Replace photo" : "Upload photo"}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        <AdminGhostButton onClick={() => setBrowsing(true)}>Photo library</AdminGhostButton>
        {browsing && (
          <MediaLibrary
            onClose={() => setBrowsing(false)}
            onPick={(url) => {
              onChange(url);
              setBrowsing(false);
            }}
          />
        )}
        {value && (
          <AdminGhostButton danger onClick={() => onChange("")}>
            Remove
          </AdminGhostButton>
        )}
      </div>

      <input
        className={inputClass}
        placeholder="…or paste an image URL"
        value={value}
        onChange={(e) => onChange(e.target.value.trim())}
      />

      {shown && (ratioOff || lowRes) && (
        <p className="text-xs text-amber-700">
          This photo is {shown.width} × {shown.height} px.
          {ratioOff && ` It isn't ${rw}:${rh}, so the edges will be cropped.`}
          {lowRes && " It may look soft on large screens."}
        </p>
      )}
      {status && <p className="text-xs text-charcoal/60">{status}</p>}
      {hint && <p className="text-xs text-charcoal/45">{hint}</p>}
    </div>
  );
}
