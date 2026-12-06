ALTER TABLE "post" ADD COLUMN "is_demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "student_profile" ADD COLUMN "is_demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "study_group" ADD COLUMN "is_demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "student_profile" SET "is_demo" = true WHERE "user_id" IS NULL;
--> statement-breakpoint
UPDATE "study_group" g SET "is_demo" = true FROM "student_profile" p WHERE p."id" = g."host_id" AND p."is_demo";
--> statement-breakpoint
UPDATE "post" x SET "is_demo" = true FROM "student_profile" p WHERE p."id" = x."author_id" AND p."is_demo";
