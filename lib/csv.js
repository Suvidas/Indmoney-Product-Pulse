// Reads a reviews CSV: id, source, date, rating, review. Handles quotes, commas and line breaks.
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c === '"' && source[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const PERSONAL = /[\w.+-]+@[\w.-]+\.\w+|\b(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b|\b\d{9,}\b|\b[A-Z]{5}\d{4}[A-Z]\b/g;
const MAX_REVIEWS = 500;

// Returns clean reviews, or throws an Error whose message can be shown to the user.
export function readReviews(text) {
  const [head = [], ...rows] = parseCsv(text);
  const column = Object.fromEntries(head.map((name, i) => [name.trim().toLowerCase(), i]));
  for (const name of ["date", "rating", "review"]) {
    if (!(name in column)) throw new Error(`The CSV needs a "${name}" column.`);
  }
  const reviews = rows
    .map((row, i) => ({
      id: row[column.id]?.trim() || `R${String(i + 1).padStart(3, "0")}`,
      source: row[column.source]?.trim() || "CSV",
      date: row[column.date]?.trim() ?? "",
      rating: Number(row[column.rating]),
      text: (row[column.review] ?? "").replace(/\s+/g, " ").replace(PERSONAL, "[removed]").trim(),
    }))
    .filter((r) => r.text && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.rating >= 1 && r.rating <= 5);
  if (reviews.length < 20) throw new Error("The CSV needs at least 20 reviews with a date like 2026-12-20, a rating from 1 to 5 and some text.");
  return reviews.sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_REVIEWS);
}
