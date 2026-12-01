export type Lang = "ar" | "en";
export type Theme = "system" | "light" | "dark";
export const LANG_COOKIE = "hc_lang";
export const THEME_COOKIE = "hc_theme";

export function parseLang(v: string | undefined): Lang { return v === "en" ? "en" : "ar"; }
export function parseTheme(v: string | undefined): Theme { return v === "light" || v === "dark" ? v : "system"; }
