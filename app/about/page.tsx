import type { Metadata } from "next";
import { AboutView } from "@/components/about/about-view";
import { getPeopleTeaser } from "@/lib/queries/landing";

export const metadata: Metadata = { title: "About us · Nestara" };

export default async function AboutPage() {
  const { faces } = await getPeopleTeaser();
  return <AboutView faces={faces} />;
}
