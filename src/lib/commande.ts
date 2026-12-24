import { z } from "zod";

export const QUANTITE_MAX = 20;

const texte = (max: number) => z.string().trim().max(max, `${max} caractères au maximum.`);

export const schemaCommande = z
  .object({
    nom: texte(80).min(2, "Indiquez votre nom."),
    telephone: texte(25).refine((v) => /^(0[5-7]\d{8}|(00|\+)?[1-9]\d{8,14})$/.test(v.replace(/[\s.\-()]/g, "")), {
      message: "Indiquez un numéro valide, par exemple 06 12 34 56 78.",
    }),
    mode: z.enum(["livraison", "retrait"]),
    ville: texte(60).default(""),
    adresse: texte(200).default(""),
    note: texte(400).default(""),
    lignes: z
      .array(z.object({ id: z.number().int().positive(), quantite: z.number().int().min(1).max(QUANTITE_MAX) }))
      .min(1, "Votre panier est vide.")
      .max(60),
  })
  .superRefine((c, ctx) => {
    if (c.mode !== "livraison") return;
    if (!c.ville) ctx.addIssue({ code: "custom", path: ["ville"], message: "Indiquez votre ville." });
    if (!c.adresse) ctx.addIssue({ code: "custom", path: ["adresse"], message: "Indiquez votre adresse." });
  });

export type DemandeCommande = z.input<typeof schemaCommande>;

export const STATUTS = ["nouvelle", "confirmee", "terminee", "annulee"] as const;
export type Statut = (typeof STATUTS)[number];
export const LIBELLES_STATUT: Record<Statut, string> = {
  nouvelle: "À confirmer",
  confirmee: "Confirmée",
  terminee: "Remise au client",
  annulee: "Annulée",
};

export function totalCommande(lignes: { prix: number; quantite: number }[]): number {
  return lignes.reduce((somme, l) => somme + l.prix * l.quantite, 0);
}
