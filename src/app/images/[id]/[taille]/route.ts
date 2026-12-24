import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { images } from "@/db/schema";

/** L'adresse contient l'empreinte de l'image : elle peut rester en cache indéfiniment. */
export async function GET(_requete: Request, { params }: RouteContext<"/images/[id]/[taille]">) {
  const { id, taille } = await params;
  if (!/^[a-f0-9]{32}$/.test(id) || (taille !== "vignette" && taille !== "grande")) {
    return new Response("Image introuvable", { status: 404 });
  }
  const db = await getDb();
  const [image] = await db.select({ type: images.type, base64: images[taille] }).from(images).where(eq(images.id, id));
  if (!image) return new Response("Image introuvable", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(image.base64, "base64")), {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
