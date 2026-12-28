import { v2 as cloudinary } from "cloudinary";

export function hasCloudinary(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function configureCloudinary() {
  if (!hasCloudinary()) return false;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

export function getUploadSignature(folder = "unknown") {
  if (!configureCloudinary()) return null;
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    process.env.CLOUDINARY_API_SECRET!
  );
  return {
    timestamp,
    signature,
    folder,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
  };
}

export { cloudinary };

/** Images already uploaded by this site, newest first. */
export async function listMedia(cursor?: string) {
  configureCloudinary();
  const result = await cloudinary.api.resources({
    type: "upload",
    prefix: "unknown/",
    max_results: 60,
    next_cursor: cursor,
    direction: "desc",
  });
  return {
    items: (result.resources as { secure_url: string; width: number; height: number }[]).map(
      (r) => ({ url: r.secure_url, width: r.width, height: r.height })
    ),
    next: (result.next_cursor as string | undefined) ?? null,
  };
}
