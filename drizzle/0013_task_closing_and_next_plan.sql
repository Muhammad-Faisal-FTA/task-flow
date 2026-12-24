ALTER TABLE "tasks"
  ADD COLUMN IF NOT EXISTS "closing_summary" text,
  ADD COLUMN IF NOT EXISTS "next_plan" text;
