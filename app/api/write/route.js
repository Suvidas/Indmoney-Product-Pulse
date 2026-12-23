import { askGemini, BusyError } from "../../../lib/gemini.js";
import { writeExplainer, writePulse } from "../../../lib/write.js";

export const maxDuration = 120;

export async function POST(request) {
  try {
    const { insights } = await request.json();
    const [pulse, explainer] = await Promise.all([writePulse(insights, askGemini), writeExplainer(insights.fee, askGemini)]);
    return Response.json({ pulse, explainer });
  } catch (error) {
    return Response.json({ error: error.message, busy: error instanceof BusyError }, { status: error instanceof BusyError ? 503 : 422 });
  }
}
