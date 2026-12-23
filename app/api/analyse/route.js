import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { analyse } from "../../../lib/analyse.js";
import { readReviews } from "../../../lib/csv.js";
import { askGemini, BusyError } from "../../../lib/gemini.js";

export const maxDuration = 120;

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body.csv && (typeof body.csv !== "string" || body.csv.length > 1_000_000)) throw new Error("The CSV must be smaller than 1 MB.");
    const reviews = readReviews(body.csv || (await readFile(join(process.cwd(), "data/reviews.csv"), "utf8")));
    const insights = await analyse(reviews, askGemini);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    return Response.json({ ...insights, date: today });
  } catch (error) {
    return Response.json({ error: error.message, busy: error instanceof BusyError }, { status: error instanceof BusyError ? 503 : 422 });
  }
}
