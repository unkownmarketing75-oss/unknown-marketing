"use client";

import { useState } from "react";
import { motion } from "framer-motion";

const buttonClass =
  "border border-sand/25 bg-transparent px-4 py-2.5 text-[11px] tracking-[0.15em] uppercase text-sand transition hover:border-nude hover:text-nude";

export function ResetCmsButton() {
  const [status, setStatus] = useState("");

  const run = async (method: "POST" | "DELETE") => {
    const prompt =
      method === "POST"
        ? "Replace ALL CMS content with mock data?"
        : "Clear ALL CMS content? This cannot be undone.";
    if (!confirm(prompt)) return;
    setStatus(method === "POST" ? "Loading mock data…" : "Clearing…");
    const res = await fetch("/api/admin/content", {
      method,
      credentials: "include",
    });
    if (!res.ok) {
      setStatus(method === "POST" ? "Loading mock data failed." : "Clear failed.");
      return;
    }
    setStatus(
      method === "POST" ? "Mock data loaded. Refresh the site." : "Cleared. Refresh the site."
    );
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <motion.button
          type="button"
          onClick={() => run("POST")}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          className={buttonClass}
        >
          Load mock data
        </motion.button>
        <motion.button
          type="button"
          onClick={() => run("DELETE")}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          className={buttonClass}
        >
          Clear all CMS content
        </motion.button>
      </div>
      {status && <p className="mt-3 text-xs text-sand/45">{status}</p>}
    </div>
  );
}
