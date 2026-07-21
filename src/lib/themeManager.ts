/**
 * Theme Management for Obsidian Gold vs High-Contrast Light Theme
 */

export type AppTheme = "obsidian-gold" | "light-contrast";

export const THEME_STORAGE_KEY = "nexus_app_theme";

/**
 * Initializes the application theme from localStorage or defaults to obsidian-gold
 */
export function initAppTheme(): AppTheme {
  const saved = localStorage.getItem(THEME_STORAGE_KEY) as AppTheme | null;
  const theme: AppTheme = saved === "light-contrast" ? "light-contrast" : "obsidian-gold";
  applyAppTheme(theme);
  return theme;
}

/**
 * Applies the selected theme to the root element and persists to localStorage
 */
export function applyAppTheme(theme: AppTheme) {
  const root = document.documentElement;
  if (theme === "light-contrast") {
    root.classList.add("theme-light");
    root.classList.remove("theme-dark", "dark");
  } else {
    root.classList.add("theme-dark", "dark");
    root.classList.remove("theme-light");
  }
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

/**
 * Gets the current active theme
 */
export function getCurrentTheme(): AppTheme {
  const saved = localStorage.getItem(THEME_STORAGE_KEY) as AppTheme | null;
  return saved === "light-contrast" ? "light-contrast" : "obsidian-gold";
}
