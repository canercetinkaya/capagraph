import type { Metadata } from "next";
import LicensingWorkbench from "@/components/LicensingWorkbench";

export const metadata: Metadata = {
  title: "Microsoft 365 Paket, Departman Profili & Lisans Reçetesi Planlayıcı | Capagraph",
  description:
    "Departman profillerinize ve mevcut 3. parti ürünlerinize göre en uygun Microsoft 365 Ana Paket + Eklenti (Add-on) reçetesini oluşturun.",
};

export default function PlannerPage() {
  return <LicensingWorkbench mode="planner" />;
}
