import { HomeHero } from "@/components/home/home-hero";
import { getHomeContent } from "@/lib/content/home";
import { getSiteShell } from "@/lib/content/site";

export default async function HomePage() {
  const [{ settings }, home] = await Promise.all([getSiteShell(), getHomeContent()]);

  return <HomeHero content={home.hero} settings={settings} />;
}
