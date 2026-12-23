# INDmoney Product Pulse

An AI workflow that turns public INDmoney app reviews into two things: a weekly note for the product team, and a clear explanation of the fee customers misunderstand most. After a person approves, it adds both to a Google Doc and creates a Gmail draft.

This is a student project for the NextLeap PM Fellowship, for the same product as [Money Sutra](https://github.com/Suvidas/Indmoney-mf-faq-Assistant). It is not affiliated with INDmoney.

**Live prototype:** https://indmoney-product-pulse.vercel.app

## Deliverables

All of these come from one real run on 23 December 2026, approved by the owner.

| Deliverable | Where |
|---|---|
| Working prototype | https://indmoney-product-pulse.vercel.app |
| Weekly product pulse | [`deliverables/weekly-pulse.md`](deliverables/weekly-pulse.md) |
| Notes entry | [`deliverables/notes-entry.json`](deliverables/notes-entry.json) and the screenshots below |
| Email draft | [`deliverables/email-draft.txt`](deliverables/email-draft.txt) and the screenshots below |
| Reviews CSV | [`data/reviews.csv`](data/reviews.csv) |
| Source list | [Sources](#sources) |

### Entry added to the Google Doc

![Google Doc entry with the top themes and the start of the weekly pulse](deliverables/doc-1.png)
![Google Doc entry with the user quotes, key observation, action ideas and fee issue](deliverables/doc-2.png)
![Google Doc entry with the fee explanation bullets, source links and last checked date](deliverables/doc-3.png)

### Gmail draft, not sent

![Gmail draft with the subject and the top themes](deliverables/email-draft-1.png)
![Gmail draft with the key observation and action ideas](deliverables/email-draft-2.png)
![Gmail draft with the reusable support snippet and official sources](deliverables/email-draft-3.png)

## What it does

1. **Finds themes:** Gemini proposes at most 5 themes, then labels every review. The app counts them, takes the top 3 and picks one real quote from each.
2. **Finds the fee:** it picks the fee that most reviews are confused about.
3. **Writes the weekly pulse:** top themes, quotes, one key observation and 3 action ideas, in at most 250 words.
4. **Writes the fee explanation:** up to 6 neutral bullets from INDmoney's own pages, with 2 official links and a "Last checked" date.
5. **Waits for approval:** only then does it save anything.

**What the app checks before showing the AI's work**

- Every quote must be word for word from a review.
- Every count is made by the app, not by the AI.
- Any number in the text must be in the reviews' facts or on INDmoney's pages.
- A fee is explained only if at least 2 reviews complain about it.

## Where MCP approval happens

In the "Approve before saving" panel. You see exactly what will be saved, tick the actions you want, enter the owner's passcode and press **Approve and save**.

The app then calls two MCP tools, defined in `lib/tools.js`:

| Tool | What it does |
|---|---|
| `append_to_doc` | Adds the entry to the end of a Google Doc |
| `create_email_draft` | Creates a Gmail draft. It is never sent |

The MCP server has no web address of its own, so the tools can't be reached without going through approval (`app/api/approve/route.js`). Visitors without the passcode see a demo that saves nothing.

## The fee issue found in the reviews

**The cost of converting and withdrawing US stocks money.** INDmoney charges $0 for withdrawals, but the bank adds a currency conversion charge. Some reviewers see this as a hidden charge.

In the saved run, 3 of the 339 reviews describe this directly, and a fourth asks for the charge to be shown before a withdrawal. It is a clear point of confusion, but not a large trend.

## How to run

You need Node.js 20.9 or later.

1. Clone this repository and run `npm install`.
2. Copy `.env.example` to `.env.local`. Add a free [Gemini API key](https://aistudio.google.com/apikey) and a passcode of your own.
3. Run `npm run dev` and open http://localhost:3000.
4. Run `npm test` to check the workflow's rules.

To use new reviews, choose **Use another CSV**. It needs the columns `date` (like 2026-12-20), `rating` (1 to 5) and `review`.

### Connect Google

1. Open [script.google.com](https://script.google.com) and create a new project.
2. In **Project Settings**, turn on **Show "appsscript.json" manifest file in editor**.
3. Replace the contents of `Code.gs` and `appsscript.json` with the files in [`google/`](google/).
4. Choose the `setup` function and press **Run**. Google asks for permission to edit your documents, manage Gmail drafts and see your email address. The Gmail permission also allows sending, but this script has no code that sends.
5. The log shows `GOOGLE_SCRIPT_SECRET` and a link to the new document. Treat the secret like a password.
6. Choose **Deploy > New deployment > Web app**. Set it to execute as you, with access for anyone. Copy the web app URL. The secret stops anyone else from using it.
7. Add `GOOGLE_SCRIPT_URL`, `GOOGLE_SCRIPT_SECRET`, `APPROVAL_PASSCODE` and `GEMINI_API_KEY` as environment variables in Vercel, then redeploy.

## Reviews

[`data/reviews.csv`](data/reviews.csv) has 339 public reviews from 30 September to 21 December 2026: 240 from Google Play and 99 from the App Store. Reviewers' names were left out.

## Known limits

- The reviews are a sample of what the stores showed on 23 December 2026, not every review.
- Very long Google Play reviews may be cut short, because the store shortens them.
- The workflow can explain three fees: US stocks conversion and withdrawal, US stocks brokerage, and the charge for selling Indian stocks. Others need official text added to `data/fees.js`.
- Gemini labels the reviews, so a few may be in the wrong theme. The app checks the counting and the quotes, not every label.
- INDmoney's pages were read on 23 December 2026. Fees can change.
- Gemini's free tier has a usage limit and is sometimes overloaded. The app tries four free models, waiting between tries.

## Sources

| Page | Used for |
|---|---|
| [Google Play: INDmoney](https://play.google.com/store/apps/details?id=in.indwealth) | Reviews |
| [App Store: INDmoney](https://apps.apple.com/in/app/id1450178837) | Reviews |
| [INDmoney pricing](https://www.indmoney.com/pricing) | Fees |
| [INR to USD conversion and forex markup](https://www.indmoney.com/learn/us-stocks/inr-to-usd-conversion-and-forex-markup) | Fees |
| [How to withdraw money from a US stocks account](https://www.indmoney.com/blog/us-stocks/how-to-withdraw-money-from-us-stocks-account) | Fees |
| [Fund transfers to the US stocks wallet](https://www.indmoney.com/us-stocks/fund-transfers) | Fees |
