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

async function getSetting<T extends object>(key: string, fallback: T): Promise<T> {
  const rows = await sql()`
    select value from unknown_marketing.cms_settings where key = ${key} limit 1
  `;
  const value = rows[0]?.value;
  if (!value || typeof value !== "object") return { ...fallback };
  return { ...fallback, ...(value as object) } as T;
}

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
  const db = sql();
  const [
    services,
    projects,
    industries,
    articles,
    team,
    clients,
    testimonials,
    stats,
    jobs,
    inquiries,
    home,
    site,
    meta,
  ] = await Promise.all([
    db`select * from unknown_marketing.services order by sort_order asc`,
    db`select * from unknown_marketing.projects order by updated_at desc nulls last`,
    db`select * from unknown_marketing.industries order by title asc`,
    db`select * from unknown_marketing.articles order by date desc nulls last`,
    db`select * from unknown_marketing.team_members order by sort_order asc`,
    db`select * from unknown_marketing.clients order by name asc`,
    db`select * from unknown_marketing.testimonials`,
    db`select * from unknown_marketing.site_stats order by sort_order asc`,
    db`select * from unknown_marketing.jobs order by title asc`,
    db`select * from unknown_marketing.inquiries order by created_at desc`,
    getSetting<HomeContent>("home", defaultHome),
    getSetting<SiteSettings>("site", defaultSite),
    db`select updated_at from unknown_marketing.cms_settings order by updated_at desc limit 1`,
  ]);

  return {
    services: services.map((r) => mapService(r as Record<string, unknown>)),
    projects: projects.map((r) => mapProject(r as Record<string, unknown>)),
    industries: industries.map((r) => mapIndustry(r as Record<string, unknown>)),
    articles: articles.map((r) => mapArticle(r as Record<string, unknown>)),
    team: team.map((r) => mapTeam(r as Record<string, unknown>)),
    clients: clients.map((r) => mapClient(r as Record<string, unknown>)),
    testimonials: testimonials.map((r) =>
      mapTestimonial(r as Record<string, unknown>)
    ),
    stats: stats.map((r) => mapStat(r as Record<string, unknown>)),
    jobs: jobs.map((r) => mapJob(r as Record<string, unknown>)),
    inquiries: inquiries.map((r) => mapInquiry(r as Record<string, unknown>)),
    home: { ...defaultHome, ...home },
    site: {
      ...defaultSite,
      ...site,
      social: { ...defaultSite.social, ...(site.social || {}) },
      keywords: site.keywords || [],
    },
    updatedAt: meta[0]?.updated_at
      ? String(meta[0].updated_at)
      : new Date().toISOString(),
  };
}

