import postgres from "postgres";
import type {
  Article,
  Client,
  Industry,
  Inquiry,
  Job,
  Project,
  ServiceItem,
  SiteStat,
  TeamMember,
  Testimonial,
} from "@/lib/types";
import type { CmsCollection, CmsDatabase, HomeContent, SiteSettings } from "@/lib/cms/types";
import { defaultHome, defaultSite } from "@/lib/cms/defaults";

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

declare global {
  // eslint-disable-next-line no-var
  var __unknownPg: ReturnType<typeof postgres> | undefined;
}

function sql() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!global.__unknownPg) {
    global.__unknownPg = postgres(process.env.DATABASE_URL, {
      ssl: "require",
      max: 1,
      idle_timeout: 20,
      max_lifetime: 60 * 5,
      connect_timeout: 30,
      prepare: false,
    });
  }
  return global.__unknownPg;
}

function emptyDb(): CmsDatabase {
  return {
    services: [],
    projects: [],
    industries: [],
    articles: [],
    team: [],
    clients: [],
    testimonials: [],
    stats: [],
    jobs: [],
    inquiries: [],
    home: { ...defaultHome },
    site: {
      ...defaultSite,
      keywords: [],
      social: { ...defaultSite.social },
    },
    updatedAt: new Date().toISOString(),
  };
}

function isUuid(id: string | undefined): boolean {
  return Boolean(
    id &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id
      )
  );
}

function mapService(row: Record<string, unknown>): ServiceItem {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    category: (row.category as ServiceItem["category"]) || "marketing",
    shortDescription: String(row.short_description ?? ""),
    description: String(row.description ?? ""),
    offerings: (row.offerings as string[]) || [],
    process: (row.process as string[]) || [],
    faqs: (row.faqs as ServiceItem["faqs"]) || [],
  };
}

function mapProject(row: Record<string, unknown>): Project {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    client: String(row.client ?? ""),
    industry: String(row.industry ?? ""),
    services: (row.services as string[]) || [],
    filters: (row.filters as Project["filters"]) || [],
    coverImage: String(row.cover_image ?? ""),
    challenge: String(row.challenge ?? ""),
    objective: String(row.objective ?? ""),
    strategy: String(row.strategy ?? ""),
    idea: String(row.idea ?? ""),
    execution: String(row.execution ?? ""),
    results: (row.results as Project["results"]) || [],
    gallery: (row.gallery as string[]) || [],
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  };
}

function mapIndustry(row: Record<string, unknown>): Industry {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    capabilities: (row.capabilities as string[]) || [],
    visual: String(row.visual ?? ""),
  };
}

function mapArticle(row: Record<string, unknown>): Article {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    excerpt: String(row.excerpt ?? ""),
    category: (row.category as Article["category"]) || "news",
    coverImage: String(row.cover_image ?? ""),
    author: String(row.author ?? ""),
    date: row.date ? String(row.date).slice(0, 10) : "",
    content: String(row.content ?? ""),
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  };
}

function mapTeam(row: Record<string, unknown>): TeamMember {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    position: String(row.position ?? ""),
    bio: String(row.bio ?? ""),
    photo: String(row.photo ?? ""),
    order: Number(row.sort_order ?? 0),
  };
}

function mapClient(row: Record<string, unknown>): Client {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    industry: String(row.industry ?? ""),
    logo: String(row.logo ?? ""),
  };
}

function mapTestimonial(row: Record<string, unknown>): Testimonial {
  return {
    id: String(row.id),
    quote: String(row.quote ?? ""),
    name: String(row.name ?? ""),
    position: String(row.position ?? ""),
    company: String(row.company ?? ""),
  };
}

function mapStat(row: Record<string, unknown>): SiteStat {
  return {
    id: String(row.id),
    label: String(row.label ?? ""),
    value: String(row.value ?? ""),
    verified: Boolean(row.verified),
    order: Number(row.sort_order ?? 0),
  };
}

function mapJob(row: Record<string, unknown>): Job {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    department: String(row.department ?? ""),
    location: String(row.location ?? ""),
    type: String(row.type ?? ""),
    description: String(row.description ?? ""),
    open: Boolean(row.open),
  };
}

