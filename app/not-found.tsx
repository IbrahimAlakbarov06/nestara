import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <p className="eyebrow">✦ 404 · Lost in transit</p>
      <h1 className="display mt-5 text-6xl">This gate doesn&apos;t exist.</h1>
      <Button asChild className="mt-8">
        <Link href="/">Back home</Link>
      </Button>
    </div>
  );
}
