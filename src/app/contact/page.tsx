import { Suspense } from "react";
import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import ContactPageClient from "@/components/ContactPageClient";

export const metadata: Metadata = {
  title: "Contact & Official Newsletter",
  description:
    "Contact Capagraph (hello@capagraph.com) or subscribe to official Microsoft 365 SKU & Roadmap change digests (updates@capagraph.com).",
  alternates: {
    canonical: "/contact",
  },
};

export default async function ContactPage() {
  "use cache";

  return (
    <div>
      <SiteNav active="updates" />
      <Suspense fallback={null}>
        <ContactPageClient />
      </Suspense>
    </div>
  );
}
