/**
 * Baloo, one family per Indian script, each with matching Latin letters, so a Tamil story and its
 * English labels look like one book. Only Baloo 2 (Latin + Devanagari) is preloaded; the others load
 * when a page first uses their script (see the :lang() rules in globals.css).
 */
import {
  Baloo_2,
  Baloo_Bhai_2,
  Baloo_Bhaina_2,
  Baloo_Chettan_2,
  Baloo_Da_2,
  Baloo_Paaji_2,
  Baloo_Tamma_2,
  Baloo_Tammudu_2,
  Baloo_Thambi_2,
} from "next/font/google";

const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--font-baloo", display: "swap" });
const gujarati = Baloo_Bhai_2({ subsets: ["gujarati"], variable: "--font-gu", preload: false, display: "swap" });
const odia = Baloo_Bhaina_2({ subsets: ["oriya"], variable: "--font-or", preload: false, display: "swap" });
const malayalam = Baloo_Chettan_2({ subsets: ["malayalam"], variable: "--font-ml", preload: false, display: "swap" });
const bengali = Baloo_Da_2({ subsets: ["bengali"], variable: "--font-bn", preload: false, display: "swap" });
const gurmukhi = Baloo_Paaji_2({ subsets: ["gurmukhi"], variable: "--font-pa", preload: false, display: "swap" });
const kannada = Baloo_Tamma_2({ subsets: ["kannada"], variable: "--font-kn", preload: false, display: "swap" });
const telugu = Baloo_Tammudu_2({ subsets: ["telugu"], variable: "--font-te", preload: false, display: "swap" });
const tamil = Baloo_Thambi_2({ subsets: ["tamil"], variable: "--font-ta", preload: false, display: "swap" });

/** Every font's CSS variable, for the <html> element. */
export const fontVariables = [baloo, gujarati, odia, malayalam, bengali, gurmukhi, kannada, telugu, tamil]
  .map((f) => f.variable)
  .join(" ");
