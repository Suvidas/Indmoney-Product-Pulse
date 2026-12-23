"use client";

import { useState } from "react";
import { longDate } from "../lib/write.js";
import Approval from "./Approval.js";

const post = async (url, body) => {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({ error: "The server didn't reply. Try again." }));
  if (!response.ok) throw new Error(data.error);
  return data;
};

export default function Workflow({ file, saved, sources }) {
  const [run, setRun] = useState(saved);
  const [isSaved, setIsSaved] = useState(Boolean(saved));
  const [csv, setCsv] = useState(null);
  const [step, setStep] = useState(null);
  const [error, setError] = useState(null);

  async function start() {
    setError(null);
    try {
      setStep("Reading the reviews and grouping them into themes…");
      const insights = await post("/api/analyse", { csv: csv?.text });
      setStep("Writing the weekly pulse and the fee explanation…");
      const written = await post("/api/write", { insights });
      setRun({ insights, ...written });
      setIsSaved(false);
    } catch (problem) {
      setError(`${problem.message} Nothing was changed.`);
    }
    setStep(null);
  }

  async function chooseFile(event) {
    const chosen = event.target.files[0];
    if (chosen) setCsv({ name: chosen.name, text: await chosen.text() });
  }

  return (
    <>
      <header className="top">
        <h1>INDmoney Product Pulse</h1>
        <p>Turns public app reviews into a weekly note for the product team and a fee explanation for customers. Nothing is saved until you approve it.</p>
        <div className="start">
          <button type="button" className="primary" onClick={start} disabled={Boolean(step)}>Analyse reviews</button>
          <p>
            {csv ? csv.name : `${file.count} public reviews, ${longDate(file.from)} to ${longDate(file.to)}`}
            <label className="file">Use another CSV<input type="file" accept=".csv,text/csv" onChange={chooseFile} disabled={Boolean(step)} /></label>
          </p>
        </div>
        <p className="status" role="status">{step ?? (isSaved && run ? `Showing the saved run from ${longDate(run.insights.date)}.` : "")}</p>
        {error && <p className="error" role="alert">{error}</p>}
      </header>

      {run ? (
        <main className="desk">
          <div className="papers">
            <Themes insights={run.insights} />
            <Pulse insights={run.insights} pulse={run.pulse} />
            <Fee fee={run.insights.fee} explainer={run.explainer} />
          </div>
          <Approval key={run.pulse.markdown} run={run} />
        </main>
      ) : (
        <main className="empty">Choose "Analyse reviews" to see the themes, the weekly pulse and the fee explanation here.</main>
      )}

      <footer>
        <p>Student project for the NextLeap PM Fellowship. Not affiliated with INDmoney.</p>
        <ul>{sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul>
      </footer>
    </>
  );
}

function Themes({ insights }) {
  const most = insights.themes[0].count;
  return (
    <section className="paper">
      <h2>What {insights.reviews} reviews are about</h2>
      <p className="soft">Average rating {insights.rating}. {insights.grouped} reviews fit a theme. The rest are general praise or too vague to group.</p>
      <ol className="themes">
        {insights.themes.map((theme, i) => (
          <li key={theme.name} className={i < 3 ? "leading" : ""}>
            <div className="theme-name"><strong>{theme.name}</strong><span>{theme.count} reviews, {theme.rating}★</span></div>
            <div className="bar"><span style={{ width: `${(theme.count / most) * 100}%` }} /></div>
            <p>{theme.description}</p>
            <p className="soft">Last 4 weeks: {theme.last4Weeks}. The 4 weeks before: {theme.previous4Weeks}.</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Pulse({ insights, pulse }) {
  const href = `data:text/markdown;charset=utf-8,${encodeURIComponent(pulse.markdown)}`;
  return (
    <section className="paper">
      <h2>Weekly product pulse</h2>
      <p className="soft">For the product team. {pulse.words} words. <a href={href} download={`weekly-pulse-${insights.date}.md`}>Download as Markdown</a></p>
      <h3>Top themes</h3>
      <ol className="plain">{pulse.summaries.map((text, i) => <li key={text}><strong>{insights.themes[i].name}.</strong> {text}</li>)}</ol>
      <h3>What users say</h3>
      {insights.quotes.map((q) => (
        <blockquote key={q.id}><mark>{q.quote}</mark><footer>{q.rating}★ on {q.source}, {longDate(q.date)}</footer></blockquote>
      ))}
      <h3>Key observation</h3>
      <p>{pulse.observation}</p>
      <h3>Action ideas</h3>
      <ol className="plain">{pulse.actions.map((text) => <li key={text}>{text}</li>)}</ol>
    </section>
  );
}

function Fee({ fee, explainer }) {
  return (
    <section className="paper">
      <h2>The fee people misunderstand</h2>
      <p><strong>{fee.name}.</strong> {fee.confusion}</p>
      <details>
        <summary>See the {fee.reviews.length} reviews behind this</summary>
        {fee.reviews.map((r) => <blockquote key={r.id}>{r.text}<footer>{r.rating}★ on {r.source}, {longDate(r.date)}</footer></blockquote>)}
      </details>
      <h3>Explanation for customers</h3>
      <ul className="plain">{explainer.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
      <p className="soft">
        Official sources: {explainer.links.map((l, i) => <span key={l.url}>{i > 0 && ", "}<a href={l.url} target="_blank" rel="noreferrer">{l.title}</a></span>)}.
        <br />Last checked: {explainer.checked}
      </p>
    </section>
  );
}
