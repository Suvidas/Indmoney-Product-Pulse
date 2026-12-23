// Runs in your own Google account. It can do two things only:
// add an entry to the "INDmoney Product Pulse Log" document, and create a Gmail draft to yourself.
// It never sends email and never reads your inbox.

const DOC_NAME = "INDmoney Product Pulse Log";

// Run this once by hand. It asks for permission, creates the document and prints the secret for Vercel.
function setup() {
  const store = PropertiesService.getScriptProperties();
  if (!store.getProperty("SECRET")) store.setProperty("SECRET", Utilities.getUuid() + Utilities.getUuid());
  if (!store.getProperty("DOC_ID")) store.setProperty("DOC_ID", DocumentApp.create(DOC_NAME).getId());
  Session.getEffectiveUser().getEmail();
  Gmail.Users.getProfile("me");
  console.log("GOOGLE_SCRIPT_SECRET: " + store.getProperty("SECRET"));
  console.log("Document: https://docs.google.com/document/d/" + store.getProperty("DOC_ID") + "/edit");
}

function doPost(event) {
  try {
    const request = JSON.parse(event.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
    if (!secret || request.secret !== secret) return reply({ ok: false, error: "Not allowed." });
    if (request.action === "append_to_doc") return reply(appendToDoc(request.data));
    if (request.action === "create_email_draft") return reply(createEmailDraft(request.data));
    return reply({ ok: false, error: "Unknown action." });
  } catch (error) {
    return reply({ ok: false, error: String(error.message || error) });
  }
}

function appendToDoc(entry) {
  const doc = DocumentApp.openById(PropertiesService.getScriptProperties().getProperty("DOC_ID"));
  const body = doc.getBody();
  const Heading = DocumentApp.ParagraphHeading;
  const field = (name) => body.appendParagraph(name).setHeading(Heading.HEADING3);
  const list = (items) => items.forEach((item) => body.appendListItem(item).setGlyphType(DocumentApp.GlyphType.BULLET));

  body.appendParagraph("Entry: " + entry.date).setHeading(Heading.HEADING1);
  field("top_themes");
  list(entry.top_themes);
  field("weekly_pulse");
  entry.weekly_pulse.split("\n").filter((line) => line.trim()).forEach((line) => body.appendParagraph(line.replace(/^#+ /, "").replace(/\*\*/g, "")).setHeading(Heading.NORMAL));
  field("identified_fee_issue");
  body.appendParagraph(entry.identified_fee_issue).setHeading(Heading.NORMAL);
  field("explanation_bullets");
  list(entry.explanation_bullets);
  field("source_links");
  list(entry.source_links);
  body.appendParagraph("Last checked: " + entry.last_checked).setHeading(Heading.NORMAL);
  body.appendHorizontalRule();
  doc.saveAndClose();
  return { ok: true, url: doc.getUrl() };
}

function createEmailDraft(email) {
  const to = Session.getEffectiveUser().getEmail();
  const encoded = (text) => Utilities.base64Encode(text, Utilities.Charset.UTF_8);
  const message = ["To: " + to, "Subject: =?UTF-8?B?" + encoded(email.subject.replace(/[\r\n]/g, " ")) + "?=", "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", encoded(email.body)].join("\r\n");
  Gmail.Users.Drafts.create({ message: { raw: Utilities.base64EncodeWebSafe(message) } }, "me");
  return { ok: true, url: "https://mail.google.com/mail/u/0/#drafts" };
}

const reply = (data) => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
