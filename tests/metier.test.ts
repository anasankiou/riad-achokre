import { describe, expect, it } from "vitest";
import { formaterPrix, lirePrix, remise } from "@/lib/prix";
import { chercher, normaliser, slugifier } from "@/lib/recherche";
import { lienWhatsApp, messageCommande, normaliserTelephone } from "@/lib/whatsapp";
import { schemaCommande, totalCommande } from "@/lib/commande";
import { creerJeton, motDePasseCorrect, verifierJeton } from "@/lib/jeton";
import { lireSousRayons, renommages } from "@/lib/rayons";
import { schemaProduit } from "@/lib/produit-form";

const espacesSimples = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

describe("prix", () => {
  it("affiche un prix rond sans décimales", () => {
    expect(espacesSimples(formaterPrix(17900))).toBe("179 DH");
  });
  it("affiche les centimes quand il y en a", () => {
    expect(espacesSimples(formaterPrix(49350))).toBe("493,50 DH");
  });
  it("sépare les milliers", () => {
    expect(espacesSimples(formaterPrix(125000))).toBe("1 250 DH");
  });
  it("calcule la remise en pourcentage", () => {
    expect(remise(17900, 26900)).toBe(33);
  });
  it("ignore un ancien prix absent ou inférieur au prix actuel", () => {
    expect(remise(17900, null)).toBeNull();
    expect(remise(17900, 17900)).toBeNull();
    expect(remise(17900, 15000)).toBeNull();
  });
  it("lit un prix saisi avec une virgule ou un point", () => {
    expect(lirePrix("179")).toBe(17900);
    expect(lirePrix("493,50")).toBe(49350);
    expect(lirePrix(" 1 250.5 ")).toBe(125050);
  });
  it("refuse une saisie qui n'est pas un prix", () => {
    expect(lirePrix("")).toBeNull();
    expect(lirePrix("abc")).toBeNull();
    expect(lirePrix("-5")).toBeNull();
    expect(lirePrix("12,345")).toBeNull();
  });
});

describe("recherche", () => {
  const produits = [
    { id: 1, nom: "Cicalfate+ Crème réparatrice", marque: "Avène", contenance: "40 ml", rayon: "Corps" },
    { id: 2, nom: "Crème lavante hydratante", marque: "CeraVe", contenance: "236 ml", rayon: "Visage" },
    { id: 3, nom: "Shampoing à la mangue", marque: "Klorane", contenance: "400 ml", rayon: "Cheveux" },
  ];
  it("ignore les accents et la casse", () => {
    expect(chercher(produits, "avene").map((p) => p.id)).toEqual([1]);
    expect(chercher(produits, "CRÈME").map((p) => p.id).sort()).toEqual([1, 2]);
  });
  it("exige tous les mots, dans n'importe quel ordre", () => {
    expect(chercher(produits, "creme cerave").map((p) => p.id)).toEqual([2]);
    expect(chercher(produits, "creme klorane")).toEqual([]);
  });
  it("accepte shampoing et shampooing", () => {
    expect(chercher(produits, "shampooing").map((p) => p.id)).toEqual([3]);
  });
  it("tolère une petite faute de frappe", () => {
    expect(chercher(produits, "klorame").map((p) => p.id)).toEqual([3]);
  });
  it("ne renvoie rien pour une recherche vide", () => {
    expect(chercher(produits, "   ")).toEqual([]);
  });
  it("normalise et fabrique des adresses lisibles", () => {
    expect(normaliser("Crème  Été")).toBe("creme ete");
    expect(slugifier("Avène Cicalfate+ 40 ml")).toBe("avene-cicalfate-40-ml");
  });
});

describe("whatsapp", () => {
  it("met un numéro marocain au format international", () => {
    expect(normaliserTelephone("0652-291421")).toBe("212652291421");
    expect(normaliserTelephone("+212 652-291421")).toBe("212652291421");
    expect(normaliserTelephone("00212652291421")).toBe("212652291421");
  });
  it("prépare un message complet et lisible", () => {
    const message = espacesSimples(
      messageCommande({
        reference: "RA-7K2M",
        nom: "Salma B.",
        telephone: "0612345678",
        mode: "livraison",
        ville: "Rabat",
        adresse: "12 rue des Orangers",
        note: "Appeler avant",
        lignes: [
          { nom: "Cicalfate+ 40 ml", marque: "Avène", prix: 11500, quantite: 2 },
          { nom: "Crème lavante 236 ml", marque: "CeraVe", prix: 10900, quantite: 1 },
        ],
      }),
    );
    expect(message).toContain("RA-7K2M");
    expect(message).toContain("2 x Avène Cicalfate+ 40 ml : 230 DH");
    expect(message).toContain("Total : 339 DH");
    expect(message).toContain("Livraison : 12 rue des Orangers, Rabat");
    expect(message).toContain("Appeler avant");
  });
  it("n'affiche pas d'adresse pour un retrait", () => {
    const message = messageCommande({
      reference: "RA-1", nom: "Ali", telephone: "0612345678", mode: "retrait",
      lignes: [{ nom: "X", marque: "Y", prix: 100, quantite: 1 }],
    });
    expect(message).toContain("Retrait à la parapharmacie");
    expect(message).not.toContain("Livraison :");
  });
  it("encode le lien", () => {
    expect(lienWhatsApp("+212 652-291421", "Bonjour & merci")).toBe(
      "https://wa.me/212652291421?text=Bonjour%20%26%20merci",
    );
  });
});

