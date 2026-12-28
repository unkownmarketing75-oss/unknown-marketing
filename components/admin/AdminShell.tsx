"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/ui/Logo";
import { confirmLeave } from "@/components/admin/CmsHooks";

type NavLink = { href: string; label: string; icon: string; manager?: boolean };

const groups: { title: string; links: NavLink[] }[] = [
  {
    title: "Leads",
    links: [
      { href: "/admin", label: "Dashboard", icon: "◈" },
      { href: "/admin/inquiries", label: "Inquiries", icon: "✉" },
    ],
  },
  {
    title: "Website",
    links: [
      { href: "/admin/home", label: "Homepage", icon: "◉" },
      { href: "/admin/services", label: "Services", icon: "◇" },
      { href: "/admin/projects", label: "Work", icon: "▣" },
      { href: "/admin/industries", label: "Industries", icon: "⬡" },
      { href: "/admin/articles", label: "Thinking", icon: "✎" },
      { href: "/admin/media", label: "Photo library", icon: "▤" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/admin/team", label: "Team", icon: "◎" },
      { href: "/admin/clients", label: "Clients", icon: "✦" },
      { href: "/admin/stats", label: "Numbers", icon: "#" },
      { href: "/admin/jobs", label: "Careers", icon: "▹" },
    ],
  },
  {
    title: "Settings",
    links: [
      { href: "/admin/site", label: "Site settings", icon: "⚙", manager: true },
      { href: "/admin/staff", label: "Staff accounts", icon: "☺", manager: true },
      { href: "/admin/history", label: "History", icon: "↺", manager: true },
    ],
  },
];

/** Cancels an in-app navigation if there are unsaved edits and the person stays. */
const guard = (e: { preventDefault: () => void }) => {
  if (!confirmLeave()) e.preventDefault();
};

export function AdminShell({
  children,
  user,
  configured,
  newLeads,
}: {
  children: React.ReactNode;
  user: { name: string; role: "manager" | "editor" } | null;
  configured: boolean;
  newLeads: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (res.ok) {
      setPassword("");
      router.refresh();
    } else {
      setError((await res.json().catch(() => null))?.error || "Sign-in failed");
    }
  };

  const logout = async () => {
    if (!confirmLeave()) return;
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  };

  const visible = groups
    .map((g) => ({ ...g, links: g.links.filter((l) => !l.manager || user?.role === "manager") }))
    .filter((g) => g.links.length);
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const badge = (href: string) =>
    href === "/admin/inquiries" && newLeads > 0 ? (
      <span className="ml-auto rounded-full bg-nude px-2 py-0.5 text-[10px] text-charcoal">
        {newLeads} new
      </span>
    ) : null;

  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-charcoal px-5 text-sand">
        <div className="pointer-events-none absolute inset-0">
          <div className="admin-orb absolute -left-32 top-0 h-[420px] w-[420px] rounded-full bg-nude/25 blur-3xl" />
          <div className="admin-orb-slow absolute -right-20 bottom-0 h-[380px] w-[380px] rounded-full bg-blush/20 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(235,228,222,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(235,228,222,0.15)_1px,transparent_1px)] [background-size:64px_64px]" />
        </div>

        <Link
          href="/"
          className="absolute left-5 top-5 z-20 inline-flex min-h-11 items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-sand/50 transition hover:text-nude sm:left-8 sm:top-8"
        >
          ← Back to site
        </Link>

        <motion.form
          onSubmit={login}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-md overflow-hidden border border-sand/15 bg-sand/[0.04] p-8 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-10"
        >
          <div className="mb-8 flex items-center gap-4">
            <Logo variant="header" inverted className="[&_img]:!h-14 [&_img]:!w-14" />
            <div>
              <p className="eyebrow text-nude">Staff only</p>
              <h1 className="font-display text-3xl leading-display">Sign in</h1>
            </div>
          </div>

          <p className="mb-8 text-sm leading-relaxed text-sand/55">
            {configured
              ? "Admin access for UNKNOWN CMS. No public registration."
              : "Sign-in is off until ADMIN_SECRET and ADMIN_DEMO_PASSWORD are set."}
          </p>

          <label className="mb-6 block space-y-2">
            <span className="text-[11px] tracking-[0.2em] uppercase text-sand/40">
              Email (leave empty for the owner password)
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              className="w-full border-b border-sand/25 bg-transparent py-3 text-base outline-none focus:border-nude"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-[11px] tracking-[0.2em] uppercase text-sand/40">
              Password
            </span>
            <div
              className={`relative border-b transition ${
                focused ? "border-nude" : "border-sand/25"
              }`}
            >
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="••••••••••"
                autoComplete="current-password"
                className="w-full bg-transparent py-3 text-base outline-none placeholder:text-sand/25"
              />
              <motion.span
                className="pointer-events-none absolute bottom-0 left-0 h-px bg-nude"
                animate={{ scaleX: focused ? 1 : 0 }}
                style={{ originX: 0, width: "100%" }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </label>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 text-sm text-nude"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            disabled={busy || !configured}
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            className="group relative mt-8 flex min-h-12 w-full items-center justify-center overflow-hidden bg-sand text-[11px] tracking-[0.22em] uppercase text-charcoal"
          >
            <span className="absolute inset-0 origin-left scale-x-0 bg-nude transition-transform duration-500 group-hover:scale-x-100" />
            <span className="relative z-10">Enter CMS →</span>
          </motion.button>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="admin-app relative flex min-h-screen flex-col text-charcoal md:flex-row">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-sand">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(191,153,144,0.18),transparent_42%),radial-gradient(circle_at_88%_8%,rgba(240,219,214,0.35),transparent_40%),linear-gradient(180deg,#EBE4DE_0%,#F4EEE8_100%)]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(#212121_1px,transparent_1px),linear-gradient(90deg,#212121_1px,transparent_1px)] [background-size:48px_48px]" />
      </div>

      {/* Mobile top nav */}
      <div className="sticky top-0 z-30 border-b border-charcoal/10 bg-charcoal/95 text-sand backdrop-blur-xl md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo variant="header" inverted className="[&_img]:!h-10 [&_img]:!w-10" />
            <p className="font-display text-lg">CMS</p>
          </div>
          <div className="flex gap-4 text-[10px] tracking-[0.15em] uppercase text-sand/50">
            <Link href="/" onNavigate={guard} className="hover:text-nude">
              Site
            </Link>
            <button type="button" onClick={logout} className="hover:text-nude">
              Log out
            </button>
          </div>
        </div>
        <nav className="flex gap-1.5 overflow-x-auto px-3 pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visible.flatMap((g) => g.links).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onNavigate={guard}
              className={`flex shrink-0 items-center gap-2 border px-3 py-2 text-xs whitespace-nowrap transition ${
                isActive(l.href)
                  ? "border-nude bg-nude/20 text-sand"
                  : "border-sand/15 text-sand/55"
              }`}
            >
              {l.label}
              {badge(l.href)}
            </Link>
          ))}
        </nav>
      </div>

      <aside className="sticky top-0 hidden max-h-screen w-64 shrink-0 overflow-y-auto border-r border-charcoal/10 bg-charcoal text-sand md:flex md:flex-col">
        <div className="relative shrink-0 overflow-hidden border-b border-sand/10 p-5">
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-nude/20 blur-2xl" />
          <div className="relative flex items-center gap-3">
            <Logo variant="header" inverted className="[&_img]:!h-12 [&_img]:!w-12" />
            <div>
              <p className="font-display text-xl leading-none">UNKNOWN</p>
              <p className="mt-1 text-[10px] tracking-[0.22em] uppercase text-nude">
                Content Studio
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-4 p-3">
          {visible.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[10px] uppercase tracking-[0.22em] text-sand/30">
                {group.title}
              </p>
              {group.links.map((l) => {
                const active = isActive(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onNavigate={guard}
                    className={`group relative flex items-center gap-3 px-3 py-2 text-sm tracking-wide transition ${
                      active
                        ? "bg-sand text-charcoal"
                        : "text-sand/50 hover:bg-sand/10 hover:text-sand"
                    }`}
                  >
                    {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-nude" />}
                    <span className={`text-[11px] ${active ? "text-nude" : "text-sand/30"}`}>
                      {l.icon}
                    </span>
                    {l.label}
                    {badge(l.href)}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-sand/10 p-5 space-y-3">
          <p className="text-xs text-sand/45">
            {user.name} · {user.role}
          </p>
          <button
            type="button"
            onClick={logout}
            className="block text-[11px] tracking-[0.2em] uppercase text-sand/40 transition hover:text-nude"
          >
            Log out
          </button>
          <Link
            href="/"
            onNavigate={guard}
            className="block text-[11px] tracking-[0.2em] uppercase text-sand/40 transition hover:text-nude"
          >
            View site →
          </Link>
        </div>
      </aside>

      <div className="relative min-w-0 flex-1 p-4 sm:p-6 md:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
