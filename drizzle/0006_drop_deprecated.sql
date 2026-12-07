DROP INDEX "student_profile_onboarded_idx";--> statement-breakpoint
ALTER TABLE "student_profile" DROP COLUMN "onboarded_at";--> statement-breakpoint
ALTER TABLE "study_group" DROP COLUMN "base_members";--> statement-breakpoint
ALTER TABLE "study_group" DROP COLUMN "next_session";