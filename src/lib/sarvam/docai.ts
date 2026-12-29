/**
 * Document AI (Sarvam Vision): turns photos of book pages into text.
 *
 * Parse is an async job: submit the files, poll the status until it is terminal,
 * then fetch the results and stitch each page's text blocks back together in reading order.
 */
import { randomUUID } from "node:crypto";
import { sarvamRequest, SarvamError, type SarvamRequestOptions, type TraceEntry } from "./client";

export interface PageImage {
  name: string;
  data: Blob;
}

export interface ParsedPage {
  /** 1-based position across all submitted files. */
  pageNum: number;
  fileName?: string;
  text: string;
}

export type JobStatus = "pending" | "running" | "completed" | "partially_completed" | "failed" | "rejected" | string;

const TERMINAL = new Set(["completed", "partially_completed", "failed", "rejected"]);

/**
 * Block types that are page furniture, not story text.
 * Plain "header" is kept on purpose: on a children's book page it is usually the story title
 * (Document AI tagged the Hindi title of our sample page as "header", the English one as "section-title").
 */
const FURNITURE_TAGS = new Set(["footer", "page-header", "page-footer", "page-number", "pagenumber"]);
/**
 * Document AI writes its own description of a picture into an "image" block ("चित्र में दो पात्रों को…").
 * It is not the book's words, so it stays out of the page text; Token Factory describes the picture
 * separately, and that reaches 105B as the picture. (A "footnote" is kept: on a real page it held dialogue.)
 */
const PICTURE_TAGS = new Set(["image", "figure", "picture"]);

interface ResultBlock {
  text?: string;
  layout_tag?: string;
  reading_order?: number;
}
interface ResultPage {
  page_num?: number;
  blocks?: ResultBlock[];
}
interface ResultDocument {
  filename?: string;
  pages?: ResultPage[];
}
export interface ParseResults {
  job_id?: string;
  status?: string;
  documents?: ResultDocument[];
}

type CallOptions = Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] };

export const MAX_PAGES_PER_SCAN = 4;

/** Submit up to 4 page photos as one Parse job and return its job id. */
export async function startParseJob(pages: PageImage[], language: string, options: CallOptions = {}): Promise<string> {
  if (pages.length === 0) throw new Error("No pages to scan");
  if (pages.length > MAX_PAGES_PER_SCAN) throw new Error(`At most ${MAX_PAGES_PER_SCAN} pages per scan`);

  const form = new FormData();
  for (const page of pages) form.append("file", page.data, page.name);
  form.append("language", language);
  form.append("output_format", "md"); // "markdown" is rejected with 400
  form.append("content_type", "printed");

  const response = await sarvamRequest<{ job_id?: string }>("/doc-ai/v1/job/parse", {
    product: "Document AI",
    form,
    timeoutMs: 60_000,
    retries: 1,
    // Lets a retry reuse the same job instead of starting a second one.
    headers: { "Idempotency-Key": randomUUID() },
    ...options,
  });
  if (!response.job_id) throw new SarvamError("Document AI did not return a job id", null, "Document AI", "/doc-ai/v1/job/parse");
  return response.job_id;
}

export async function getJobStatus(jobId: string, options: CallOptions = {}): Promise<JobStatus> {
  const response = await sarvamRequest<{ status?: string }>(`/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`, {
    product: "Document AI",
    method: "GET",
    timeoutMs: 15_000,
    retries: 2,
    ...options,
  });
  return response.status ?? "unknown";
}

export async function getJobResults(jobId: string, options: CallOptions = {}): Promise<ParseResults> {
  return sarvamRequest<ParseResults>(`/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`, {
    product: "Document AI",
    method: "GET",
    timeoutMs: 30_000,
    retries: 2,
    ...options,
  });
}

export function isTerminal(status: JobStatus): boolean {
  return TERMINAL.has(status);
}

/** Clean one block: tables (HTML) to plain text, Markdown heading marks removed, spaces tidied. */
export function cleanBlockText(raw: string): string {
  return raw
    .replace(/<\/(td|th)>/gi, " ")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** A block that only holds a page number, in any script (12, ७, ১২…). */
function isBarePageNumber(text: string): boolean {
  return /^[\p{Nd}\s.\-–—]+$/u.test(text);
}

/** Turn Parse results into one clean text per page, in reading order, without page furniture. */
export function extractPages(results: ParseResults): ParsedPage[] {
  const pages: ParsedPage[] = [];
  let pageNum = 0;
  for (const document of results.documents ?? []) {
    for (const page of document.pages ?? []) {
      pageNum += 1;
      const text = [...(page.blocks ?? [])]
        .filter((block) => {
          const tag = (block.layout_tag ?? "").toLowerCase();
          return block.text && !FURNITURE_TAGS.has(tag) && !PICTURE_TAGS.has(tag);
        })
        .sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
        .map((block) => cleanBlockText(block.text ?? ""))
        .filter((text) => text.length > 0 && !isBarePageNumber(text))
        .join("\n\n");
      pages.push({ pageNum, fileName: document.filename, text });
    }
  }
  return pages;
}

export type ParseCheck =
  | { done: false; status: JobStatus }
  | { done: true; status: JobStatus; pages: ParsedPage[] };

/** One poll step, used by the app's /api/scan/[jobId] route: status, and the pages once finished. */
export async function checkParseJob(jobId: string, options: CallOptions = {}): Promise<ParseCheck> {
  const status = await getJobStatus(jobId, options);
  if (!isTerminal(status)) return { done: false, status };
  if (status === "failed" || status === "rejected") {
    throw new SarvamError(`Document AI could not read the page (job ${status})`, null, "Document AI", "/doc-ai/v1/job/status");
  }
  const pages = extractPages(await getJobResults(jobId, options));
  if (pages.every((page) => page.text.length === 0)) {
    throw new SarvamError("Document AI found no text on the page", null, "Document AI", "/doc-ai/v1/job/results");
  }
  return { done: true, status, pages };
}

/** Whole flow in one call (scripts and tests): submit, poll until done, return the pages. */
export async function parsePages(
  pages: PageImage[],
  language: string,
  options: CallOptions & { pollIntervalMs?: number; maxWaitMs?: number } = {},
): Promise<{ jobId: string; pages: ParsedPage[]; status: JobStatus }> {
  const { pollIntervalMs = 1500, maxWaitMs = 120_000, ...callOptions } = options;
  const sleep = callOptions.sleepImpl ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const jobId = await startParseJob(pages, language, callOptions);
  const started = Date.now();
  for (;;) {
    const check = await checkParseJob(jobId, callOptions);
    if (check.done) return { jobId, pages: check.pages, status: check.status };
    if (Date.now() - started > maxWaitMs) {
      throw new SarvamError(`Document AI job ${jobId} was still ${check.status} after ${maxWaitMs} ms`, null, "Document AI", "/doc-ai/v1/job/status");
    }
    await sleep(pollIntervalMs);
  }
}
