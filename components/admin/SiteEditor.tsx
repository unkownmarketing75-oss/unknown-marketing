"use client";

import type { SiteSettings } from "@/lib/cms/types";
import {
  AdminLoading,
  AdminPageHeader,
  AdminPanel,
  Field,
  LoadError,
  SaveBar,
  inputClass,
  useCmsCollection,
} from "@/components/admin/CmsHooks";
import { ListField } from "@/components/admin/ListFields";
import { ResetCmsButton } from "@/components/admin/ResetCmsButton";

export function SiteEditor() {
  const { data, setData, loading, saving, error, savedAt, save, dirty, discard, reload } =
    useCmsCollection<SiteSettings>("site");

  if (loading) return <AdminLoading label="Loading settings…" />;
  if (!data) return <LoadError message={error} retry={reload} />;

  return (
    <fieldset disabled={saving} className="min-w-0">
      <SaveBar
        saving={saving}
        savedAt={savedAt}
        error={error}
        onSave={save}
        dirty={dirty}
        onDiscard={discard}
      />
      <AdminPageHeader
        eyebrow="Settings"
        title="Site settings"
        description="Brand details used in the footer, marquee, and contact areas."
      />

      <AdminPanel className="max-w-2xl space-y-5">
        {(
          [
            ["name", "Agency name"],
            ["tagline", "Tagline"],
            ["email", "Email"],
            ["phone", "Phone"],
            ["location", "Location"],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              className={inputClass}
              value={data[key]}
              onChange={(e) => setData({ ...data, [key]: e.target.value })}
            />
          </Field>
        ))}

        <ListField
          label="Keywords (used in the marquee)"
          value={data.keywords}
          onChange={(keywords) => setData({ ...data, keywords })}
        />

        <h2 className="mt-2 text-[11px] uppercase tracking-[0.2em] text-charcoal/40">
          Social links
        </h2>
        {(["instagram", "linkedin", "facebook", "tiktok"] as const).map((key) => (
          <Field key={key} label={key}>
            <input
              className={inputClass}
              value={data.social[key]}
              onChange={(e) =>
                setData({ ...data, social: { ...data.social, [key]: e.target.value } })
              }
            />
          </Field>
        ))}
      </AdminPanel>

      <div className="mt-12 max-w-2xl border border-charcoal/10 bg-charcoal p-6 text-sand">
        <p className="eyebrow mb-3 text-nude">Danger zone</p>
        <p className="mb-5 text-sm text-sand/55">
          Replaces or erases all website content. Leads, staff and history are kept.
        </p>
        <ResetCmsButton />
      </div>
    </fieldset>
  );
}
