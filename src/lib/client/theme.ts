/**
 * Morning or night: the same app under a sunrise sky or the bedtime sky. Only colours change
 * (src/app/globals.css, html[data-theme="morning"]). "auto" follows the clock; a grown-up can fix it.
 */
export type ThemeSetting = "auto" | "morning" | "night";
export type Theme = "morning" | "night";
export const THEME_SETTINGS: ThemeSetting[] = ["auto", "morning", "night"];

/** Morning from 6:00 until 17:59; night the rest of the time (story time). */
export const MORNING_FROM = 6;
export const NIGHT_FROM = 18;

export function resolveTheme(setting: ThemeSetting | undefined, hour: number): Theme {
  if (setting === "morning" || setting === "night") return setting;
  return hour >= MORNING_FROM && hour < NIGHT_FROM ? "morning" : "night";
}

export function applyTheme(theme: Theme | null): void {
  const root = document.documentElement;
  if (theme === "morning") root.dataset.theme = "morning";
  else delete root.dataset.theme;
  // The phone's own bar matches the sky.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "morning" ? "#cfe8ff" : "#1c2050");
}

/**
 * Runs before the first paint on /read (from the root layout), so a morning visit never flashes the
 * night sky. Mirrors resolveTheme; kept tiny and dependency-free.
 */
export const THEME_SCRIPT = `try{if(location.pathname.indexOf("/read")===0){var s=JSON.parse(localStorage.getItem("kahani-saathi:settings")||"{}").theme,h=new Date().getHours();if(s==="morning"||(s!=="night"&&h>=${MORNING_FROM}&&h<${NIGHT_FROM}))document.documentElement.dataset.theme="morning"}}catch(e){}`;
