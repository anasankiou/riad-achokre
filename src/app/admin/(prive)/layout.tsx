import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { exigerAdmin } from "@/lib/session";
import { seDeconnecter } from "../connexion/actions";
import { NavigationAdmin } from "./navigation";

export default function PriveLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-doux">Chargement…</p>}>
      <Protege>{children}</Protege>
    </Suspense>
  );
}

async function Protege({ children }: { children: React.ReactNode }) {
  await exigerAdmin();
  return (
    <>
      <header className="border-b border-trait bg-white">
        <div className="conteneur flex flex-wrap items-center gap-x-8 lg:flex-nowrap">
          <Link href="/admin" className="mr-auto py-3 lg:mr-0">
            <Image src="/logo.webp" alt="Gestion Riad Achokre" width={397} height={160} unoptimized priority className="h-11 w-auto" />
          </Link>
          <NavigationAdmin />
          <div className="flex items-center gap-4 text-sm lg:ml-auto">
            <a href="/" target="_blank" className="inline-flex min-h-11 items-center font-bold text-vert hover:underline">Voir le site</a>
            <form action={seDeconnecter}>
              <button type="submit" className="min-h-11 text-doux hover:underline">Se déconnecter</button>
            </form>
          </div>
        </div>
      </header>
      <main className="conteneur grow py-8">{children}</main>
    </>
  );
}
