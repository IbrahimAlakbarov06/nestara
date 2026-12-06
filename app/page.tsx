import { Hero } from "@/components/home/hero";
import { Statement } from "@/components/home/statement";
import { Features } from "@/components/home/features";
import { HowItWorks } from "@/components/home/how-it-works";
import { Destinations } from "@/components/home/destinations";
import { CityCloud } from "@/components/home/city-cloud";
import { FinalCta } from "@/components/home/final-cta";
import { countGroups } from "@/lib/queries/study";
import { listDestinations } from "@/lib/queries/students";

export default async function HomePage() {
  const [destinations, groups] = await Promise.all([listDestinations(), countGroups()]);
  return (
    <>
      <Hero />
      <Statement />
      <Features groups={groups} />
      <HowItWorks />
      <Destinations items={destinations} />
      <CityCloud />
      <FinalCta />
    </>
  );
}
