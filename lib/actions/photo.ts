"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { studentProfile } from "@/lib/db/schema";
import { deleteAvatar, storeAvatar } from "@/lib/blob";
import { toAvatar } from "@/lib/photo";
import { requireViewer } from "@/lib/queries/viewer";
import { fail, ok, run, type ActionResult } from "./result";

const uploadSchema = z.object({ photo: z.instanceof(File) });

/** Swap the viewer's photo for `next` (null = remove) and return the previous value. */
async function swapPhoto(profileId: string, next: string | null): Promise<string | null> {
  return db.transaction(async (tx) => {
    const [cur] = await tx
      .select({ photo: studentProfile.photo })
      .from(studentProfile)
      .where(eq(studentProfile.id, profileId))
      .for("update");
    await tx.update(studentProfile).set({ photo: next, updatedAt: new Date() }).where(eq(studentProfile.id, profileId));
    return cur?.photo ?? null;
  });
}

/**
 * Upload a profile photo (FormData field "photo"). The server checks the real file type,
 * re-encodes it as a 512×512 WebP without metadata, stores it, then deletes the old one.
 */
export async function uploadPhoto(form: FormData): Promise<ActionResult<{ photo: string }>> {
  return run(async () => {
    const viewer = await requireViewer();
    const r = uploadSchema.safeParse({ photo: form.get("photo") });
    if (!r.success) return fail("invalid", { photo: "notImage" });

    const processed = await toAvatar(new Uint8Array(await r.data.photo.arrayBuffer()));
    if (!processed.ok) return fail("invalid", { photo: processed.error });

    const url = await storeAvatar(processed.webp, viewer.profileId);
    let previous: string | null;
    try {
      previous = await swapPhoto(viewer.profileId, url);
    } catch (e) {
      await deleteAvatar(url); // don't leave an orphan behind
      throw e;
    }
    if (previous !== url) await deleteAvatar(previous);
    return ok({ photo: url });
  });
}

/** Remove the profile photo (back to the gradient + initials). */
export async function removePhoto(): Promise<ActionResult<true>> {
  return run(async () => {
    const viewer = await requireViewer();
    await deleteAvatar(await swapPhoto(viewer.profileId, null));
    return ok(true);
  });
}
