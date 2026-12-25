/**
 * Every story hero comes with an emoji from Sarvam 105B (the crow is 🐦‍⬛). We show it as a Noto
 * Emoji sticker from Google Fonts: animated where Google has an animation (the crow, rabbit, lion,
 * fox…), otherwise the static drawing. Noto Emoji images are CC BY 4.0 / Apache 2.0 (see CREDITS.md).
 */
const BASE = "https://fonts.gstatic.com/s/e/notoemoji/latest";

/** "🐦‍⬛" → "1f426_200d_2b1b": Noto's file name, without the FE0F variation selectors. */
export function notoCode(emoji: string): string {
  return Array.from(emoji.trim())
    .map((ch) => ch.codePointAt(0)!)
    .filter((cp) => cp !== 0xfe0f)
    .map((cp) => cp.toString(16))
    .join("_");
}

/** The image sources to try, best first. */
export function stickerSources(emoji: string): string[] {
  const code = notoCode(emoji);
  if (!code) return [];
  return [`${BASE}/${code}/512.webp`, `${BASE}/${code}/emoji.svg`];
}
