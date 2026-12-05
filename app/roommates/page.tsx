import type { Metadata } from "next";
import { RoommatesView } from "@/components/roommates/roommates-view";

export const metadata: Metadata = { title: "Find roommates · Nestara" };

export default function RoommatesPage() {
  return <RoommatesView />;
}
