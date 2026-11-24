import { HomeHero } from "@/components/home/home-hero";
import { IntroSection, ServicesSection } from "@/components/home/sections-a";
import { FirstVisitSection } from "@/components/home/first-visit";
import { PaymentsSection } from "@/components/home/payments";
import { TestimonialsSection } from "@/components/home/testimonials-carousel";
import { StatsSection, TeamSection } from "@/components/home/sections-d";
import { CtaSection, FaqSection, LocationsSection } from "@/components/home/sections-c";
import { getDentistCards, getFaqs, getHomeContent, getTestimonials } from "@/lib/content/home";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";

/** Inicio: cada sección con una composición distinta (ver DESIGN.md §1). */
export default async function HomePage() {
  const [shell, home, dentists, faqs, testimonials, year] = await Promise.all([
    getSiteShell(),
    getHomeContent(),
    getDentistCards(),
    getFaqs(),
    getTestimonials(),
    getCurrentYear(),
  ]);
  const { settings, categories, services, locations } = shell;

  return (
    <>
      <HomeHero content={home.hero} settings={settings} />
      <IntroSection content={home.intro} />
      <ServicesSection content={home.services} categories={categories} services={services} settings={settings} />
      <StatsSection
        content={home.stats}
        year={year}
        counts={{ dentists: dentists.length, services: services.length, locations: locations.length }}
      />
      <TeamSection content={home.team} dentists={dentists} />
      <FirstVisitSection content={home.firstVisit} />
      <TestimonialsSection content={home.testimonial} testimonials={testimonials} />
      <PaymentsSection content={home.payments} />
      <LocationsSection content={home.locations} locations={locations} settings={settings} />
      <FaqSection content={home.faq} faqs={faqs} settings={settings} />
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
