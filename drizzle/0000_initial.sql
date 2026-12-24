CREATE TABLE "commandes" (
	"id" serial PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"nom" text NOT NULL,
	"telephone" text NOT NULL,
	"mode" text NOT NULL,
	"ville" text DEFAULT '' NOT NULL,
	"adresse" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"lignes" jsonb NOT NULL,
	"total" integer NOT NULL,
	"statut" text DEFAULT 'nouvelle' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "commandes_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE TABLE "images" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"grande" text NOT NULL,
	"vignette" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "produits" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"marque" text NOT NULL,
	"contenance" text DEFAULT '' NOT NULL,
	"rayon_id" integer NOT NULL,
	"sous_rayon" text,
	"besoins" text[] NOT NULL,
	"prix" integer NOT NULL,
	"ancien_prix" integer,
	"disponible" boolean DEFAULT true NOT NULL,
	"publie" boolean DEFAULT true NOT NULL,
	"vedette" boolean DEFAULT false NOT NULL,
	"resume" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"utilisation" text DEFAULT '' NOT NULL,
	"forme" text DEFAULT 'flacon' NOT NULL,
	"teinte" text DEFAULT 'vert' NOT NULL,
	"image_id" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "produits_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "rayons" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sous_rayons" text[] NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rayons_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "reglages" (
	"id" integer PRIMARY KEY NOT NULL,
	"valeurs" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tentatives" (
	"id" serial PRIMARY KEY NOT NULL,
	"cle" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "produits" ADD CONSTRAINT "produits_rayon_id_rayons_id_fk" FOREIGN KEY ("rayon_id") REFERENCES "public"."rayons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "commandes_date_idx" ON "commandes" USING btree ("cree_le");--> statement-breakpoint
CREATE INDEX "produits_rayon_idx" ON "produits" USING btree ("rayon_id");--> statement-breakpoint
CREATE INDEX "tentatives_idx" ON "tentatives" USING btree ("cle","cree_le");