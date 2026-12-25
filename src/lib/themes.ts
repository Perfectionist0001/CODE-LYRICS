export type PaletteId = "mono" | "slate" | "sepia" | "ink";

export interface PaletteConfig {
  id: PaletteId;
  name: string;
  tone: string;
  bg: string;
  bgDeep: string;
  orb1: string;
  orb2: string;
  orb3: string;
  accent: string;
  accentSoft: string;
  waveA: string;
  waveB: string;
  waveC: string;
  synKeyword: string;
  synString: string;
  synIdent: string;
  synFn: string;
  synComment: string;
  vignette: string;
  swatch: [string, string];
}

export const PALETTES: Record<PaletteId, PaletteConfig> = {
  mono: {
    id: "mono",
    name: "Noir",
    tone: "Pure B&W",
    bg: "#09090b",
    bgDeep: "#030304",
    orb1: "rgba(255, 255, 255, 0.09)",
    orb2: "rgba(186, 186, 194, 0.06)",
    orb3: "rgba(110, 110, 118, 0.05)",
    accent: "#f4f4f5",
    accentSoft: "rgba(255, 255, 255, 0.12)",
    waveA: "#fafafa",
    waveB: "#a1a1aa",
    waveC: "#52525b",
    synKeyword: "#ffffff",
    synString: "#d4d4d8",
    synIdent: "#e4e4e7",
    synFn: "#a1a1aa",
    synComment: "#71717a",
    vignette: "rgba(0, 0, 0, 0.56)",
    swatch: ["#f4f4f5", "#1c1c20"],
  },
  slate: {
    id: "slate",
    name: "Slate",
    tone: "Cool Silver",
    bg: "#0b1017",
    bgDeep: "#05080c",
    orb1: "rgba(203, 219, 238, 0.11)",
    orb2: "rgba(125, 149, 178, 0.08)",
    orb3: "rgba(71, 90, 115, 0.06)",
    accent: "#d5e0ec",
    accentSoft: "rgba(213, 224, 236, 0.13)",
    waveA: "#e8eff7",
    waveB: "#94a8bf",
    waveC: "#47596f",
    synKeyword: "#f1f6fb",
    synString: "#cbd7e5",
    synIdent: "#e2ebf4",
    synFn: "#94a8bf",
    synComment: "#64788f",
    vignette: "rgba(2, 5, 10, 0.58)",
    swatch: ["#dce6f2", "#3b4c60"],
  },
  sepia: {
    id: "sepia",
    name: "Sand",
    tone: "Warm Ivory",
    bg: "#100d0a",
    bgDeep: "#070504",
    orb1: "rgba(235, 220, 198, 0.11)",
    orb2: "rgba(176, 152, 124, 0.08)",
    orb3: "rgba(116, 98, 78, 0.06)",
    accent: "#eadfd0",
    accentSoft: "rgba(234, 223, 208, 0.13)",
    waveA: "#f4ede1",
    waveB: "#baa790",
    waveC: "#6f5f4e",
    synKeyword: "#f7f1e7",
    synString: "#dfd3c2",
    synIdent: "#eee6d8",
    synFn: "#baa790",
    synComment: "#827261",
    vignette: "rgba(6, 4, 2, 0.58)",
    swatch: ["#efe5d6", "#5c4d3e"],
  },
  ink: {
    id: "ink",
    name: "Indigo",
    tone: "Midnight Ink",
    bg: "#090c14",
    bgDeep: "#04050a",
    orb1: "rgba(206, 214, 240, 0.11)",
    orb2: "rgba(122, 134, 178, 0.09)",
    orb3: "rgba(70, 78, 118, 0.06)",
    accent: "#dce1f2",
    accentSoft: "rgba(220, 225, 242, 0.13)",
    waveA: "#edf0fa",
    waveB: "#949ec4",
    waveC: "#485175",
    synKeyword: "#f2f4fb",
    synString: "#cdd3ea",
    synIdent: "#e2e6f5",
    synFn: "#949ec4",
    synComment: "#667096",
    vignette: "rgba(2, 3, 8, 0.62)",
    swatch: ["#dfe4f5", "#383f5e"],
  },
};

export const PALETTE_ORDER: PaletteId[] = ["mono", "slate", "sepia", "ink"];
