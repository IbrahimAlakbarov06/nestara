"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { requireViewer } from "@/lib/queries/viewer";
import { fail, ok, run, type ActionResult } from "./result";

const localeSchema = z.enum(["en", "az"]);

/** Remember the viewer's UI language (used for emails such as the password reset). */
export async function setLocale(locale: string): Promise<ActionResult<true>> {
  return run(async () => {
    const viewer = await requireViewer();
    const r = localeSchema.safeParse(locale);
    if (!r.success) return fail("invalid");
    await db.update(user).set({ locale: r.data }).where(eq(user.id, viewer.userId));
    return ok(true);
  });
}
