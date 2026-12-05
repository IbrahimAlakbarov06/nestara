import { Hero } from "@/components/home/hero";
import { Statement } from "@/components/home/statement";
import { Features } from "@/components/home/features";
import { HowItWorks } from "@/components/home/how-it-works";
import { Destinations } from "@/components/home/destinations";
import { CityCloud } from "@/components/home/city-cloud";
import { FinalCta } from "@/components/home/final-cta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Statement />
      <Features />
      <HowItWorks />
      <Destinations />
      <CityCloud />
      <FinalCta />
    </>
  );
}