describe("commande", () => {
  const valide = {
    nom: "Salma Bennani", telephone: "06 12 34 56 78", mode: "retrait",
    lignes: [{ id: 1, quantite: 2 }],
  };
  it("accepte une commande en retrait sans adresse", () => {
    expect(schemaCommande.safeParse(valide).success).toBe(true);
  });
  it("exige la ville et l'adresse pour une livraison", () => {
    const r = schemaCommande.safeParse({ ...valide, mode: "livraison" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.map((i) => i.path[0]).sort()).toEqual(["adresse", "ville"]);
    }
  });
  it("refuse un téléphone invalide, un panier vide et des quantités absurdes", () => {
    expect(schemaCommande.safeParse({ ...valide, telephone: "123" }).success).toBe(false);
    expect(schemaCommande.safeParse({ ...valide, lignes: [] }).success).toBe(false);
    expect(schemaCommande.safeParse({ ...valide, lignes: [{ id: 1, quantite: 0 }] }).success).toBe(false);
    expect(schemaCommande.safeParse({ ...valide, lignes: [{ id: 1, quantite: 1000 }] }).success).toBe(false);
  });
  it("accepte un numéro étranger", () => {
    expect(schemaCommande.safeParse({ ...valide, telephone: "+33 6 12 34 56 78" }).success).toBe(true);
  });
  it("calcule le total", () => {
    expect(totalCommande([{ prix: 11500, quantite: 2 }, { prix: 10900, quantite: 1 }])).toBe(33900);
  });
});

describe("session du backoffice", () => {
  const secret = "un-secret-de-test-assez-long-pour-etre-valide";
  it("accepte un jeton valide et refuse un jeton expiré", () => {
    const t0 = 1_800_000_000_000;
    const jeton = creerJeton(secret, t0, 60_000);
    expect(verifierJeton(jeton, secret, t0 + 59_000)).toBe(true);
    expect(verifierJeton(jeton, secret, t0 + 61_000)).toBe(false);
  });
  it("refuse un jeton modifié ou signé avec un autre secret", () => {
    const jeton = creerJeton(secret, Date.now(), 60_000);
    const [exp, sig] = jeton.split(".");
    expect(verifierJeton(`${Number(exp) + 1}.${sig}`, secret)).toBe(false);
    expect(verifierJeton(jeton, "un-autre-secret-tout-aussi-long-que-le-premier")).toBe(false);
    expect(verifierJeton("", secret)).toBe(false);
    expect(verifierJeton("abc", secret)).toBe(false);
  });
  it("compare les mots de passe", () => {
    expect(motDePasseCorrect("bonjour", "bonjour")).toBe(true);
    expect(motDePasseCorrect("bonjou", "bonjour")).toBe(false);
    expect(motDePasseCorrect("", "")).toBe(false);
  });
});

describe("sous-rayons", () => {
  it("lit une ligne par sous-rayon, sans doublon ni ligne vide", () => {
    expect(lireSousRayons(" Bain \n\nChange\nBain")).toEqual(["Bain", "Change"]);
  });
  it("reconnaît un renommage", () => {
    expect(renommages(["Bain", "Change"], ["Bain et douche", "Change"])).toEqual([["Bain", "Bain et douche"]]);
  });
  it("ne confond pas un changement d'ordre, un ajout ou un retrait avec un renommage", () => {
    expect(renommages(["Bain", "Change"], ["Change", "Bain"])).toEqual([]);
    expect(renommages(["Bain"], ["Bain", "Change"])).toEqual([]);
    expect(renommages(["Bain", "Change"], ["Change"])).toEqual([]);
  });
});

describe("fiche produit", () => {
  const fiche = {
    nom: "Baume", marque: "Avène", contenance: "40 ml", rayonId: "1", sousRayon: "", besoins: ["peau-seche", "inconnu"],
    prix: "115", ancienPrix: "", disponible: true, publie: true, vedette: false,
    resume: "", description: "", utilisation: "", forme: "tube", teinte: "vert",
  };
  it("convertit la saisie", () => {
    const p = schemaProduit.parse(fiche);
    expect(p).toMatchObject({ prix: 11500, ancienPrix: null, rayonId: 1, sousRayon: null, besoins: ["peau-seche"] });
  });
  it("refuse un ancien prix plus bas et un prix vide", () => {
    expect(schemaProduit.safeParse({ ...fiche, ancienPrix: "100" }).success).toBe(false);
    expect(schemaProduit.safeParse({ ...fiche, prix: "" }).success).toBe(false);
  });
  it("n'accepte que de vraies images en guise de photo", () => {
    const svg = "data:image/svg+xml;base64,PHN2Zz4=";
    const webp = "data:image/webp;base64,UklGRg==";
    expect(schemaProduit.safeParse({ ...fiche, photo: { grande: svg, vignette: svg } }).success).toBe(false);
    expect(schemaProduit.safeParse({ ...fiche, photo: { grande: webp, vignette: webp } }).success).toBe(true);
  });
});
