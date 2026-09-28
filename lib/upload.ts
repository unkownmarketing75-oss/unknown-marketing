import { compressImage } from "@/lib/image-compress";

export type UploadResult = {
  url: string;
  width?: number;
  height?: number;
  bytes: number;
  originalBytes: number;
};

export class CloudinaryNotConfiguredError extends Error {
  constructor() {
    super("Cloudinary is not configured. Add the CLOUDINARY_* environment variables.");
  }
}

/** Compress (images only) and upload to Cloudinary with a server-signed request. */
export async function uploadToCloudinary(
  original: File,
  folder = "unknown/uploads"
): Promise<UploadResult> {
  const [file, signRes] = await Promise.all([
    compressImage(original),
    fetch("/api/cloudinary/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder }),
    }),
  ]);
  if (signRes.status === 503) throw new CloudinaryNotConfiguredError();
  if (!signRes.ok) throw new Error("Could not authorize the upload. Try logging in again.");
  const sign = await signRes.json();

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sign.apiKey);
  form.append("timestamp", String(sign.timestamp));
  form.append("signature", sign.signature);
  form.append("folder", sign.folder);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${sign.cloudName}/auto/upload`,
    { method: "POST", body: form }
  );
  const data = await res.json();
  if (!data.secure_url) {
    throw new Error(data.error?.message || "Upload failed");
  }
  return {
    url: data.secure_url,
    width: data.width,
    height: data.height,
    bytes: file.size,
    originalBytes: original.size,
  };
}
