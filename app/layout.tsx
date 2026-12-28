import type { Metadata, Viewport } from "next";
import { draftMode } from "next/headers";
import {
  Cormorant_Garamond,
  Great_Vibes,
  Outfit,
  Space_Grotesk,
} from "next/font/google";
import { SiteShell } from "@/components/layout/SiteShell";
import { Footer } from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/content";
import "./globals.css";

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--ff-grotesk",
});

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--ff-outfit",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--ff-cormorant",
  preload: false,
});

const vibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--ff-vibes",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "UNKNOWN Marketing Solution",
    template: "%s · UNKNOWN",
  },
  description:
    "Ideas Beyond the Obvious. Strategy, creativity, technology and execution under one roof.",
  keywords: [
    "Creative",
    "Smart",
    "Feminine",
    "Strategic",
    "Modern",
    "Trusted",
    "Impactful",
    "Marketing Agency",
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "UNKNOWN",
  },
  formatDetection: {
    telephone: true,
    email: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EBE4DE" },
    { media: "(prefers-color-scheme: dark)", color: "#212121" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const site = await getSiteSettings();
  const { isEnabled: previewing } = await draftMode();

  return (
    <html
      lang="en"
      className={`${grotesk.variable} ${outfit.variable} ${cormorant.variable} ${vibes.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-sand text-charcoal">
        <SiteShell footer={<Footer site={site} />}>{children}</SiteShell>
        {previewing && (
          <form
            action="/api/admin/preview"
            method="post"
            className="fixed inset-x-0 bottom-0 z-[200] flex items-center justify-center gap-4 bg-charcoal px-4 py-3 text-sm text-sand"
          >
            Preview mode: unpublished content is visible to you.
            <button type="submit" className="cursor-pointer underline">
              Exit preview
            </button>
          </form>
        )}
      </body>
    </html>
  );
}