export async function setCollectionPg<K extends CmsCollection>(
  key: K,
  value: CmsDatabase[K]
): Promise<CmsDatabase[K]> {
  const db = sql();

  switch (key) {
    case "home":
      await setSetting("home", value);
      return value;
    case "site":
      await setSetting("site", value);
      return value;
    case "services": {
      const items = value as ServiceItem[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.services`;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          await tx`
            insert into unknown_marketing.services (
              slug, title, category, short_description, description,
              offerings, process, faqs, published, sort_order
            ) values (
              ${item.slug}, ${item.title}, ${item.category},
              ${item.shortDescription ?? ""}, ${item.description ?? ""},
              ${item.offerings ?? []}, ${item.process ?? []},
              ${tx.json((item.faqs ?? []) as Parameters<typeof tx.json>[0])},
              true, ${i}
            )
          `;
        }
      });
      return value;
    }
    case "projects": {
      const items = value as Project[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.projects`;
        for (const item of items) {
          await tx`
            insert into unknown_marketing.projects (
              slug, title, client, industry, services, filters, cover_image,
              challenge, objective, strategy, idea, execution, results, gallery,
              featured, published, updated_at
            ) values (
              ${item.slug}, ${item.title}, ${item.client}, ${item.industry},
              ${item.services ?? []}, ${item.filters ?? []}, ${item.coverImage ?? ""},
              ${item.challenge ?? ""}, ${item.objective ?? ""}, ${item.strategy ?? ""},
              ${item.idea ?? ""}, ${item.execution ?? ""},
              ${tx.json((item.results ?? []) as Parameters<typeof tx.json>[0])},
              ${item.gallery ?? []},
              ${Boolean(item.featured)}, ${Boolean(item.published)}, now()
            )
          `;
        }
      });
      return value;
    }
    case "industries": {
      const items = value as Industry[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.industries`;
        for (const item of items) {
          await tx`
            insert into unknown_marketing.industries (slug, title, description, capabilities, visual, published)
            values (
              ${item.slug}, ${item.title}, ${item.description ?? ""},
              ${item.capabilities ?? []}, ${item.visual ?? ""}, true
            )
          `;
        }
      });
      return value;
    }
    case "articles": {
      const items = value as Article[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.articles`;
        for (const item of items) {
          await tx`
            insert into unknown_marketing.articles (
              slug, title, excerpt, category, cover_image, author, date,
              content, featured, published
            ) values (
              ${item.slug}, ${item.title}, ${item.excerpt ?? ""}, ${item.category},
              ${item.coverImage ?? ""}, ${item.author ?? ""},
              ${item.date || null}, ${item.content ?? ""},
              ${Boolean(item.featured)}, ${Boolean(item.published)}
            )
          `;
        }
      });
      return value;
    }
    case "team": {
      const items = value as TeamMember[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.team_members`;
        for (const item of items) {
          if (isUuid(item.id)) {
            await tx`
              insert into unknown_marketing.team_members (id, name, position, bio, photo, sort_order, published)
              values (
                ${item.id}, ${item.name}, ${item.position ?? ""}, ${item.bio ?? ""},
                ${item.photo ?? ""}, ${item.order ?? 0}, true
              )
            `;
          } else {
            await tx`
              insert into unknown_marketing.team_members (name, position, bio, photo, sort_order, published)
              values (
                ${item.name}, ${item.position ?? ""}, ${item.bio ?? ""},
                ${item.photo ?? ""}, ${item.order ?? 0}, true
              )
            `;
          }
        }
      });
      return value;
    }
    case "clients": {
      const items = value as Client[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.clients`;
        for (const item of items) {
          if (isUuid(item.id)) {
            await tx`
              insert into unknown_marketing.clients (id, name, industry, logo, published)
              values (${item.id}, ${item.name}, ${item.industry ?? ""}, ${item.logo ?? ""}, true)
            `;
          } else {
            await tx`
              insert into unknown_marketing.clients (name, industry, logo, published)
              values (${item.name}, ${item.industry ?? ""}, ${item.logo ?? ""}, true)
            `;
          }
        }
      });
      return value;
    }
    case "testimonials": {
      const items = value as Testimonial[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.testimonials`;
        for (const item of items) {
          if (isUuid(item.id)) {
            await tx`
              insert into unknown_marketing.testimonials (id, quote, name, position, company, published)
              values (
                ${item.id}, ${item.quote}, ${item.name ?? ""},
                ${item.position ?? ""}, ${item.company ?? ""}, true
              )
            `;
          } else {
            await tx`
              insert into unknown_marketing.testimonials (quote, name, position, company, published)
              values (
                ${item.quote}, ${item.name ?? ""}, ${item.position ?? ""},
                ${item.company ?? ""}, true
              )
            `;
          }
        }
      });
      return value;
    }
    case "stats": {
      const items = value as SiteStat[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.site_stats`;
        for (const item of items) {
          if (isUuid(item.id)) {
            await tx`
              insert into unknown_marketing.site_stats (id, label, value, verified, sort_order)
              values (
                ${item.id}, ${item.label}, ${item.value},
                ${Boolean(item.verified)}, ${item.order ?? 0}
              )
            `;
          } else {
            await tx`
              insert into unknown_marketing.site_stats (label, value, verified, sort_order)
              values (
                ${item.label}, ${item.value},
                ${Boolean(item.verified)}, ${item.order ?? 0}
              )
            `;
          }
        }
      });
      return value;
    }
    case "jobs": {
      const items = value as Job[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.jobs`;
        for (const item of items) {
          if (isUuid(item.id)) {
            await tx`
              insert into unknown_marketing.jobs (id, title, department, location, type, description, open)
              values (
                ${item.id}, ${item.title}, ${item.department ?? ""},
                ${item.location ?? ""}, ${item.type ?? ""},
                ${item.description ?? ""}, ${Boolean(item.open)}
              )
            `;
          } else {
            await tx`
              insert into unknown_marketing.jobs (title, department, location, type, description, open)
              values (
                ${item.title}, ${item.department ?? ""}, ${item.location ?? ""},
                ${item.type ?? ""}, ${item.description ?? ""}, ${Boolean(item.open)}
              )
            `;
          }
        }
      });
      return value;
    }
    case "inquiries": {
      const items = value as Inquiry[];
      await db.begin(async (tx) => {
        await tx`delete from unknown_marketing.inquiries`;
        for (const item of items) {
          if (isUuid(item.id)) {
            await tx`
              insert into unknown_marketing.inquiries (
                id, name, company, email, phone, industry, website, location,
                needs, description, budget, timeline, created_at
              ) values (
                ${item.id!}, ${item.name}, ${item.company ?? ""}, ${item.email},
                ${item.phone ?? ""}, ${item.industry ?? ""}, ${item.website ?? ""},
                ${item.location ?? ""}, ${item.needs ?? []}, ${item.description ?? ""},
                ${item.budget ?? ""}, ${item.timeline ?? ""},
                ${item.created_at ? new Date(item.created_at) : new Date()}
              )
            `;
          } else {
            await tx`
              insert into unknown_marketing.inquiries (
                name, company, email, phone, industry, website, location,
                needs, description, budget, timeline
              ) values (
                ${item.name}, ${item.company ?? ""}, ${item.email},
                ${item.phone ?? ""}, ${item.industry ?? ""}, ${item.website ?? ""},
                ${item.location ?? ""}, ${item.needs ?? []}, ${item.description ?? ""},
                ${item.budget ?? ""}, ${item.timeline ?? ""}
              )
            `;
          }
        }
      });
      return value;
    }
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
