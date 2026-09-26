import type {
  Article,
  Client,
  Industry,
  Job,
  Project,
  ServiceItem,
  SiteStat,
  TeamMember,
  Testimonial,
} from "@/lib/types";

/** Seed arrays intentionally empty — fill via Admin CMS / database. */
export const services: ServiceItem[] = [];
export const projects: Project[] = [];
export const industries: Industry[] = [];
export const articles: Article[] = [];
export const team: TeamMember[] = [];
export const clients: Client[] = [];
export const testimonials: Testimonial[] = [];
export const siteStats: SiteStat[] = [];
export const jobs: Job[] = [];

export const siteConfig = {
  name: "UNKNOWN Marketing Solution",
  tagline: "",
  email: "",
  phone: "",
  location: "",
  keywords: [] as string[],
  colors: {
    charcoal: "#212121",
    sand: "#EBE4DE",
    blush: "#F0DBD6",
    nude: "#BF9990",
    mist: "#B2B2B2",
  },
  social: {
    instagram: "",
    linkedin: "",
    facebook: "",
    tiktok: "",
  },
};
