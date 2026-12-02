import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import LegalDocumentClient from "@/components/LegalDocumentClient";

export const metadata: Metadata = {
  title: "Legal Notice, Trademarks & Editorial Independence",
  description:
    "Capagraph independent reference notice, nominative trademark fair use policy, facts-only copyright policy, and vendor objection/correction process.",
  alternates: { canonical: "/legal" },
};

export default async function LegalPage() {
  "use cache";

  return (
    <div>
      <SiteNav active="updates" />
      <LegalDocumentClient kind="legal" />
    </div>
  );
}
