ALTER TABLE "student_profile" ADD COLUMN "basics_completed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "student_profile" ADD COLUMN "profile_completed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "student_profile" ADD COLUMN "onboarding_step" text DEFAULT 'basics' NOT NULL;--> statement-breakpoint
CREATE INDEX "student_profile_basics_idx" ON "student_profile" USING btree ("basics_completed_at");--> statement-breakpoint
-- Backfill: every account gets a profile row.
INSERT INTO "student_profile" ("user_id", "name")
SELECT u."id", u."name" FROM "user" u
WHERE NOT EXISTS (SELECT 1 FROM "student_profile" p WHERE p."user_id" = u."id");
--> statement-breakpoint
-- Demo students are complete by definition.
UPDATE "student_profile"
SET "basics_completed_at" = coalesce("onboarded_at", "created_at"), "onboarding_step" = 'done'
WHERE "user_id" IS NULL;
--> statement-breakpoint
-- Real users keep their place only if every required basic is already there.
-- Gender is new, so in practice they finish the basics on their next visit.
UPDATE "student_profile"
SET "basics_completed_at" = coalesce("onboarded_at", now()), "onboarding_step" = 'interests'
WHERE "user_id" IS NOT NULL
  AND "basics_completed_at" IS NULL
  AND "gender" IS NOT NULL
  AND nullif(trim("name"), '') IS NOT NULL
  AND nullif(trim("from_city"), '') IS NOT NULL
  AND nullif(trim("from_country"), '') IS NOT NULL
  AND nullif(trim("dest_city"), '') IS NOT NULL
  AND nullif(trim("dest_country"), '') IS NOT NULL
  AND nullif(trim("university"), '') IS NOT NULL
  AND "arrival" ~ '^\d{4}-(0[1-9]|1[0-2])$';
--> statement-breakpoint
UPDATE "student_profile"
SET "profile_completed_at" = now()
WHERE "basics_completed_at" IS NOT NULL
  AND cardinality("interests") > 0
  AND nullif(trim("bio"), '') IS NOT NULL
  AND "budget" IS NOT NULL
  AND "exam" IS NOT NULL;
