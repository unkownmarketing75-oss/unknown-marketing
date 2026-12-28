"use client";

import { useState } from "react";
import { CollectionEditor, type EditorConfig } from "@/components/admin/CollectionEditor";

const uuid = () => crypto.randomUUID();
const wide = { ratio: [16, 9] as [number, number], size: { width: 2400, height: 1350 } };

const services: EditorConfig = {
  collection: "services",
  eyebrow: "Services",
  title: "What we do",
  description: "Powers the homepage strip and the Services page.",
  noun: "service",
  nameKey: "title",
  reorder: true,
  fields: [
    { key: "title", label: "Title" },
    { key: "slug", label: "Web address", type: "slug" },
    {
      key: "category", label: "Category", type: "select",
      options: ["marketing", "branding", "media-production", "web-solutions", "technology", "events"],
    },
    { key: "shortDescription", label: "Short description (cards)", type: "textarea" },
    { key: "description", label: "Full description (service page)", type: "long" },
    { key: "offerings", label: "Offerings", type: "list" },
    { key: "process", label: "Process steps", type: "list" },
    { key: "faqs", label: "FAQs", type: "faqs" },
  ],
  blank: () => ({
    slug: `service-${Date.now()}`, title: "New Service", category: "marketing",
    shortDescription: "", description: "", offerings: [], process: [], faqs: [],
  }),
};

const projects: EditorConfig = {
  collection: "projects",
  eyebrow: "Work",
  title: "Case studies",
  description: "New projects start as drafts. Featured ones appear on the homepage.",
  noun: "project",
  nameKey: "title",
  reorder: true,
  preview: true,
  fields: [
    { key: "published", label: "Published (visible on the website)", type: "checkbox" },
    { key: "featured", label: "Featured on homepage", type: "checkbox" },
    { key: "title", label: "Title" },
    { key: "slug", label: "Web address", type: "slug" },
    { key: "client", label: "Client" },
    { key: "industry", label: "Industry" },
    { key: "coverImage", label: "Cover photo", type: "image", ...wide },
    { key: "services", label: "Services", type: "list" },
    {
      key: "filters", label: "Filters", type: "checks",
      options: ["branding", "digital", "social", "web", "production", "events"],
    },
    { key: "challenge", label: "Challenge", type: "textarea" },
    { key: "objective", label: "Objective", type: "textarea" },
    { key: "strategy", label: "Strategy", type: "textarea" },
    { key: "idea", label: "Idea", type: "textarea" },
    { key: "execution", label: "Execution", type: "textarea" },
    { key: "results", label: "Results", type: "pairs" },
    { key: "gallery", label: "Gallery", type: "images", ratio: [16, 10], size: { width: 1600, height: 1000 } },
  ],
  blank: () => ({
    slug: `project-${Date.now()}`, title: "New Project", client: "", industry: "",
    services: [], filters: ["branding"], coverImage: "", challenge: "", objective: "",
    strategy: "", idea: "", execution: "", results: [], gallery: [],
    featured: false, published: false,
  }),
};

const industries: EditorConfig = {
  collection: "industries",
  eyebrow: "Industries",
  title: "Industries",
  description: "Powers the homepage section and the Industries page.",
  noun: "industry",
  nameKey: "title",
  fields: [
    { key: "title", label: "Title" },
    { key: "slug", label: "Web address", type: "slug" },
    { key: "visual", label: "Photo", type: "image", ratio: [4, 3], size: { width: 1600, height: 1200 } },
    { key: "description", label: "Description", type: "textarea" },
    { key: "capabilities", label: "Capabilities", type: "list" },
  ],
  blank: () => ({
    slug: `industry-${Date.now()}`, title: "New Industry", description: "", capabilities: [], visual: "",
  }),
};

const articles: EditorConfig = {
  collection: "articles",
  eyebrow: "Thinking",
  title: "Articles",
  description: "New articles start as drafts.",
  noun: "article",
  nameKey: "title",
  preview: true,
  fields: [
    { key: "published", label: "Published (visible on the website)", type: "checkbox" },
    { key: "featured", label: "Featured", type: "checkbox" },
    { key: "title", label: "Title" },
    { key: "slug", label: "Web address", type: "slug" },
    { key: "author", label: "Author" },
    { key: "date", label: "Date", type: "date" },
    {
      key: "category", label: "Category", type: "select",
      options: ["marketing", "branding", "digital", "technology", "creative", "news"],
    },
    { key: "coverImage", label: "Cover photo", type: "image", ratio: [21, 9], size: { width: 2100, height: 900 } },
    { key: "excerpt", label: "Excerpt", type: "textarea" },
    { key: "content", label: "Content (leave a blank line between paragraphs)", type: "long" },
  ],
  blank: () => ({
    slug: `article-${Date.now()}`, title: "New Article", excerpt: "", category: "marketing",
    coverImage: "", author: "UNKNOWN", date: new Date().toISOString().slice(0, 10),
    content: "", featured: false, published: false,
  }),
};

