"use client";

import { useEffect, useState } from "react";
import { Clock, Moon, Sun } from "lucide-react";
import { useT } from "@/lib/i18n";
import { loadSettings, saveSettings } from "@/lib/client/settings";
import { applyTheme, resolveTheme, type Theme, type ThemeSetting } from "@/lib/client/theme";

/**
 * The sky for this page: the saved setting ("auto" unless a grown-up fixed one), applied to <html>
 * and re-checked every few minutes so "auto" turns to night at 6 pm without a reload.
 * Used by the app and the landing page, so both follow the same clock and the same choice.
 */
export function useSky(): { setting: ThemeSetting; shown: Theme | null; choose: (s: ThemeSetting) => void } {
  const [setting, setSetting] = useState<ThemeSetting>("auto");
  const [hour, setHour] = useState<number | null>(null); // null until mounted: the server can't know the time here
  useEffect(() => {
    setSetting(loadSettings().theme ?? "auto");
    setHour(new Date().getHours());
    const timer = setInterval(() => setHour(new Date().getHours()), 5 * 60_000);
    return () => clearInterval(timer);
  }, []);
  const shown = hour === null ? null : resolveTheme(setting, hour);
  useEffect(() => {
    if (shown) applyTheme(shown);
  }, [shown]);
  const choose = (next: ThemeSetting) => {
    setSetting(next);
    saveSettings({ ...loadSettings(), theme: next });
  };
  return { setting, shown, choose };
}

/**
 * Two looks, sun and moon, and a clock that decides between them. With the clock on, the sky follows
 * the time (morning 6 am to 6 pm); tapping the sun or the moon picks that one and turns the clock off.
 */
export function SkySwitch({ setting, shown, onChange, size = "small", className = "" }: {
  setting: ThemeSetting;
  shown: Theme | null;
  onChange: (s: ThemeSetting) => void;
  size?: "small" | "large";
  className?: string;
}) {
  const t = useT();
  const auto = setting === "auto";
  const big = size === "large";
  const look = (value: Theme, Icon: typeof Sun, label: string) => {
    const on = shown === value;
    return (
      <button
        role="radio"
        aria-checked={on}
        aria-label={label}
        title={label}
        onClick={() => onChange(value)}
        className={`flex items-center gap-1.5 rounded-full transition-colors ${big ? "h-10 px-3.5 font-bold" : "h-9 w-9 justify-center"} ${on ? "bg-lamp text-on-lamp" : "text-muted hover:text-ink"}`}
      >
        <Icon size={18} aria-hidden />
        {big && <span>{label}</span>}
      </button>
    );
  };
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex gap-1 rounded-full border border-line bg-surface p-1" role="radiogroup" aria-label={t("parent.look")}>
        {look("morning", Sun, t("parent.lookMorning"))}
        {look("night", Moon, t("parent.lookNight"))}
      </div>
      <button
        aria-pressed={auto}
        aria-label={t("parent.lookAutoLabel")}
        title={t("parent.lookAutoLabel")}
        onClick={() => onChange(auto ? (shown ?? "night") : "auto")}
        className={`flex items-center gap-1.5 rounded-full border transition-colors ${big ? "h-12 px-3.5 font-bold" : "h-11 px-2.5 text-sm font-bold"} ${auto ? "border-lamp-text text-lamp-text" : "border-line text-muted hover:text-ink"}`}
      >
        <Clock size={18} aria-hidden />
        {t("parent.lookAuto")}
      </button>
    </div>
  );
}
