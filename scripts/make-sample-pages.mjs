// Prints the sample library's pages (src/lib/samples/pages.ts) as photos of book pages, in the look of the
// two older samples (crow-1, rabbit-1): cream paper, the title on page 1, the page number at the foot.
// Run: node scripts/make-sample-pages.mjs   (uses the installed Chrome; no Sarvam calls)
import { createJiti } from "jiti";
import { chromium } from "@playwright/test";

const jiti = createJiti(import.meta.url);
const { SAMPLE_TEXTS } = await jiti.import("../src/lib/samples/pages.ts");

const FONTS = {
  en: "Georgia, serif",
  hi: '"Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif',
  mr: '"Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif',
  ta: '"Tamil Sangam MN", "Kohinoor Tamil", sans-serif',
  bn: '"Kohinoor Bangla", "Bangla Sangam MN", sans-serif',
};
const DIGITS = { hi: "०१२३४५६७८९", mr: "०१२३४५६७८९", bn: "০১২৩৪৫৬৭৮৯" };
const digits = (n, lang) => String(n).replace(/\d/g, (d) => (DIGITS[lang] ? DIGITS[lang][Number(d)] : d));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Under the sea, for Meenu's page 1: Token Factory describes it, as it does the crow's drawing.
const SEA = `<svg viewBox="0 0 600 300" width="600" height="300" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc3e8"/><stop offset="1" stop-color="#1f5f9e"/></linearGradient></defs>
  <rect width="600" height="300" rx="18" fill="url(#w)"/>
  <path d="M80 0 L130 0 L60 300 L20 300Z M300 0 L340 0 L280 300 L250 300Z" fill="#fff" opacity="0.12"/>
  <path d="M0 260 Q150 240 300 258 T600 252 L600 300 L0 300Z" fill="#e8cf96"/>
  <g stroke="#d9473f" stroke-width="9" stroke-linecap="round" fill="none"><path d="M460 262 L460 200 M460 225 L432 196 M460 214 L488 186 M432 196 L426 176 M488 186 L498 168"/><path d="M520 266 L522 222 M521 240 L540 214"/></g>
  <g stroke="#2f9e5b" stroke-width="7" stroke-linecap="round" fill="none"><path d="M70 262 Q55 235 72 210 T66 160"/><path d="M95 262 Q110 236 94 214 T104 176"/><path d="M380 262 Q366 240 382 220"/></g>
  <g transform="translate(250 150)"><ellipse rx="42" ry="26" fill="#f5913b"/><path d="M38 0 L72 -22 L72 22Z" fill="#f5913b"/><circle cx="-20" cy="-6" r="6" fill="#fff"/><circle cx="-21" cy="-6" r="3" fill="#222"/><path d="M-2 -24 Q8 -40 20 -22" fill="#f5b041"/></g>
  <g fill="none" stroke="#fff" stroke-width="3" opacity="0.8"><circle cx="196" cy="118" r="7"/><circle cx="180" cy="88" r="10"/><circle cx="168" cy="52" r="6"/></g>
</svg>`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 760, height: 1040 } });
for (const p of SAMPLE_TEXTS) {
  const [first, ...rest] = p.text.split(/\n\s*\n/);
  const title = p.n === 1 ? `<h1>${esc(first)}</h1>` : "";
  const paragraphs = (p.n === 1 ? rest : [first, ...rest]).map((t) => `<p>${esc(t.trim())}</p>`).join("");
  const drawing = p.drawing === "sea" ? `<figure>${SEA}</figure>` : "";
  await page.setContent(`<!doctype html><html lang="${p.lang}"><meta charset="utf-8"><style>
    body { margin: 0; width: 760px; height: 1040px; background: #f6f0e1; color: #1f1d1a; position: relative; font-family: ${FONTS[p.lang]}; }
    main { padding: ${p.n === 1 ? 64 : 76}px 80px 0; }
    h1 { text-align: center; font-size: 40px; margin: 0 0 28px; }
    p { font-size: ${p.lang === "ta" ? 21 : 23}px; line-height: 1.9; margin: 0 0 20px; text-align: ${p.lang === "en" ? "justify" : "left"}; }
    figure { margin: 8px 0 0; } svg { display: block; width: 100%; height: auto; }
    footer { position: absolute; bottom: 44px; width: 100%; text-align: center; font-size: 17px; color: #555; }
  </style><main>${title}${paragraphs}${drawing}</main><footer>${digits(p.n, p.lang)}</footer></html>`);
  const out = `public/samples/${p.book}-${p.n}.png`;
  await page.screenshot({ path: out });
  console.log(out);
}
await browser.close();
