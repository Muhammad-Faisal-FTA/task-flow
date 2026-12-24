CREATE TABLE IF NOT EXISTS "email_report_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "send_time" varchar(5) DEFAULT '06:00' NOT NULL,
  "timezone" varchar(80) DEFAULT 'Asia/Karachi' NOT NULL,
  "last_sent_date" varchar(10),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "email_report_settings"
  ADD CONSTRAINT "email_report_settings_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "email_report_settings_user_id_unique"
  ON "email_report_settings" ("user_id");
