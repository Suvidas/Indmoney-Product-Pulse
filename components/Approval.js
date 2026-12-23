"use client";

import { useState } from "react";
import { buildEmail, buildEntry } from "../lib/write.js";

const ACTIONS = {
  append_to_doc: { label: "Add to the Google Doc log", done: "Added to the document", open: "Open the document" },
  create_email_draft: { label: "Create a Gmail draft (not sent)", done: "Draft created, not sent", open: "Open Gmail drafts" },
};

// The approval step. The owner sees exactly what will be saved, ticks the actions and approves with a passcode.
export default function Approval({ run }) {
  const entry = buildEntry(run.insights, run.pulse, run.explainer);
  const email = buildEmail(entry);
  const [chosen, setChosen] = useState({ append_to_doc: true, create_email_draft: true });
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const preview = { append_to_doc: JSON.stringify(entry, null, 2), create_email_draft: `Subject: ${email.subject}\n\n${email.body}` };

  async function approve(event) {
    event.preventDefault();
    setBusy(true);
    setOutcome(null);
    try {
      const response = await fetch("/api/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode, entry: chosen.append_to_doc ? entry : undefined, email: chosen.create_email_draft ? email : undefined }),
      });
      setOutcome(await response.json());
    } catch {
      setOutcome({ error: "The approval didn't go through. Check your connection. Look in the document and your drafts before trying again." });
    }
    setPasscode("");
    setBusy(false);
  }

  return (
    <form className="slip" onSubmit={approve}>
      <h2>Approve before saving</h2>
      <p>Check what will be saved, then choose what to approve.</p>
      {Object.entries(ACTIONS).map(([name, action]) => (
        <div className="action" key={name}>
          <label><input type="checkbox" checked={chosen[name]} onChange={(e) => setChosen({ ...chosen, [name]: e.target.checked })} />{action.label}</label>
          <details><summary>See exactly what is saved</summary><pre tabIndex={0}>{preview[name]}</pre></details>
        </div>
      ))}
      <label className="passcode">Owner passcode<input type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} autoComplete="off" /></label>
      <p className="soft">Visiting? Leave the passcode empty to see how approval works. Nothing will be saved.</p>
      <button type="submit" className="approve" disabled={busy || !Object.values(chosen).some(Boolean)}>{busy ? "Saving…" : passcode ? "Approve and save" : "Try approval (demo)"}</button>
      <div role="status">{outcome && <Outcome outcome={outcome} />}</div>
    </form>
  );
}

function Outcome({ outcome }) {
  if (outcome.error) return <p className="error">{outcome.error}</p>;
  if (outcome.demo) return <p className="demo">Demo only, nothing was saved. With the owner's passcode, this would now: {outcome.calls.map((name) => ACTIONS[name].label.replace(/^./, (c) => c.toLowerCase())).join(" and ")}.</p>;
  return (
    <ul className="results">
      {outcome.results.map((r) => (
        <li key={r.name} className={r.ok ? "ok" : "error"}>
          {r.ok ? <>{ACTIONS[r.name].done}. <a href={r.url} target="_blank" rel="noreferrer">{ACTIONS[r.name].open}</a></> : `${ACTIONS[r.name].label}: ${r.error}`}
        </li>
      ))}
    </ul>
  );
}
