CREATE TABLE "study_session" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"group_id" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"topic" text NOT NULL,
	"location" text,
	"link" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_session_duration" CHECK ("study_session"."duration_minutes" between 15 and 480)
);
--> statement-breakpoint
ALTER TABLE "study_group" ALTER COLUMN "next_session" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "conversation" ADD COLUMN "type" text DEFAULT 'direct' NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation" ADD COLUMN "group_id" text;--> statement-breakpoint
ALTER TABLE "group_membership" ADD COLUMN "role" text DEFAULT 'member' NOT NULL;--> statement-breakpoint
ALTER TABLE "group_membership" ADD COLUMN "status" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "study_group" ADD COLUMN "exam_name" text;--> statement-breakpoint
ALTER TABLE "study_group" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "study_group" ADD COLUMN "meeting_link" text;--> statement-breakpoint
ALTER TABLE "study_group" ADD COLUMN "visibility" text DEFAULT 'public' NOT NULL;--> statement-breakpoint
ALTER TABLE "study_group" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "study_session" ADD CONSTRAINT "study_session_group_id_study_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."study_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_session_group_starts_idx" ON "study_session" USING btree ("group_id","starts_at");--> statement-breakpoint
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_group_id_study_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."study_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conversation_group_uq" ON "conversation" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "group_membership_group_status_idx" ON "group_membership" USING btree ("group_id","status");--> statement-breakpoint
ALTER TABLE "study_group" ADD CONSTRAINT "study_group_capacity" CHECK ("study_group"."capacity" between 2 and 50);--> statement-breakpoint
-- Every group's host is its owner (and an active member).
INSERT INTO "group_membership" ("group_id", "profile_id", "role", "status")
SELECT g."id", g."host_id", 'owner', 'active' FROM "study_group" g
ON CONFLICT ("group_id", "profile_id") DO UPDATE SET "role" = 'owner', "status" = 'active';
--> statement-breakpoint
-- Demo groups: turn the fake headcount into real memberships of demo students (never above capacity).
INSERT INTO "group_membership" ("group_id", "profile_id", "role", "status")
SELECT g."id", p."id", 'member', 'active'
FROM "study_group" g
JOIN "student_profile" host ON host."id" = g."host_id" AND host."user_id" IS NULL
CROSS JOIN LATERAL (
  SELECT sp."id" FROM "student_profile" sp
  WHERE sp."user_id" IS NULL AND sp."id" <> g."host_id"
    AND NOT EXISTS (SELECT 1 FROM "group_membership" m WHERE m."group_id" = g."id" AND m."profile_id" = sp."id")
  ORDER BY md5(g."id" || sp."id")
  LIMIT greatest(least(g."base_members", g."capacity") - (SELECT count(*) FROM "group_membership" m WHERE m."group_id" = g."id"), 0)
) p
ON CONFLICT DO NOTHING;
--> statement-breakpoint
UPDATE "study_group" SET "base_members" = 0;
--> statement-breakpoint
UPDATE "study_group" SET "country" = CASE "city" WHEN 'Baku' THEN 'Azerbaijan' WHEN 'Istanbul' THEN 'Türkiye' ELSE "country" END
WHERE "city" IS NOT NULL AND "country" IS NULL;
--> statement-breakpoint
-- One chat per group. No participant rows: access is checked through active membership.
INSERT INTO "conversation" ("type", "group_id")
SELECT 'group', g."id" FROM "study_group" g
WHERE NOT EXISTS (SELECT 1 FROM "conversation" c WHERE c."group_id" = g."id");
--> statement-breakpoint
INSERT INTO "message" ("conversation_id", "sender_id", "body")
SELECT c."id", g."host_id", 'Welcome to the group! Introduce yourself and tell us your exam date. 👋'
FROM "study_group" g
JOIN "conversation" c ON c."group_id" = g."id"
JOIN "student_profile" host ON host."id" = g."host_id" AND host."user_id" IS NULL
WHERE NOT EXISTS (SELECT 1 FROM "message" m WHERE m."conversation_id" = c."id");
