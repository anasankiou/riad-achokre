export const NOM_SITE = "Riad Achokre";
export const TITRE_SITE = "Parapharmacie Riad Achokre";
export const DESCRIPTION_SITE =
  "Soins du visage et du corps, solaires, cheveux, bébé et compléments. Commandez en ligne, la parapharmacie confirme avec vous sur WhatsApp.";

export const URL_SITE =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
