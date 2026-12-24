import type { Metadata } from "next";
import Image from "next/image";
import { FormulaireConnexion } from "./formulaire";

export const metadata: Metadata = { title: "Connexion" };

export default function Page() {
  return (
    <main className="flex grow items-center justify-center bg-brume px-5 py-12">
      <div className="w-full max-w-sm bg-white p-7">
        <Image src="/logo.webp" alt="Riad Achokre" width={397} height={160} unoptimized priority className="h-14 w-auto" />
        <h1 className="mt-6 text-xl">Gestion du site</h1>
        <FormulaireConnexion />
      </div>
    </main>
  );
}
