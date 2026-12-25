import { NextResponse } from "next/server";
import { checkParseJob } from "@/lib/sarvam/docai";
import type { TraceEntry } from "@/lib/sarvam/client";
import { errorResponse, InputError } from "@/lib/api/responses";

export const runtime = "nodejs";
export const maxDuration = 30;

const JOB_ID = /^[A-Za-z0-9_-]{1,100}$/;

/** GET /api/scan/{jobId}: one poll of the Document AI job. Returns { done, status, pages? }. */
export async function GET(_request: Request, context: { params: Promise<{ jobId: string }> }) {
  const trace: TraceEntry[] = [];
  try {
    const { jobId } = await context.params;
    if (!JOB_ID.test(jobId)) throw new InputError("That scan id doesn't look right.");
    const check = await checkParseJob(jobId, { trace });
    return NextResponse.json({ ...check, trace });
  } catch (error) {
    return errorResponse(error, trace);
  }
}
