import type { Metadata } from "next";
import { DegradesPackshot } from "@/components/packshot";

export const metadata: Metadata = {
  title: { default: "Gestion", template: "%s | Gestion Riad Achokre" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <DegradesPackshot />
      {children}
    </>
  );
}
