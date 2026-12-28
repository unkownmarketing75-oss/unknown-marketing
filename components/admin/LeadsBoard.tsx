"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AdminPageHeader,
  Field,
  inputClass,
  textareaClass,
  useUnsavedGuard,
} from "@/components/admin/CmsHooks";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/lib/types";

const LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

const today = () => new Date().toISOString().slice(0, 10);
const isDue = (l: Lead) =>
  Boolean(l.followUp) && l.followUp <= today() && l.status !== "won" && l.status !== "lost";

export function LeadsBoard({
  initial,
  staff,
  canExport,
  initialStatus,
  initialDue,
}: {
  initial: Lead[];
  staff: string[];
  canExport: boolean;
  initialStatus?: string;
  initialDue?: boolean;
}) {
  const [leads, setLeads] = useState(initial);
  const [status, setStatus] = useState(initialDue ? "due" : (initialStatus ?? "all"));
  const [query, setQuery] = useState("");

  const matches = (l: Lead, key: string) =>
    key === "all" || (key === "due" ? isDue(l) : l.status === key);
  const found = (l: Lead) => JSON.stringify(l).toLowerCase().includes(query.toLowerCase());

  return (
    <div>
      <AdminPageHeader
        eyebrow="Leads"
        title="Inquiries"
        description="Briefs from the Start a Project form. Track each one from first reply to result."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["all", ...LEAD_STATUSES, "due"].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatus(key)}
            className={`border px-3 py-2 text-xs ${
              status === key ? "border-charcoal bg-charcoal text-sand" : "border-charcoal/15 bg-white/60"
            }`}
          >
            {key === "all" ? "All" : key === "due" ? "Follow-up due" : LABEL[key as LeadStatus]} (
            {leads.filter((l) => matches(l, key)).length})
          </button>
        ))}
        {canExport && (
          <a href="/api/admin/leads/export" download className="ml-auto text-sm underline">
            Download for Excel (CSV)
          </a>
        )}
      </div>
      <input
        type="search"
        className={`${inputClass} mb-6`}
        placeholder="Search name, company, email, notes…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <datalist id="staff-names">
        {staff.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {!leads.some((l) => matches(l, status) && found(l)) && (
        <p className="text-charcoal/50">No inquiries here.</p>
      )}
      <ul className="space-y-4">
        {/* Filtered-out cards stay mounted so their unsaved notes survive. */}
        {leads.map((lead) => (
          <li key={lead.id} hidden={!(matches(lead, status) && found(lead))}>
            <LeadCard
              lead={lead}
              onSaved={(next) => setLeads((all) => all.map((l) => (l.id === next.id ? next : l)))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function LeadCard({ lead, onSaved }: { lead: Lead; onSaved: (lead: Lead) => void }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Partial<Lead>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const view = { ...lead, ...draft };
  const dirty = (Object.keys(draft) as (keyof Lead)[]).some((k) => draft[k] !== lead[k]);
  useUnsavedGuard(dirty);

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(lead.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Could not save");
      onSaved(body);
      setDraft({});
      router.refresh(); // updates the "new leads" badge
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  const website = /^https?:\/\//i.test(lead.website ?? "") ? lead.website : null;
  const details = [
    ["Needs", lead.needs.join(", ")],
    ["Industry", lead.industry],
    ["Location", lead.location],
    ["Budget", lead.budget],
    ["Timeline", lead.timeline],
  ].filter(([, value]) => value);

  return (
    <div className="border border-charcoal/10 bg-white/60 p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-medium">
          {lead.name}
          {lead.company && ` · ${lead.company}`}
          {isDue(lead) && <span className="ml-3 text-xs text-red-700">Follow-up due</span>}
        </p>
        <p className="text-sm text-charcoal/45">
          {(lead.created_at ?? "").slice(0, 16).replace("T", " ")}
        </p>
      </div>
      <p className="mt-1 text-sm">
        <a className="underline" href={`mailto:${lead.email}`}>{lead.email}</a>
        {lead.phone && (
          <>
            {" · "}
            <a className="underline" href={`tel:${lead.phone}`}>{lead.phone}</a>
          </>
        )}
        {lead.website && (
          <>
            {" · "}
            {website ? (
              <a className="underline" href={website} target="_blank" rel="noreferrer">{website}</a>
            ) : (
              lead.website
            )}
          </>
        )}
      </p>
      {details.map(([label, value]) => (
        <p key={label} className="mt-1 text-sm text-charcoal/60">
          {label}: {value}
        </p>
      ))}
      {lead.description && (
        <p className="mt-3 whitespace-pre-wrap text-charcoal/75">{lead.description}</p>
      )}

      <div className="mt-4 grid gap-3 border-t border-charcoal/10 pt-4 sm:grid-cols-3">
        <Field label="Status">
          <select
            className={inputClass}
            value={view.status}
            onChange={(e) => setDraft({ ...draft, status: e.target.value as LeadStatus })}
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{LABEL[s]}</option>
            ))}
          </select>
        </Field>
        <Field label="Owner">
          <input
            className={inputClass}
            list="staff-names"
            value={view.assignee}
            onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}
          />
        </Field>
        <Field label="Follow up on">
          <input
            type="date"
            className={inputClass}
            value={view.followUp}
            onChange={(e) => setDraft({ ...draft, followUp: e.target.value })}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Notes">
          <textarea
            className={textareaClass}
            value={view.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
          />
        </Field>
      </div>
      {dirty && (
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="mt-3 bg-charcoal px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] text-sand disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save lead"}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
