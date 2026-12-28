"use client";

import { useState } from "react";
import { motion } from "framer-motion";

const buttonClass =
  "border border-sand/25 bg-transparent px-4 py-2.5 text-[11px] tracking-[0.15em] uppercase text-sand transition hover:border-nude hover:text-nude";

export function ResetCmsButton() {
  const [status, setStatus] = useState("");

  const run = async (method: "POST" | "DELETE") => {
    const what =
      method === "POST"
        ? "Replace all website content with sample content?"
        : "Clear all website content? This cannot be undone.";
    const typed = prompt(`${what}\nType DELETE to confirm.`);
    if (typed !== "DELETE") return;
    setStatus("Working…");
    const res = await fetch("/api/admin/content", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: typed }),
    });
    setStatus(res.ok ? "Done." : (await res.json().catch(() => null))?.error || "That failed.");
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
          Load sample content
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
