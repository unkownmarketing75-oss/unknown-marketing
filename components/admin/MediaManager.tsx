"use client";

import { useState } from "react";
import { formatBytes } from "@/lib/image-compress";
import { uploadToCloudinary } from "@/lib/upload";
import { AdminPageHeader } from "@/components/admin/CmsHooks";
import { MediaGrid } from "@/components/admin/MediaLibrary";

export function MediaManager() {
  const [status, setStatus] = useState("");
  const [version, setVersion] = useState(0);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setStatus("Optimizing and uploading…");
    try {
      const result = await uploadToCloudinary(file);
      setStatus(`Uploaded ${formatBytes(result.bytes)}: ${result.url}`);
      setVersion((v) => v + 1);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Upload failed");
    }
  };

  const copy = async (url: string) => {
    await navigator.clipboard.writeText(url);
    setStatus(`Link copied: ${url}`);
  };

  return (
    <div>
      <AdminPageHeader
        eyebrow="Media"
        title="Photo library"
        description="Upload photos and documents. Click a photo to copy its link."
      />
      <label className="mb-4 inline-flex cursor-pointer border border-charcoal/20 px-6 py-4 text-[11px] uppercase tracking-[0.18em] transition hover:bg-charcoal hover:text-sand">
        Upload file
        <input
          type="file"
          className="sr-only"
          accept="image/*,video/*,.pdf,.doc,.docx"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
      {status && <p className="mb-6 break-all text-sm text-charcoal/65">{status}</p>}
      <MediaGrid key={version} onPick={copy} />
    </div>
  );
}
