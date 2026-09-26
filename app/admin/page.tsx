import {
  getAllArticles,
  getClients,
  getCmsMeta,
  getInquiries,
  getAllProjects,
  getServices,
  getTeam,
} from "@/lib/content";
import { hasCloudinary } from "@/lib/cloudinary";
import { hasSupabase, hasSupabaseServiceRole } from "@/lib/supabase/client";
import { cmsBackend } from "@/lib/cms/store";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [projects, articles, team, clients, services, inquiries, meta] =
    await Promise.all([
      getAllProjects(),
      getAllArticles(),
      getTeam(),
      getClients(),
      getServices(),
      getInquiries(),
      getCmsMeta(),
    ]);

  const cards = [
    {
      label: "Homepage",
      value: "Edit",
      href: "/admin/home",
      hint: "Hero, sections, headlines",
    },
    {
      label: "Services",
      value: services.length,
      href: "/admin/services",
      hint: "What we do + detail pages",
    },
    {
      label: "Work",
      value: projects.length,
      href: "/admin/projects",
      hint: "Case studies & featured",
    },
    {
      label: "Thinking",
      value: articles.length,
      href: "/admin/articles",
      hint: "Articles & ideas",
    },
    {
      label: "Team",
      value: team.length,
      href: "/admin/team",
      hint: "People on About",
    },
    {
      label: "Clients",
      value: clients.length,
      href: "/admin/clients",
      hint: "Logos & testimonials",
    },
    {
      label: "Inquiries",
      value: inquiries.length,
      href: "/admin/inquiries",
      hint: "Project briefs inbox",
    },
  ];

  return (
    <AdminDashboardClient
      cards={cards}
      metaUpdatedAt={meta.updatedAt}
      status={{
        cms:
          cmsBackend() === "database"
            ? "Postgres (DATABASE_URL)"
            : cmsBackend() === "supabase"
              ? "Supabase"
              : "Local JSON",
        supabase: hasSupabaseServiceRole()
          ? "Connected"
          : hasSupabase()
            ? "Missing service role"
            : process.env.DATABASE_URL
              ? "Using DATABASE_URL"
              : "Not configured",
        cloudinary: hasCloudinary() ? "Connected" : "Not configured",
      }}
    />
  );
}
