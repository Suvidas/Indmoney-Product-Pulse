// Asks Gemini for JSON. The free models are often overloaded, so it switches model and waits between tries.
const SMART = ["gemini-3.6-flash", "gemini-3.8-flash"]; // finding themes and writing
const FAST = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]; // labelling reviews
const WAITS = [0, 1000, 2000, 4000, 8000, 12000]; // before each try, in milliseconds

export class BusyError extends Error {}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function askGemini(instructions, prompt, { fast = false, waits = WAITS } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new BusyError("Gemini isn't connected.");
  const models = fast ? [...FAST, ...SMART] : [...SMART, ...FAST];
  for (const [attempt, pause] of waits.entries()) {
    await wait(pause);
    const model = models[attempt % models.length];
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
        }),
        signal: AbortSignal.timeout(40000),
      });
      if (!response.ok) {
        console.error(model, "returned", response.status);
        continue;
      }
      const data = await response.json();
      return JSON.parse(data.candidates[0].content.parts.map((p) => p.text ?? "").join(""));
    } catch (error) {
      console.error(model, "failed:", error.name);
    }
  }
  throw new BusyError("Gemini is busy. Wait a minute and try again.");
}
