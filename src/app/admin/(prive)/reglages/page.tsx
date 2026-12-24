import type { Metadata } from "next";
import { getReglages } from "@/lib/catalogue";
import { exigerAdmin } from "@/lib/session";
import { FormulaireReglages } from "./formulaire";

export const metadata: Metadata = { title: "Réglages" };

export default async function Page() {
  await exigerAdmin();
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl">Réglages</h1>
      <FormulaireReglages reglages={await getReglages()} />
    </div>
  );
}
