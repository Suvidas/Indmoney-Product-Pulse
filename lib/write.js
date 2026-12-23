// Steps 2 and 3: the weekly pulse for the product team, and the fee explainer for customers.
import { CHECKED, FEES } from "../data/fees.js";

const PULSE = `You write a weekly product note for the INDmoney product team, using ONLY the facts given.
Reply with JSON: {"summaries": ["...", "...", "..."], "observation": "...", "actions": ["...", "...", "..."]}
summaries: one sentence for each of the 3 top themes, in the order given, at most 16 words each.
observation: what is going wrong or trending, at most 35 words. If it mentions the fee issue, say how many reviews mention it and don't overstate a small number. Say a problem is rising or falling only if its two 4-week counts show it.
actions: exactly 3 specific action ideas for the product team, at most 18 words each. One must address the fee issue.
Plain English. Use only numbers from the facts. Don't invent causes, features or results.`;

const EXPLAINER = `You write a fee explanation that INDmoney's support team can send to any customer, using ONLY the official facts given.
Reply with JSON: {"bullets": ["..."]}
4 to 6 bullets, at most 28 words each. Start with who charges the fee and how much. Cover the point customers misunderstand.
Neutral and factual: no apology, no advice, no opinion, no promise, no selling. Copy every number exactly. Don't calculate new numbers.`;

const numbers = (text) => (text.replace(/(\d),(?=\d)/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const onlyKnownNumbers = (texts, facts) => {
  const known = new Set(numbers(facts));
  return texts.every((text) => numbers(text).every((n) => known.has(n)));
};
export const countWords = (text) => text.replace(/[#*>_-]/g, " ").split(/\s+/).filter(Boolean).length;
export const longDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const RISING = /\b(rising|increas|growing|worsen|trending|surg|spik|more and more)/i;
const lines = (value) => (Array.isArray(value) ? value.map((v) => String(v).trim()).filter(Boolean) : []);

// Asks again once if the first reply breaks a rule.
async function ask(ai, instructions, prompt, check) {
  let problem = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await ai(instructions, prompt + (problem ? `\n\nYour last reply was rejected: ${problem} Try again.` : ""));
    problem = check(reply);
    if (!problem) return reply;
  }
  throw new Error(`The AI's text didn't pass the checks: ${problem}`);
}

export async function writePulse(insights, ai) {
  const top = insights.themes.slice(0, 3);
  const facts = [
    `${insights.reviews} public reviews, ${longDate(insights.from)} to ${longDate(insights.to)}. Average rating ${insights.rating}.`,
    ...top.map((t, i) => `Theme ${i + 1}: ${t.name}. ${t.count} reviews, average rating ${t.rating}. Last 4 weeks: ${t.last4Weeks}. The 4 weeks before: ${t.previous4Weeks}. ${t.description}`),
    `Fee issue: ${insights.fee.name}. ${insights.fee.reviews.length} reviews. ${insights.fee.confusion}`,
    ...insights.fee.reviews.map((r) => `Fee review: ${r.text.slice(0, 300)}`),
  ].join("\n");

  let pulse;
  await ask(ai, PULSE, `Facts:\n${facts}`, (reply) => {
    const parts = { summaries: lines(reply.summaries), observation: String(reply.observation ?? "").trim(), actions: lines(reply.actions) };
    if (parts.summaries.length !== 3 || parts.actions.length !== 3 || !parts.observation) return "Give exactly 3 summaries, 1 observation and 3 actions.";
    if (!onlyKnownNumbers([...parts.summaries, parts.observation, ...parts.actions], facts + " 1 2 3 4")) return "It used a number that isn't in the facts.";
    if (RISING.test(parts.observation) && top.every((t) => t.last4Weeks <= t.previous4Weeks)) return "It says problems are rising, but the 4-week counts don't show that.";
    pulse = { ...parts, markdown: pulseMarkdown(insights, parts) };
    pulse.words = countWords(pulse.markdown);
    return pulse.words > 250 ? `The whole note is ${pulse.words} words. It must be 250 or fewer, so write shorter.` : "";
  });
  return pulse;
}

function pulseMarkdown(insights, { summaries, observation, actions }) {
  return `# INDmoney weekly product pulse: ${longDate(insights.to)}

${insights.reviews} public reviews, ${longDate(insights.from)} to ${longDate(insights.to)}. Average rating ${insights.rating}.

## Top themes

${insights.themes.slice(0, 3).map((t, i) => `${i + 1}. **${t.name}** (${t.count} reviews): ${summaries[i]}`).join("\n")}

## What users say

${insights.quotes.map((q) => `- "${q.quote}" (${q.rating}★, ${q.source})`).join("\n")}

## Key observation

${observation}

## Action ideas

${actions.map((a, i) => `${i + 1}. ${a}`).join("\n")}
`;
}

export async function writeExplainer(fee, ai) {
  const { name, facts, links } = FEES[fee.topic];
  const official = facts.map((f) => `- ${f}`).join("\n");
  let bullets;
  await ask(ai, EXPLAINER, `Fee: ${name}\nWhat customers misunderstand: ${fee.confusion}\nOfficial facts:\n${official}`, (reply) => {
    bullets = lines(reply.bullets);
    if (bullets.length < 3 || bullets.length > 6) return "Give 4 to 6 bullets.";
    if (!onlyKnownNumbers(bullets, official)) return "It used a number that isn't in the official facts.";
    if (/\b(sorry|apolog|recommend|you should|best|great|unfortunately|guarantee)/i.test(bullets.join(" "))) return "Keep it neutral: no apology, advice or selling.";
    return "";
  });
  return { title: name, bullets, links, checked: CHECKED };
}

// What gets saved after approval, in the shape the brief asks for.
export function buildEntry(insights, pulse, explainer) {
  return {
    date: insights.date ?? insights.to,
    top_themes: insights.themes.slice(0, 3).map((t) => `${t.name} (${t.count} reviews)`),
    weekly_pulse: pulse.markdown,
    identified_fee_issue: `${insights.fee.name}: ${insights.fee.confusion} (${insights.fee.reviews.length} reviews)`,
    explanation_bullets: explainer.bullets,
    source_links: explainer.links.map((l) => l.url),
    last_checked: explainer.checked,
  };
}

export function buildEmail(entry) {
  return {
    subject: `Weekly Product Pulse + Customer Clarification — ${longDate(entry.date)}`,
    body: `${entry.weekly_pulse.replace(/^#+ /gm, "").replace(/\*\*/g, "").trim()}

--------------------------------
Support snippet, ready to reuse
${entry.identified_fee_issue.split(": ").slice(0, 2).join(": ")}

${entry.explanation_bullets.map((b) => `• ${b}`).join("\n")}

Official sources:
${entry.source_links.join("\n")}
Last checked: ${entry.last_checked}
`,
  };
}
