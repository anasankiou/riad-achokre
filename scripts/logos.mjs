/** Découpe le logo fourni en versions à fond transparent, icônes et image de partage. */
import sharp from "sharp";

const source = "scripts/logo-original.png";

async function detourer(zone, garder = () => true) {
  const { data, info } = await sharp(source).extract(zone).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const sortie = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    // Le blanc devient transparent ; les bords gardent leur couleur d'origine.
    const visible = garder(zone.left + (i % info.width), zone.top + Math.floor(i / info.width));
    const a = visible ? Math.min(1, Math.max(0, (250 - Math.min(r, g, b)) / 125)) : 0;
    const c = (v) => (a === 0 ? 255 : Math.max(0, Math.min(255, Math.round((v - 255 * (1 - a)) / a))));
    sortie.set([c(r), c(g), c(b), Math.round(a * 255)], i * 4);
  }
  return sharp(sortie, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

const horizontal = await detourer({ left: 56, top: 92, width: 1414, height: 570 });
// Le « A » d'Achokre passe sous le ruban doré : on l'écarte de l'emblème.
const embleme = await detourer({ left: 56, top: 92, width: 606, height: 570 }, (x, y) => y < 425 || x < Math.max(515, 600 - (y - 425) * 0.9));
const complet = await detourer({ left: 50, top: 90, width: 1436, height: 820 });

await sharp(horizontal).resize({ height: 160 }).webp({ quality: 90 }).toFile("public/logo.webp");
await sharp(complet).resize({ width: 720 }).webp({ quality: 90 }).toFile("public/logo-complet.webp");

const carre = (taille, marge, fond) =>
  sharp(embleme)
    .resize({ width: taille - marge * 2, height: taille - marge * 2, fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .extend({ top: marge, bottom: marge, left: marge, right: marge, background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .flatten(fond ? { background: fond } : false);

await carre(96, 4).png().toFile("src/app/icon.png");
await carre(180, 20, "#ffffff").png().toFile("src/app/apple-icon.png");
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
  .composite([{ input: await sharp(complet).resize({ width: 860 }).png().toBuffer(), gravity: "centre" }])
  .png({ palette: true })
  .toFile("src/app/opengraph-image.png");
console.log(await sharp("public/logo.webp").metadata().then((m) => [m.width, m.height, m.size]));
