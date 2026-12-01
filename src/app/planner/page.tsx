import type { Metadata } from "next";
import LicensingWorkbench from "@/components/LicensingWorkbench";

export const metadata: Metadata = {
  title: "Microsoft 365 License Planner, Department Personas & Add-on Optimizer",
  description:
    "Optimize Microsoft 365 base plans (F1, F3, Business Premium, E3, E5) and official Add-on SKUs by department personas and existing third-party security/productivity stack.",
  alternates: {
    canonical: "/planner",
  },
  openGraph: {
    title: "Microsoft 365 License Planner & Add-on Optimizer",
    description:
      "Generate a verified Microsoft 365 licensing architecture using MILP optimization across base plans, add-ons, and 80 enterprise software tools.",
    url: "/planner",
    type: "website",
  },
};

export default function PlannerPage() {
  return <LicensingWorkbench mode="planner" />;
}
