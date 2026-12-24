CREATE TABLE "quick_phrases" (
	"user_id" text NOT NULL,
	"id" text NOT NULL,
	"data" jsonb,
	"updated_at" bigint NOT NULL,
	"synced_at" bigint NOT NULL,
	CONSTRAINT "quick_phrases_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"user_id" text NOT NULL,
	"id" text NOT NULL,
	"data" jsonb,
	"updated_at" bigint NOT NULL,
	"synced_at" bigint NOT NULL,
	CONSTRAINT "sessions_user_id_id_pk" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
ALTER TABLE "quick_phrases" ADD CONSTRAINT "quick_phrases_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quick_phrases_user_id_synced_at_index" ON "quick_phrases" USING btree ("user_id","synced_at");--> statement-breakpoint
CREATE INDEX "sessions_user_id_synced_at_index" ON "sessions" USING btree ("user_id","synced_at");