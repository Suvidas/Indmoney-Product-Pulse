import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Workflow from "../components/Workflow.js";
import { SOURCES } from "../data/fees.js";
import { readReviews } from "../lib/csv.js";

const read = (file) => readFileSync(join(process.cwd(), "data", file), "utf8");

export default function Page() {
  const reviews = readReviews(read("reviews.csv"));
  // A real earlier run, so visitors see results straight away and when Gemini is busy.
  const saved = existsSync(join(process.cwd(), "data/saved-run.json")) ? JSON.parse(read("saved-run.json")) : null;
  return <Workflow file={{ count: reviews.length, from: reviews.at(-1).date, to: reviews[0].date }} saved={saved} sources={SOURCES} />;
}
