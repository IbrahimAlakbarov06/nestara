import { Hero } from "@/components/home/hero";
import { Statement } from "@/components/home/statement";
import { Features } from "@/components/home/features";
import { HowItWorks } from "@/components/home/how-it-works";
import { Destinations } from "@/components/home/destinations";
import { CityCloud } from "@/components/home/city-cloud";
import { FinalCta } from "@/components/home/final-cta";
import { getLandingData, getViewerRoommateMatch } from "@/lib/queries/landing";
import { getViewer } from "@/lib/queries/viewer";

export default async function HomePage() {
  const [data, viewer] = await Promise.all([getLandingData(), getViewer()]);
  const match = viewer?.basics ? await getViewerRoommateMatch(viewer.profileId) : null;
  return (
    <>
      <Hero data={data} match={match} />
      <Statement />
      <Features groups={data.groups} />
      <HowItWorks routes={data.routes} />
      <Destinations items={data.destinations} />
      <CityCloud />
      <FinalCta faces={data.faces} />
    </>
  );
}
