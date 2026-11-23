import { HomeHero } from "@/components/home/home-hero";
import { IntroSection, ServicesSection, TechnologySection } from "@/components/home/sections-a";
import { HowItWorksSection, TeamSection, TestimonialSection } from "@/components/home/sections-b";
import { CtaSection, FaqSection, LocationsSection, PricingSection } from "@/components/home/sections-c";
import { getDentistCards, getFaqs, getHomeContent, getTestimonials } from "@/lib/content/home";
import { getSiteShell } from "@/lib/content/site";

/** Inicio: cada sección con una composición distinta (ver DESIGN.md §1). */
export default async function HomePage() {
  const [shell, home, dentists, faqs, testimonials] = await Promise.all([
    getSiteShell(),
    getHomeContent(),
    getDentistCards(),
    getFaqs(),
    getTestimonials(),
  ]);
  const { settings, categories, services, locations } = shell;

  return (
    <>
      <HomeHero content={home.hero} settings={settings} />
      <IntroSection content={home.intro} />
      <ServicesSection content={home.services} categories={categories} services={services} settings={settings} />
      <TechnologySection content={home.technology} serviceSlug={home.hero.nextSlotService} />
      <TeamSection content={home.team} dentists={dentists} />
      <HowItWorksSection content={home.howItWorks} />
      <TestimonialSection content={home.testimonial} testimonial={testimonials[0]} />
      <PricingSection content={home.pricing} categories={categories} services={services} settings={settings} />
      <LocationsSection content={home.locations} locations={locations} settings={settings} />
      <FaqSection content={home.faq} faqs={faqs} settings={settings} />
      <CtaSection content={home.cta} settings={settings} />
    </>
  );
}
