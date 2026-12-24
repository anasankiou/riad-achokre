export type Reglages = {
  telephone: string;
  adresse: string;
  horaires: string;
  lienMaps: string;
  bandeau: string;
  livraisonActive: boolean;
  infoLivraison: string;
  instagram: string;
  facebook: string;
  /** Tant qu'il est actif, le site n'est pas proposé aux moteurs de recherche. */
  modeDemo: boolean;
};

export const REGLAGES_PAR_DEFAUT: Reglages = {
  telephone: "+212 652-291421",
  adresse: "",
  horaires: "",
  lienMaps: "https://share.google/ME8e7fHwU4ErVTcxM",
  bandeau: "Commandez en ligne, confirmez sur WhatsApp",
  livraisonActive: true,
  infoLivraison: "Les frais et le délai de livraison sont confirmés sur WhatsApp.",
  instagram: "",
  facebook: "",
  modeDemo: true,
};
