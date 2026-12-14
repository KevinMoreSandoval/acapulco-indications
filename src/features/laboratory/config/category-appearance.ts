import { Activity, Bug, Droplet, FlaskConical, Microscope, ShieldCheck, Tags, TestTube, type LucideIcon } from "lucide-react";

type Appearance = { icon: LucideIcon; color: string; background: string };
const appearances: Record<string, Appearance> = {
  HEMATOLOGY: { icon: Droplet, color: "#c62828", background: "#fff1f2" },
  BIOCHEMISTRY: { icon: FlaskConical, color: "#2563eb", background: "#eff6ff" },
  IMMUNOLOGY_SEROLOGY: { icon: ShieldCheck, color: "#7c3aed", background: "#f5f3ff" },
  MICROBIOLOGY: { icon: Microscope, color: "#047857", background: "#ecfdf5" },
  PARASITOLOGY: { icon: Bug, color: "#c2410c", background: "#fff7ed" },
  URINALYSIS: { icon: TestTube, color: "#a16207", background: "#fefce8" },
  COAGULATION: { icon: Activity, color: "#be185d", background: "#fdf2f8" },
};
const fallback: Appearance = { icon: Tags, color: "#586b82", background: "#f1f5f9" };

export function categoryAppearance(code?: string | null): Appearance {
  return code && Object.hasOwn(appearances, code) ? appearances[code] : fallback;
}
