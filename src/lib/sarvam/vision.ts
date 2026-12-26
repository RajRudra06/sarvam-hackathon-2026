/**
 * Token Factory (Gemma 4): looks at the page photo and says what its picture shows.
 *
 * Document AI reads the page's words; a children's book tells half its story in the pictures. Gemma 4
 * (an open-weight vision model on Sarvam's Token Factory, chosen 27 Dec) describes the illustration in a
 * few plain English sentences, at about ₹0.10 a page. 105B then uses it so the hero can talk about what
 * the child sees, and one quiz question can be about the picture.
 *
 * It runs next to Document AI in the same scan request, so it adds no waiting. It is a nice-to-have:
 * if it fails, the scan carries on without a picture.
 */
import { sarvamRequest, type SarvamRequestOptions, type TraceEntry } from "./client";

export const VISION_MODEL = "gemma4";
/** Long enough for 2–4 sentences; it goes into 105B's prompt, so it stays short. */
export const MAX_PICTURE_CHARS = 600;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const VISION_PROMPT =
  "These are photos of a page from a children's storybook. Describe ONLY the picture on the page, not the printed words: " +
  "who is drawn, what they are doing, where they are, and anything a child would point at (objects, colours, the weather). " +
  "Write 2 to 4 short, plain English sentences. Say only what you can clearly see, and never guess the rest of the story. " +
  "If there is no picture on the page, reply with exactly: NONE";

interface VisionResponse {
  choices?: { message?: { content?: string | null } }[];
}

/** The reply as a picture description: NONE or empty means no picture; cut at a sentence end if long. */
export function cleanDescription(reply: string): string | null {
  const text = reply.replace(/\s+/g, " ").trim();
  if (!text || /^none\.?$/i.test(text)) return null;
  if (text.length <= MAX_PICTURE_CHARS) return text;
  const cut = text.slice(0, MAX_PICTURE_CHARS);
  const end = cut.lastIndexOf(". ");
  return end > 80 ? cut.slice(0, end + 1) : cut;
}

/** Describes the picture on the page photo(s). Returns null for a page without a picture, or no photos. */
export async function describePicture(
  photos: Blob[],
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<string | null> {
  const images = photos.filter((p) => IMAGE_TYPES.has(p.type));
  if (images.length === 0) return null;
  const parts = await Promise.all(
    images.map(async (image) => ({
      type: "image_url" as const,
      image_url: { url: `data:${image.type};base64,${Buffer.from(await image.arrayBuffer()).toString("base64")}` },
    })),
  );
  const response = await sarvamRequest<VisionResponse>("/v2/chat/completions", {
    product: "Token Factory",
    json: {
      model: VISION_MODEL,
      messages: [{ role: "user", content: [{ type: "text", text: VISION_PROMPT }, ...parts] }],
      max_tokens: 300,
      temperature: 0.3,
    },
    timeoutMs: 25_000,
    retries: 1,
    ...options,
  });
  return cleanDescription(response.choices?.[0]?.message?.content ?? "");
}
