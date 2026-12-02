import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import LegalDocumentClient from "@/components/LegalDocumentClient";

export const metadata: Metadata = {
  title: "Privacy Policy, GDPR, KVKK & Multi-Jurisdiction Data Protection",
  description:
    "Capagraph privacy notice, KVKK Law No. 6698/7499, EU GDPR Art. 13-14, EU AI Act Art. 50 disclosures, sub-processors, and multi-jurisdiction compliance matrix.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  "use cache";

  return (
    <div>
      <SiteNav active="updates" />
      <LegalDocumentClient kind="privacy" />
    </div>
  );
}
