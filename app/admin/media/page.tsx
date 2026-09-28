"use client";

import { useState } from "react";
import { formatBytes } from "@/lib/image-compress";
import { CloudinaryNotConfiguredError, uploadToCloudinary } from "@/lib/upload";

export default function AdminMediaPage() {
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const onFile = async (original: File | null) => {
    if (!original) return;
    setStatus("Optimizing and uploading…");
    try {
      const result = await uploadToCloudinary(original);
      setPreview(result.url);
      setStatus(
        result.bytes < result.originalBytes
          ? `Uploaded ${formatBytes(result.bytes)} (optimized from ${formatBytes(result.originalBytes)}): ${result.url}`
          : `Uploaded: ${result.url}`
      );
    } catch (e) {
      if (e instanceof CloudinaryNotConfiguredError) {
        setPreview(URL.createObjectURL(original));
      }
      setStatus(e instanceof Error ? e.message : "Upload failed");
    }
  };

  return (
    <div>
      <h1 className="font-display text-4xl mb-2">Media</h1>
      <p className="text-charcoal/55 mb-8 text-sm">
        Signed Cloudinary uploads for photos and documents.
      </p>
      <label className="inline-flex cursor-pointer border border-charcoal/20 px-6 py-4 text-[11px] tracking-[0.18em] uppercase hover:bg-charcoal hover:text-sand transition">
        Choose file
        <input
          type="file"
          className="sr-only"
          accept="image/*,video/*,.pdf,.doc,.docx"
          onChange={(e) => onFile(e.target.files?.[0] || null)}
        />
      </label>
      {status && <p className="mt-6 text-sm text-charcoal/65">{status}</p>}
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Preview" className="mt-8 max-h-80 border border-charcoal/10" />
      )}
    </div>
  );
}
