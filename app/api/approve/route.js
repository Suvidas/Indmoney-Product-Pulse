// Nothing is saved unless this route gets the owner's passcode. Without it, visitors get a demo.
import { createHash, timingSafeEqual } from "node:crypto";
import { Email, Entry, runApproved } from "../../../lib/tools.js";

export const maxDuration = 60;

const digest = (text) => createHash("sha256").update(text).digest();
const isOwner = (passcode) => Boolean(process.env.APPROVAL_PASSCODE) && typeof passcode === "string" && timingSafeEqual(digest(passcode), digest(process.env.APPROVAL_PASSCODE));

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const calls = [];
  if (body.entry) calls.push({ name: "append_to_doc", arguments: Entry.safeParse(body.entry).data });
  if (body.email) calls.push({ name: "create_email_draft", arguments: Email.safeParse(body.email).data });
  if (!calls.length || calls.some((call) => !call.arguments)) return Response.json({ error: "Choose at least one action to approve." }, { status: 400 });

  if (!body.passcode) return Response.json({ demo: true, calls: calls.map((call) => call.name) });
  if (!isOwner(body.passcode)) {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // slows down guessing
    return Response.json({ error: "That passcode isn't right. Nothing was saved." }, { status: 403 });
  }
  if (!process.env.GOOGLE_SCRIPT_URL || !process.env.GOOGLE_SCRIPT_SECRET) {
    return Response.json({ error: "Google isn't connected yet. Nothing was saved." }, { status: 503 });
  }
  return Response.json({ results: await runApproved(calls) });
}