function mapInquiry(row: Record<string, unknown>): Inquiry {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    company: String(row.company ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    industry: String(row.industry ?? ""),
    website: row.website ? String(row.website) : undefined,
    location: row.location ? String(row.location) : undefined,
    needs: (row.needs as string[]) || [],
    description: String(row.description ?? ""),
    budget: String(row.budget ?? ""),
    timeline: String(row.timeline ?? ""),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

function mergeSetting<T extends object>(value: unknown, fallback: T): T {
  if (!value || typeof value !== "object") return { ...fallback };
  return { ...fallback, ...(value as object) } as T;
}

type Rows = Record<string, unknown>[];

async function setSetting(key: string, value: unknown): Promise<void> {
  const db = sql();
  await db`
    insert into unknown_marketing.cms_settings (key, value, updated_at)
    values (${key}, ${db.json(value as Parameters<typeof db.json>[0])}, now())
    on conflict (key) do update
      set value = excluded.value,
          updated_at = now()
  `;
}

export async function readCmsPg(): Promise<CmsDatabase> {
  const [row] = await sql()`
    select
      (select coalesce(json_agg(t order by t.sort_order), '[]') from unknown_marketing.services t) as services,
      (select coalesce(json_agg(t order by t.updated_at desc nulls last), '[]') from unknown_marketing.projects t) as projects,
      (select coalesce(json_agg(t order by t.title), '[]') from unknown_marketing.industries t) as industries,
      (select coalesce(json_agg(t order by t.date desc nulls last), '[]') from unknown_marketing.articles t) as articles,
      (select coalesce(json_agg(t order by t.sort_order), '[]') from unknown_marketing.team_members t) as team,
      (select coalesce(json_agg(t order by t.name), '[]') from unknown_marketing.clients t) as clients,
      (select coalesce(json_agg(t), '[]') from unknown_marketing.testimonials t) as testimonials,
      (select coalesce(json_agg(t order by t.sort_order), '[]') from unknown_marketing.site_stats t) as stats,
      (select coalesce(json_agg(t order by t.title), '[]') from unknown_marketing.jobs t) as jobs,
      (select coalesce(json_agg(t order by t.created_at desc), '[]') from unknown_marketing.inquiries t) as inquiries,
      (select value from unknown_marketing.cms_settings where key = 'home') as home,
      (select value from unknown_marketing.cms_settings where key = 'site') as site,
      (select max(updated_at) from unknown_marketing.cms_settings) as updated_at
  `;

  const home = mergeSetting<HomeContent>(row.home, defaultHome);
  const site = mergeSetting<SiteSettings>(row.site, defaultSite);
  const updatedAt = row.updated_at
    ? new Date(row.updated_at as string | Date).toISOString()
    : new Date().toISOString();

  return {
    services: (row.services as Rows).map(mapService),
    projects: (row.projects as Rows).map(mapProject),
    industries: (row.industries as Rows).map(mapIndustry),
    articles: (row.articles as Rows).map(mapArticle),
    team: (row.team as Rows).map(mapTeam),
    clients: (row.clients as Rows).map(mapClient),
    testimonials: (row.testimonials as Rows).map(mapTestimonial),
    stats: (row.stats as Rows).map(mapStat),
    jobs: (row.jobs as Rows).map(mapJob),
    inquiries: (row.inquiries as Rows).map(mapInquiry),
    home,
    site: {
      ...site,
      social: { ...defaultSite.social, ...(site.social || {}) },
      keywords: site.keywords || [],
    },
    updatedAt,
  };
}

async function replaceTable(table: string, rows: Rows): Promise<void> {
  await sql().begin(async (tx) => {
    await tx`delete from ${tx(table)}`;
    if (rows.length) {
      await tx`insert into ${tx(table)} ${tx(rows as never)}`;
    }
  });
}

function jsonb(value: unknown) {
  const db = sql();
  return db.json(value as Parameters<typeof db.json>[0]);
}

function rowId(id: string | undefined): string {
  return isUuid(id) ? id! : crypto.randomUUID();
}

export async function setCollectionPg<K extends CmsCollection>(
  key: K,
  value: CmsDatabase[K]
): Promise<CmsDatabase[K]> {
  switch (key) {
    case "home":
      await setSetting("home", value);
      return value;
    case "site":
      await setSetting("site", value);
      return value;
    case "services":
      await replaceTable(
        "unknown_marketing.services",
        (value as ServiceItem[]).map((item, i) => ({
          slug: item.slug,
          title: item.title,
          category: item.category,
          short_description: item.shortDescription ?? "",
          description: item.description ?? "",
          offerings: item.offerings ?? [],
          process: item.process ?? [],
          faqs: jsonb(item.faqs ?? []),
          published: true,
          sort_order: i,
        }))
      );
      return value;
    case "projects": {
      const now = Date.now();
      await replaceTable(
        "unknown_marketing.projects",
        (value as Project[]).map((item, i) => ({
          slug: item.slug,
          title: item.title,
          client: item.client,
          industry: item.industry,
          services: item.services ?? [],
          filters: item.filters ?? [],
          cover_image: item.coverImage ?? "",
          challenge: item.challenge ?? "",
          objective: item.objective ?? "",
          strategy: item.strategy ?? "",
          idea: item.idea ?? "",
          execution: item.execution ?? "",
          results: jsonb(item.results ?? []),
          gallery: item.gallery ?? [],
          featured: Boolean(item.featured),
          published: Boolean(item.published),
          updated_at: new Date(now - i),
        }))
      );
      return value;
    }
    case "industries":
      await replaceTable(
        "unknown_marketing.industries",
        (value as Industry[]).map((item) => ({
          slug: item.slug,
          title: item.title,
          description: item.description ?? "",
          capabilities: item.capabilities ?? [],
          visual: item.visual ?? "",
          published: true,
        }))
      );
      return value;
    case "articles":
      await replaceTable(
        "unknown_marketing.articles",
        (value as Article[]).map((item) => ({
          slug: item.slug,
          title: item.title,
          excerpt: item.excerpt ?? "",
          category: item.category,
          cover_image: item.coverImage ?? "",
          author: item.author ?? "",
          date: item.date || null,
          content: item.content ?? "",
          featured: Boolean(item.featured),
          published: Boolean(item.published),
        }))
      );
      return value;
    case "team":
      await replaceTable(
        "unknown_marketing.team_members",
        (value as TeamMember[]).map((item) => ({
          id: rowId(item.id),
          name: item.name,
          position: item.position ?? "",
          bio: item.bio ?? "",
          photo: item.photo ?? "",
          sort_order: item.order ?? 0,
          published: true,
        }))
      );
      return value;
    case "clients":
      await replaceTable(
        "unknown_marketing.clients",
        (value as Client[]).map((item) => ({
          id: rowId(item.id),
          name: item.name,
          industry: item.industry ?? "",
          logo: item.logo ?? "",
          published: true,
        }))
      );
      return value;
    case "testimonials":
      await replaceTable(
        "unknown_marketing.testimonials",
        (value as Testimonial[]).map((item) => ({
          id: rowId(item.id),
          quote: item.quote,
          name: item.name ?? "",
          position: item.position ?? "",
          company: item.company ?? "",
          published: true,
        }))
      );
      return value;
    case "stats":
      await replaceTable(
        "unknown_marketing.site_stats",
        (value as SiteStat[]).map((item) => ({
          id: rowId(item.id),
          label: item.label,
          value: item.value,
          verified: Boolean(item.verified),
          sort_order: item.order ?? 0,
        }))
      );
      return value;
    case "jobs":
      await replaceTable(
        "unknown_marketing.jobs",
        (value as Job[]).map((item) => ({
          id: rowId(item.id),
          title: item.title,
          department: item.department ?? "",
          location: item.location ?? "",
          type: item.type ?? "",
          description: item.description ?? "",
          open: Boolean(item.open),
        }))
      );
      return value;
    case "inquiries":
      await replaceTable(
        "unknown_marketing.inquiries",
        (value as Inquiry[]).map((item) => ({
          id: rowId(item.id),
          name: item.name,
          company: item.company ?? "",
          email: item.email,
          phone: item.phone ?? "",
          industry: item.industry ?? "",
          website: item.website ?? "",
          location: item.location ?? "",
          needs: item.needs ?? [],
          description: item.description ?? "",
          budget: item.budget ?? "",
          timeline: item.timeline ?? "",
          created_at: item.created_at ? new Date(item.created_at) : new Date(),
        }))
      );
      return value;
    default:
      throw new Error(`Unknown collection: ${key}`);
  }
}

export async function writeCmsPg(dbData: CmsDatabase): Promise<CmsDatabase> {
  const keys: CmsCollection[] = [
    "home",
    "site",
    "services",
    "projects",
    "industries",
    "articles",
    "team",
    "clients",
    "testimonials",
    "stats",
    "jobs",
    "inquiries",
  ];
  for (const key of keys) {
    await setCollectionPg(key, dbData[key]);
  }
  return readCmsPg();
}

export async function resetCmsPg(): Promise<CmsDatabase> {
  const empty = emptyDb();
  await writeCmsPg(empty);
  return empty;
}

export async function insertInquiryPg(
  inquiry: Inquiry
): Promise<{ ok: boolean; id?: string }> {
  const rows = await sql()`
    insert into unknown_marketing.inquiries (
      name, company, email, phone, industry, website, location,
      needs, description, budget, timeline
    ) values (
      ${inquiry.name}, ${inquiry.company ?? ""}, ${inquiry.email},
      ${inquiry.phone ?? ""}, ${inquiry.industry ?? ""}, ${inquiry.website ?? ""},
      ${inquiry.location ?? ""}, ${inquiry.needs ?? []}, ${inquiry.description ?? ""},
      ${inquiry.budget ?? ""}, ${inquiry.timeline ?? ""}
    )
    returning id
  `;
  return { ok: true, id: String(rows[0].id) };
}
