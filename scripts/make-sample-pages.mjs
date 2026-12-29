// Draws the demo book's page 2 (src/lib/demo/pages.ts) as a printed page, in the look of the other sample
// pages: the photo a judge snaps from the photo screen's "Try a sample page". Run: node scripts/make-sample-pages.mjs
import { createJiti } from "jiti";
import { chromium } from "@playwright/test";

const jiti = createJiti(import.meta.url);
const { MONKEY_PAGE_2 } = await jiti.import("../src/lib/demo/pages.ts");

const paragraphs = MONKEY_PAGE_2.split(/\n\s*\n/).map((p) => `<p>${p.trim()}</p>`).join("");
const html = `<!doctype html><html lang="hi"><meta charset="utf-8"><style>
  body { margin: 0; width: 760px; height: 1040px; background: #f6f0e1; color: #1f1d1a; position: relative;
         font-family: "Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif; }
  main { padding: 72px 80px 0; }
  p { font-size: 23px; line-height: 1.95; margin: 0 0 22px; }
  footer { position: absolute; bottom: 44px; width: 100%; text-align: center; font-size: 17px; color: #555; }
</style><main>${paragraphs}</main><footer>२</footer></html>`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 760, height: 1040 } });
await page.setContent(html);
await page.screenshot({ path: "public/samples/monkey-crocodile-2-hi.png" });
await browser.close();
console.log("public/samples/monkey-crocodile-2-hi.png");
