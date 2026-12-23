// Asks Gemini for JSON. Two free models: if the first is busy, the second takes over.
const MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"];

export class BusyError extends Error {}

export async function askGemini(instructions, prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new BusyError("Gemini isn't connected.");
  for (const model of MODELS) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
        }),
        signal: AbortSignal.timeout(45000),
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
  throw new BusyError("Gemini is busy.");
}
