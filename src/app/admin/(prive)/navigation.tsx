"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/admin", nom: "Commandes" },
  { href: "/admin/produits", nom: "Produits" },
  { href: "/admin/rayons", nom: "Rayons" },
  { href: "/admin/reglages", nom: "Réglages" },
];

export function NavigationAdmin() {
  const chemin = usePathname();
  return (
    <nav aria-label="Gestion" className="order-last -mx-5 w-screen overflow-x-auto px-5 lg:order-none lg:mx-0 lg:w-auto lg:px-0">
      <ul className="flex justify-between gap-3 text-[0.9375rem] lg:justify-start lg:gap-6 lg:text-base">
        {LIENS.map(({ href, nom }) => {
          const actif = href === "/admin" ? chemin === href : chemin.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={actif ? "page" : undefined} className={`inline-flex min-h-12 items-center border-b-2 font-bold lg:min-h-17 ${actif ? "border-vert text-vert" : "border-transparent text-doux hover:text-encre"}`}>
                {nom}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
