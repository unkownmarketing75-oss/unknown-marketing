import {
  getClients,
  getFeaturedProjects,
  getHomeContent,
  getIndustries,
  getServices,
  getSiteSettings,
  getStats,
} from "@/lib/content";
import { HomeHero } from "@/components/sections/home/HomeHero";
import { BrandStatement } from "@/components/sections/home/BrandStatement";
import { HomeServices } from "@/components/sections/home/HomeServices";
import { SelectedWork } from "@/components/sections/home/SelectedWork";
import { WhyUnknown } from "@/components/sections/home/WhyUnknown";
import { HomeIndustries } from "@/components/sections/home/HomeIndustries";
import { HomeNumbers } from "@/components/sections/home/HomeNumbers";
import { AboutPreview } from "@/components/sections/home/AboutPreview";
import { HomeClients } from "@/components/sections/home/HomeClients";
import { FinalCTA } from "@/components/sections/home/FinalCTA";
import { Marquee } from "@/components/motion/Marquee";

export default async function HomePage() {
  const [home, site, services, projects, industries, stats, clients] =
    await Promise.all([
      getHomeContent(),
      getSiteSettings(),
      getServices(),
      getFeaturedProjects(),
      getIndustries(),
      getStats(),
      getClients(),
    ]);

  const hasBrand =
    Boolean(home.brandHeadline?.trim()) || Boolean(home.brandCopy?.trim());

  return (
    <>
      <HomeHero
        eyebrow={home.heroEyebrow}
        line1={home.heroLine1}
        line2={home.heroLine2}
        sub={home.heroSub}
        image={home.heroImage}
        imageMobile={home.heroImageMobile}
      />
      {site.keywords.length > 0 && (
        <Marquee items={site.keywords} speed={28} className="bg-sand" />
      )}
      {hasBrand && (
        <BrandStatement
          headline={home.brandHeadline}
          copy={home.brandCopy}
          keywords={site.keywords}
        />
      )}
      {home.showServices && services.length > 0 && (
        <HomeServices
          services={services}
          eyebrow={home.servicesSub}
          heading={home.servicesHeading}
        />
      )}
      {home.showWork && projects.length > 0 && (
        <SelectedWork
          projects={projects}
          eyebrow={home.workEyebrow}
          headline={home.workHeadline}
        />
      )}
      {home.showWhy && <WhyUnknown headline={home.whyHeadline} />}
      {home.showIndustries && industries.length > 0 && (
        <HomeIndustries
          industries={industries}
          headline={home.industriesHeadline}
        />
      )}
      {home.showNumbers && stats.length > 0 && <HomeNumbers stats={stats} />}
      {home.showAbout &&
        (home.aboutHeadline?.trim() || home.aboutCopy?.trim()) && (
          <AboutPreview
            eyebrow={home.aboutEyebrow}
            headline={home.aboutHeadline}
            copy={home.aboutCopy}
          />
        )}
      {home.showClients && clients.length > 0 && (
        <HomeClients clients={clients} headline={home.clientsHeadline} />
      )}
      {home.showCta && (home.ctaHeadline?.trim() || home.ctaTagline?.trim()) && (
        <FinalCTA
          headline={home.ctaHeadline}
          tagline={home.ctaTagline}
          email={site.email}
        />
      )}
    </>
  );
}
