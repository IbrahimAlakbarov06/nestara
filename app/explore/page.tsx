import type { Metadata } from "next";
import { ExploreView } from "@/components/students/explore-view";

export const metadata: Metadata = { title: "Explore students · Nestara" };

export default function ExplorePage() {
  return <ExploreView />;
}
