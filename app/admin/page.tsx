import Link from "next/link";
import { AdminPageHeader, AdminPanel } from "@/components/admin/CmsHooks";
import { SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";
import { readCmsFresh } from "@/lib/cms/store";
import { listLeads } from "@/lib/admin/leads";
import { listActivity } from "@/lib/admin/activity";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

const daysSince = (date: string | undefined) => (Date.now() - new Date(date ?? 0).getTime()) / DAY;

/** A failing source shows a message instead of taking down the whole dashboard. */
async function attempt<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    console.warn("[admin] dashboard:", error);
    return null;
  }
}

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session) return <SignedOut />;

  const [leads, db, activity] = await Promise.all([
    attempt(listLeads),
    attempt(readCmsFresh),
    attempt(() => listActivity(8)),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const open = (leads ?? []).filter((l) => l.status !== "won" && l.status !== "lost");
  const fresh = open.filter((l) => l.status === "new");
  const waiting = fresh.filter((l) => daysSince(l.created_at) > 2);
  const due = open.filter((l) => l.followUp && l.followUp <= today);

  const leadCards = [
    { label: "New leads", value: fresh.length, hint: "Not contacted yet", href: "/admin/inquiries?status=new" },
    { label: "Waiting over 2 days", value: waiting.length, hint: "Reply to these first", href: "/admin/inquiries?status=new" },
    { label: "Follow-ups due", value: due.length, hint: "Today or overdue", href: "/admin/inquiries?due=1" },
    { label: "Open leads", value: open.length, hint: "Not yet won or lost", href: "/admin/inquiries" },
  ];

  const todo: { text: string; href: string }[] = [];
  if (db) {
    const add = (count: number, text: string, href: string) => {
      if (count) todo.push({ text: `${count} ${text}`, href });
    };
    add(db.projects.filter((p) => !p.published).length, "draft project(s)", "/admin/projects");
    add(db.articles.filter((a) => !a.published).length, "draft article(s)", "/admin/articles");
    add(db.projects.filter((p) => !p.coverImage).length, "project(s) without a cover photo", "/admin/projects");
    add(db.articles.filter((a) => !a.coverImage).length, "article(s) without a cover photo", "/admin/articles");
    add(db.team.filter((t) => !t.photo).length, "team member(s) without a photo", "/admin/team");
    add(db.clients.filter((c) => !c.logo).length, "client(s) without a logo", "/admin/clients");
    add(db.services.filter((s) => !s.description).length, "service(s) without a description", "/admin/services");
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow={`Signed in as ${session.name}`}
        title="Dashboard"
        description="What needs attention today."
      />

      {leads === null ? (
        <p className="mb-8 text-sm text-red-700">Leads could not be loaded.</p>
      ) : (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {leadCards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="border border-charcoal/10 bg-white/70 p-5 transition hover:border-nude"
            >
              <p className="eyebrow mb-3 text-nude">{card.label}</p>
              <p className="font-display text-5xl leading-display">{card.value}</p>
              <p className="mt-3 text-sm text-charcoal/45">{card.hint}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminPanel>
          <h2 className="mb-4 text-[11px] uppercase tracking-[0.2em] text-charcoal/45">
            Website to-do
          </h2>
          {todo.length === 0 ? (
            <p className="text-sm text-charcoal/50">
              {db ? "Nothing outstanding." : "Content could not be loaded."}
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {todo.map((item) => (
                <li key={item.text}>
                  <Link href={item.href} className="hover:text-nude">
                    {item.text} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>

        <AdminPanel>
          <h2 className="mb-4 text-[11px] uppercase tracking-[0.2em] text-charcoal/45">
            Recent activity
          </h2>
          {!activity?.length ? (
            <p className="text-sm text-charcoal/50">
              {activity ? "No activity yet." : "History is not available yet."}
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {activity.map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.who}</strong> · {entry.action}
                  <span className="text-charcoal/45"> · {entry.at.slice(0, 16).replace("T", " ")} UTC</span>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
