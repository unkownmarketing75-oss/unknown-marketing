"use client";

import Image, { type ImageLoader, type ImageLoaderProps, type ImageProps } from "next/image";

const CLOUDINARY_UPLOAD =
  /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

/** Resize + format-negotiate on Cloudinary's CDN instead of the Next.js optimizer. */
function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const [, base, rest] = src.match(CLOUDINARY_UPLOAD)!;
  return `${base}f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${rest}`;
}

/** Loader to pass to `next/image` / `getImageProps` for a CMS image URL. */
export function cmsImageLoader(src: string): ImageLoader | undefined {
  return CLOUDINARY_UPLOAD.test(src) ? cloudinaryLoader : undefined;
}

export default function CmsImage({ alt, ...props }: ImageProps) {
  const src = typeof props.src === "string" ? props.src : null;
  if (src === "") return null;
  const loader = src ? cmsImageLoader(src) : undefined;
  return <Image alt={alt} {...props} loader={loader ?? props.loader} />;
}
