import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { Reglages } from "@/lib/reglages";

export const rayons = pgTable("rayons", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  nom: text().notNull(),
  description: text().notNull().default(""),
  sousRayons: text("sous_rayons").array().notNull(),
  position: integer().notNull().default(0),
});

export const produits = pgTable(
  "produits",
  {
    id: serial().primaryKey(),
    slug: text().notNull().unique(),
    nom: text().notNull(),
    marque: text().notNull(),
    contenance: text().notNull().default(""),
    rayonId: integer("rayon_id").notNull().references(() => rayons.id),
    sousRayon: text("sous_rayon"),
    besoins: text().array().notNull(),
    /** Prix en centimes de dirham. */
    prix: integer().notNull(),
    ancienPrix: integer("ancien_prix"),
    disponible: boolean().notNull().default(true),
    publie: boolean().notNull().default(true),
    vedette: boolean().notNull().default(false),
    resume: text().notNull().default(""),
    description: text().notNull().default(""),
    utilisation: text().notNull().default(""),
    /** Dessin affiché tant qu'aucune photo n'est ajoutée. */
    forme: text().notNull().default("flacon"),
    teinte: text().notNull().default("vert"),
    imageId: text("image_id"),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
    modifieLe: timestamp("modifie_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("produits_rayon_idx").on(t.rayonId)],
);

export const images = pgTable("images", {
  /** Empreinte du contenu : une image ne change jamais d'adresse. */
  id: text().primaryKey(),
  type: text().notNull(),
  /** Deux tailles : la fiche produit et les listes. */
  grande: text().notNull(),
  vignette: text().notNull(),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
});

export type LigneEnregistree = {
  id: number;
  nom: string;
  marque: string;
  contenance: string;
  prix: number;
  quantite: number;
};

export const commandes = pgTable(
  "commandes",
  {
    id: serial().primaryKey(),
    reference: text().notNull().unique(),
    nom: text().notNull(),
    telephone: text().notNull(),
    mode: text().$type<"livraison" | "retrait">().notNull(),
    ville: text().notNull().default(""),
    adresse: text().notNull().default(""),
    note: text().notNull().default(""),
    lignes: jsonb().$type<LigneEnregistree[]>().notNull(),
    total: integer().notNull(),
    statut: text().$type<"nouvelle" | "confirmee" | "terminee" | "annulee">().notNull().default("nouvelle"),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("commandes_date_idx").on(t.creeLe)],
);

export const reglages = pgTable("reglages", {
  id: integer().primaryKey(),
  valeurs: jsonb().$type<Partial<Reglages>>().notNull(),
});

/** Sert à limiter les essais de mot de passe et les commandes en rafale. */
export const tentatives = pgTable(
  "tentatives",
  {
    id: serial().primaryKey(),
    cle: text().notNull(),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tentatives_idx").on(t.cle, t.creeLe)],
);
