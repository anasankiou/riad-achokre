import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import { PRODUITS_DEMO, RAYONS_DEMO } from "@/db/demo";
import { remplir } from "@/db/remplir";
import { produits, rayons } from "@/db/schema";
import { BESOINS } from "@/lib/besoins";

describe("base de données", () => {
  let db: Db;
  beforeAll(async () => {
    process.env.BASE_EN_MEMOIRE = "1";
    delete process.env.DATABASE_URL;
    db = await getDb();
  }, 30_000);

  it("contient le catalogue de démonstration, une seule fois", async () => {
    expect(await remplir(db)).toBe(false);
    expect(await db.$count(produits)).toBe(PRODUITS_DEMO.length);
    expect(await db.$count(rayons)).toBe(RAYONS_DEMO.length);
  });

  it("range chaque produit dans un sous-rayon et des besoins existants", () => {
    const besoins = new Set<string>(BESOINS.map((b) => b.slug));
    for (const p of PRODUITS_DEMO) {
      expect(RAYONS_DEMO.find((r) => r.slug === p.rayon)?.sousRayons, p.nom).toContain(p.sousRayon);
      for (const b of p.besoins) expect(besoins.has(b), b).toBe(true);
      if (p.ancienPrix) expect(p.ancienPrix, p.nom).toBeGreaterThan(p.prix);
    }
  });

  it("n'accepte pas deux produits à la même adresse", async () => {
    const [p] = await db.select().from(produits).limit(1);
    await expect(db.insert(produits).values({ ...p, id: undefined })).rejects.toThrow();
    expect(await db.$count(produits, eq(produits.slug, p.slug))).toBe(1);
  });
});
