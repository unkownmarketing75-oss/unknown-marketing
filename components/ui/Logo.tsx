"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  variant?: "mark" | "wordmark" | "full" | "header";
  className?: string;
  /** Leaf/curve go black; nude star stays. Use on light backgrounds / scrolled header. */
  inverted?: boolean;
};

/**
 * Official UNKNOWN logo — leaf + nude star layers so scroll can invert
 * the mark without changing the star.
 */
export function Logo({ variant = "header", className, inverted = false }: Props) {
  const size =
    variant === "header"
      ? "h-12 w-12 sm:h-16 sm:w-16 md:h-[72px] md:w-[72px] xl:h-20 xl:w-20"
      : "h-11 w-11";

  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center", className)}
      aria-label="UNKNOWN Marketing Solution"
      data-cursor="Home"
    >
      <span className="relative inline-grid shrink-0 transition-transform duration-500 ease-out group-hover:scale-[1.05]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-header-mark.png"
          alt=""
          width={72}
          height={72}
          className={cn(
            "col-start-1 row-start-1 object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.3)] transition-[filter] duration-500 ease-out",
            size,
            inverted && "brightness-0 drop-shadow-none"
          )}
          aria-hidden
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-header-star.png"
          alt="UNKNOWN"
          width={72}
          height={72}
          className={cn("col-start-1 row-start-1 object-contain", size)}
        />
      </span>
    </Link>
  );
}
