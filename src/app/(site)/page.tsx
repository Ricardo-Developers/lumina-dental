import { HomeHero } from "@/components/home/home-hero";
import { IntroSection, ServicesSection } from "@/components/home/sections-a";
import { FirstVisitSection } from "@/components/home/first-visit";
import { PaymentsSection } from "@/components/home/payments";
import { TestimonialsSection } from "@/components/home/testimonials-carousel";
import { StatsSection, TeamSection } from "@/components/home/sections-d";
import { CtaSection, FaqSection, LocationsSection } from "@/components/home/sections-c";
import { getDentistCards, getFaqs, getHomeContent, getTestimonials } from "@/lib/content/home";
import { getCurrentYear, getSiteShell } from "@/lib/content/site";
import { JsonLd } from "@/components/page/json-ld";
import { absoluteUrl } from "@/lib/seo";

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
      <FaqSection content={home.faq} faqs={faqs} />
      <LocationsSection content={home.locations} locations={locations} settings={settings} />
      <CtaSection content={home.cta} settings={settings} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Dentist",
          name: settings.name,
          description: settings.description,
          slogan: settings.tagline,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/icon.svg"),
          image: absoluteUrl("/og"),
          telephone: settings.contact.phone,
          email: settings.contact.email,
          sameAs: settings.social.map((s) => s.url),
          department: locations.map((loc) => ({
            "@type": "Dentist",
            name: `${settings.name} ${loc.name}`,
            url: absoluteUrl(`/sedes/${loc.slug}`),
            telephone: loc.phone,
            address: { "@type": "PostalAddress", streetAddress: loc.address, addressLocality: loc.district, addressCountry: settings.locale.split("-")[1] ?? "" },
            geo: { "@type": "GeoCoordinates", latitude: loc.lat, longitude: loc.lng },
          })),
        }}
      />
    </>
  );
}
