import { CAPABILITIES, COMPETITOR_PRODUCTS, type WorkforcePersona, type CompetitorAction } from "../data/catalog";
import type { AgreementMode } from "./optimizer";

type Scenario = {
  m: AgreementMode;
  p: WorkforcePersona[];
  c: Record<string, CompetitorAction>;
  r: string[];
};

const products = new Set(COMPETITOR_PRODUCTS.map(item => item.id));
const capabilities = new Set(CAPABILITIES.map(item => item.id));

// Project on both sides. Never copy arbitrary strings, private prices or derived costs.
function project(input: Scenario): Scenario {
  const { m, p, c, r } = input;
  if (!["csp_hybrid_cap", "ea_enterprise", "milp_global_optimal"].includes(m) ||
      !Array.isArray(p) || !Array.isArray(r) || !c || typeof c !== "object" || Array.isArray(c)) {
    throw new Error("Invalid scenario");
  }
  const personas = p.map((person, index) => {
    if (!Number.isSafeInteger(person.seats) || person.seats < 0) throw new Error("Invalid seats");
    const n = index + 1;
    return {
      id: "shared-" + n, name: { tr: "Profil " + n, en: "Profile " + n },
      currentSkuHint: "", seats: person.seats,
      needsDesktopOffice: person.needsDesktopOffice === true,
      usesOnPremOffice: person.usesOnPremOffice === true,
      mobileOrWebOnly: person.mobileOrWebOnly === true,
      needsMailbox: person.needsMailbox === true,
      needsCopilot: person.needsCopilot === true,
      needsAdvancedDlp: person.needsAdvancedDlp === true,
      needsCloudVoice: person.needsCloudVoice === true,
      needsPowerBi: person.needsPowerBi === true,
    };
  });
  const choices = Object.entries(c).filter(([id, action]) =>
    products.has(id) && (action === "keep" || action === "migrate"));
  return { m, p: personas, c: Object.fromEntries(choices), r: [...new Set(r.filter(id => capabilities.has(id)))] };
}

export function encodeScenario(input: Scenario) {
  return btoa(JSON.stringify({ v: 2, ...project(input) })).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function decodeScenario(encoded: string) {
  const raw = atob(encoded.replaceAll(" ", "+").replaceAll("-", "+").replaceAll("_", "/"));
  const input = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, ch => ch.charCodeAt(0))));
  if (input.v !== undefined && input.v !== 2) throw new Error("Unknown scenario version");
  return project(input);
}