const team: EditorConfig = {
  collection: "team",
  eyebrow: "Company",
  title: "Team",
  description: "People on the About page.",
  noun: "member",
  nameKey: "name",
  reorder: true,
  fields: [
    { key: "name", label: "Name" },
    { key: "position", label: "Position" },
    { key: "photo", label: "Photo", type: "image", ratio: [4, 5], size: { width: 1200, height: 1500 } },
    { key: "bio", label: "Bio", type: "textarea" },
  ],
  blank: () => ({ id: uuid(), name: "New Member", position: "", bio: "", photo: "", order: 999 }),
};

const clients: EditorConfig = {
  collection: "clients",
  eyebrow: "Company",
  title: "Clients",
  description: "“Brands That Believe In Ideas” on the homepage.",
  noun: "client",
  nameKey: "name",
  fields: [
    { key: "name", label: "Name" },
    { key: "industry", label: "Industry" },
    { key: "logo", label: "Logo", type: "image", ratio: [3, 2], size: { width: 600, height: 400 }, contain: true },
  ],
  blank: () => ({ id: uuid(), name: "New Client", industry: "", logo: "" }),
};

const testimonials: EditorConfig = {
  collection: "testimonials",
  eyebrow: "Company",
  title: "Testimonials",
  description: "Quotes from clients.",
  noun: "testimonial",
  nameKey: "name",
  fields: [
    { key: "quote", label: "Quote", type: "textarea" },
    { key: "name", label: "Name" },
    { key: "position", label: "Position" },
    { key: "company", label: "Company" },
  ],
  blank: () => ({ id: uuid(), quote: "", name: "", position: "", company: "" }),
};

const stats: EditorConfig = {
  collection: "stats",
  eyebrow: "Company",
  title: "Numbers",
  description: "The numbers section on the homepage.",
  noun: "number",
  nameKey: "label",
  reorder: true,
  fields: [
    { key: "verified", label: "Show on website", type: "checkbox" },
    { key: "value", label: "Value" },
    { key: "label", label: "Label" },
  ],
  blank: () => ({ id: uuid(), label: "New stat", value: "0", verified: false, order: 999 }),
};

const jobs: EditorConfig = {
  collection: "jobs",
  eyebrow: "Company",
  title: "Careers",
  description: "Roles on the Careers page.",
  noun: "job",
  nameKey: "title",
  fields: [
    { key: "open", label: "Open position", type: "checkbox" },
    { key: "title", label: "Title" },
    { key: "department", label: "Department" },
    { key: "location", label: "Location" },
    { key: "type", label: "Type" },
    { key: "description", label: "Description", type: "long" },
  ],
  blank: () => ({
    id: uuid(), title: "New Role", department: "", location: "", type: "Full-time",
    description: "", open: false,
  }),
};

export const ServicesEditor = () => <CollectionEditor config={services} />;
export const ProjectsEditor = () => <CollectionEditor config={projects} />;
export const IndustriesEditor = () => <CollectionEditor config={industries} />;
export const ArticlesEditor = () => <CollectionEditor config={articles} />;
export const TeamEditor = () => <CollectionEditor config={team} />;
export const StatsEditor = () => <CollectionEditor config={stats} />;
export const JobsEditor = () => <CollectionEditor config={jobs} />;

export function ClientsEditor() {
  const [tab, setTab] = useState<"clients" | "testimonials">("clients");
  const tabs = (["clients", "testimonials"] as const).map((name) => (
    <button
      key={name}
      type="button"
      onClick={() => setTab(name)}
      className={`px-3 py-2 text-[11px] uppercase tracking-[0.15em] ${
        tab === name ? "bg-charcoal text-sand" : "border border-charcoal/20"
      }`}
    >
      {name}
    </button>
  ));
  // Both stay mounted so switching tabs never drops unsaved edits.
  return (
    <>
      <div hidden={tab !== "clients"}>
        <CollectionEditor config={clients} toolbar={tabs} />
      </div>
      <div hidden={tab !== "testimonials"}>
        <CollectionEditor config={testimonials} toolbar={tabs} />
      </div>
    </>
  );
}
