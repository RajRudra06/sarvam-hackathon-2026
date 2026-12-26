/**
 * Reads and checks the page photos of a multipart upload ("pages" = 1–4 photos), before any credits are
 * spent. Shared by /api/scan (Document AI reads the words) and /api/picture (Token Factory looks at the
 * picture), which the browser calls at the same moment with the same photos.
 */
import { MAX_PAGES_PER_SCAN } from "@/lib/sarvam/docai";
import { InputError } from "./responses";

export const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
/** Photos are shrunk in the browser first, so a real page is far below this. */
export const MAX_BYTES_PER_PAGE = 2_000_000;

export async function readPagePhotos(request: Request): Promise<{ files: File[]; form: FormData }> {
  const form = await request.formData().catch(() => {
    throw new InputError("Send the pages as a form upload.");
  });
  const files = form.getAll("pages").filter((value): value is File => value instanceof File);
  if (files.length === 0) throw new InputError("Add at least one page photo.");
  if (files.length > MAX_PAGES_PER_SCAN) throw new InputError(`You can scan up to ${MAX_PAGES_PER_SCAN} pages at a time.`);
  for (const file of files) {
    if (!ALLOWED_TYPES.has(file.type)) throw new InputError(`"${file.name}" is not a photo (JPEG, PNG, WebP) or a PDF.`);
    if (file.size > MAX_BYTES_PER_PAGE) throw new InputError(`"${file.name}" is too large. Please use a smaller photo.`);
  }
  return { files, form };
}
