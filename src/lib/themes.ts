/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ThemeDefinition {
  id: string;
  nameFR: string;
  nameEN: string;
  isDark: boolean;
  colors: {
    emerald400: string;
    emerald500: string;
    emerald600: string;
    emerald700: string;
    emerald800: string;
    emerald900: string;
  };
}

export const THEMES: { [key: string]: ThemeDefinition } = {
  emerald: {
    id: "emerald",
    nameFR: "Émeraude Classique",
    nameEN: "Classic Emerald",
    isDark: false,
    colors: {
      emerald400: "#34d399",
      emerald500: "#10b981",
      emerald600: "#059669",
      emerald700: "#047857",
      emerald800: "#065f46",
      emerald900: "#064e3b",
    },
  },
  dark: {
    id: "dark",
    nameFR: "Ardoise Sombre",
    nameEN: "Slate Dark",
    isDark: true,
    colors: {
      emerald400: "#34d399",
      emerald500: "#10b981",
      emerald600: "#059669",
      emerald700: "#047857",
      emerald800: "#065f46",
      emerald900: "#064e3b",
    },
  },
  forest: {
    id: "forest",
    nameFR: "Menthe Forestière",
    nameEN: "Forest Mint",
    isDark: true,
    colors: {
      emerald400: "#a7f3d0",
      emerald500: "#34d399",
      emerald600: "#059669",
      emerald700: "#047857",
      emerald800: "#065f46",
      emerald900: "#064e3b",
    },
  },
  ocean: {
    id: "ocean",
    nameFR: "Brise d'Océan",
    nameEN: "Ocean Breeze",
    isDark: false,
    colors: {
      emerald400: "#2dd4bf",
      emerald500: "#0d9488",
      emerald600: "#0f766e",
      emerald700: "#115e59",
      emerald800: "#134e4a",
      emerald900: "#0f5a54",
    },
  },
  indigo: {
    id: "indigo",
    nameFR: "Indigo de Minuit",
    nameEN: "Midnight Indigo",
    isDark: true,
    colors: {
      emerald400: "#818cf8",
      emerald500: "#6366f1",
      emerald600: "#4f46e5",
      emerald700: "#4338ca",
      emerald800: "#3730a3",
      emerald900: "#312e81",
    },
  },
  violet: {
    id: "violet",
    nameFR: "Violet Royal",
    nameEN: "Royal Violet",
    isDark: false,
    colors: {
      emerald400: "#c084fc",
      emerald500: "#a855f7",
      emerald600: "#9333ea",
      emerald700: "#7e22ce",
      emerald800: "#6b21a8",
      emerald900: "#581c87",
    },
  },
  amber: {
    id: "amber",
    nameFR: "Ambre du Soleil",
    nameEN: "Sunset Amber",
    isDark: false,
    colors: {
      emerald400: "#fbbf24",
      emerald500: "#f59e0b",
      emerald600: "#d97706",
      emerald700: "#b45309",
      emerald800: "#92400e",
      emerald900: "#78350f",
    },
  },
  rose: {
    id: "rose",
    nameFR: "Rose Cramoisi",
    nameEN: "Crimson Rose",
    isDark: false,
    colors: {
      emerald400: "#f43f5e",
      emerald500: "#e11d48",
      emerald600: "#be123c",
      emerald700: "#9f1239",
      emerald800: "#881337",
      emerald900: "#4c0519",
    },
  },
  frost: {
    id: "frost",
    nameFR: "Givre Nordique",
    nameEN: "Nordic Frost",
    isDark: false,
    colors: {
      emerald400: "#60a5fa",
      emerald500: "#3b82f6",
      emerald600: "#2563eb",
      emerald700: "#1d4ed8",
      emerald800: "#1e40af",
      emerald900: "#1e3a8a",
    },
  },
  charcoal: {
    id: "charcoal",
    nameFR: "Charbon Doré",
    nameEN: "Charcoal Gold",
    isDark: true,
    colors: {
      emerald400: "#fbbf24",
      emerald500: "#f59e0b",
      emerald600: "#d97706",
      emerald700: "#b45309",
      emerald800: "#92400e",
      emerald900: "#78350f",
    },
  },
  mono: {
    id: "mono",
    nameFR: "Ardoise Monochrome",
    nameEN: "Monochrome Slate",
    isDark: false,
    colors: {
      emerald400: "#9ca3af",
      emerald500: "#4b5563",
      emerald600: "#1f2937",
      emerald700: "#111827",
      emerald800: "#030712",
      emerald900: "#000000",
    },
  },
};

export function applyTheme(themeName: string) {
  // Normalize legacy/default strings
  let normalized = themeName || "emerald";
  if (normalized === "light") {
    normalized = "emerald";
  }
  
  const theme = THEMES[normalized] || THEMES.emerald;
  const root = document.documentElement;

  // Apply colors
  root.style.setProperty("--theme-emerald-400", theme.colors.emerald400);
  root.style.setProperty("--theme-emerald-500", theme.colors.emerald500);
  root.style.setProperty("--theme-emerald-600", theme.colors.emerald600);
  root.style.setProperty("--theme-emerald-700", theme.colors.emerald700);
  root.style.setProperty("--theme-emerald-800", theme.colors.emerald800);
  root.style.setProperty("--theme-emerald-900", theme.colors.emerald900);

  // Set standard light/dark class
  if (theme.isDark) {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function applyBackgroundMode(mode: "slate" | "oled") {
  const root = document.documentElement;
  if (mode === "oled") {
    root.style.setProperty("--app-zinc-950", "#000000"); // Pure OLED Black
    root.style.setProperty("--app-zinc-900", "#0a0a0c"); // Slightly lighter black for cards
    root.style.setProperty("--app-zinc-800", "#18181b"); // Zinc 900 for borders
  } else {
    root.style.setProperty("--app-zinc-950", "#09090b"); // Slate Dark (Zinc 950)
    root.style.setProperty("--app-zinc-900", "#18181b"); // Slate Card (Zinc 900)
    root.style.setProperty("--app-zinc-800", "#27272a"); // Slate Border (Zinc 800)
  }
}
