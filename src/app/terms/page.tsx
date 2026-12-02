import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import LegalDocumentClient from "@/components/LegalDocumentClient";

export const metadata: Metadata = {
  title: "Terms of Use & Indicative Simulation Disclaimer",
  description:
    "Capagraph terms of use, non-binding TCO/RFP simulation disclaimer, AI & TimesFM probabilistic forecast disclosures, and limitation of liability.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  "use cache";

  return (
    <div>
      <SiteNav active="updates" />
      <LegalDocumentClient kind="terms" />
    </div>
  );
}
