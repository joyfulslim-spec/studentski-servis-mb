/* E-pošta (FZ-18).
   Pošiljanje: BREVO_API_KEY → HTTP API Brevo (brezplačni Render blokira odhodna vrata SMTP),
   sicer SMTP_URL → nodemailer (lokalno), sicer se sporočilo le izpiše v dnevnik (razvoj, testi).
   Napaka pri pošiljanju nikoli ne podre zahtevka: zapiše se v dnevnik.
   Vzorčni računi in izmišljene domene (.test, example.com …) ne dobijo pošte, ker so naslovi lahko tuji. */
const nodemailer = (() => { try { return require("nodemailer"); } catch { return null; } })();
const { VZORCNI } = require("./demo");

const smtp = nodemailer && process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;
const TEST = process.env.NODE_ENV === "test";

/** V testih se vsako sporočilo (tudi preskočeno) zapiše sem. */
exports.poslano = [];

const izmisljen = email => {
  const e = String(email || "").toLowerCase();
  return VZORCNI.includes(e) || /@([^@]+\.)?(test|example|invalid|localhost)$/.test(e) || /@([^@]+\.)?example\.(com|org|net)$/.test(e);
};

function posiljatelj() {
  const v = process.env.MAIL_FROM || "";
  const m = v.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return { name: (m ? m[1] : "") || "ŠS Maribor – študentski projekt", email: m ? m[2] : v.trim() };
}

const osnova = () => (process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/$/, "");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function html(zadeva, besedilo, gumb, url) {
  const odstavki = besedilo.split("\n").filter(Boolean).map(l => `<p style="margin:0 0 12px;line-height:1.5">${esc(l)}</p>`).join("");
  const btn = gumb && url ? `<p style="margin:20px 0 4px"><a href="${esc(url)}" style="display:inline-block;background:#003263;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${esc(gumb)}</a></p>` : "";
  return `<!doctype html><html lang="sl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#eef3f9;font-family:Arial,Helvetica,sans-serif;color:#142235">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f9;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#003263;padding:18px 24px;color:#ffffff;font-size:18px;font-weight:bold">študentski servis maribor <span style="color:#FFD23F;font-size:12px;font-weight:normal">· študentski projekt</span></td></tr>
<tr><td style="padding:24px 24px 12px"><h1 style="font-size:20px;margin:0 0 16px;color:#003263">${esc(zadeva)}</h1>${odstavki}${btn}</td></tr>
<tr><td style="padding:14px 24px;background:#f6f8fb;color:#5a6a7e;font-size:12px;line-height:1.5">Samodejno sporočilo spletne strani študentskega projekta (${esc(osnova())}). To ni uradno sporočilo Študentskega servisa Maribor. Obvestila izklopiš v Mojem računu.</td></tr>
</table></td></tr></table></body></html>`;
}

async function prekBreva(m) {
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: posiljatelj(), to: [{ email: m.to }], subject: m.subject, textContent: m.text, htmlContent: m.html }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error(`Brevo ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

/**
 * Pošlje sporočilo. Vrne obljubo, ki se nikoli ne zavrne, zato je klicateljem ni treba čakati.
 * o.gumb = besedilo gumba, o.pot = stran na spletni strani (npr. "moj-racun.html").
 */
exports.poslji = (to, subject, text, o = {}) => {
  const url = o.pot ? `${osnova()}/${o.pot}` : null;
  const m = { to: String(to || "").trim().toLowerCase(), subject, text: url ? `${text}\n${o.gumb || "Odpri"}: ${url}` : text,
    html: html(subject, text, o.gumb, url), preskoceno: false };
  if (!m.to) return Promise.resolve();
  m.preskoceno = izmisljen(m.to);
  if (TEST) { exports.poslano.push(m); return Promise.resolve(); }
  if (m.preskoceno) { console.log("[e-pošta] preskočeno (vzorčni naslov):", m.to, "|", subject); return Promise.resolve(); }
  const posiljanje = process.env.BREVO_API_KEY && posiljatelj().email ? prekBreva(m)
    : smtp ? smtp.sendMail({ from: process.env.MAIL_FROM || "Študentski servis Maribor <no-reply@localhost>", to: m.to, subject, text: m.text, html: m.html })
    : (console.log("[e-pošta]", m.to, "|", subject), Promise.resolve());
  return posiljanje.catch(e => console.error("[e-pošta] ni poslano:", m.to, "|", subject, "|", e.message));
};

/** Obvestilo uporabniku iz baze; upošteva izklop obvestil v Mojem računu (profil.obvestila === false). */
exports.obvesti = (u, subject, text, o) => {
  if (!u || !u.email) return Promise.resolve();
  let profil = {};
  try { profil = JSON.parse(u.profil || "{}"); } catch { /* neveljaven profil: pošlji */ }
  if (profil.obvestila === false) return Promise.resolve();
  return exports.poslji(u.email, subject, text, o);
};

/** Datum iz baze (YYYY-MM-DD ali Date) v slovenskem zapisu. */
exports.slDatum = d => {
  const x = d instanceof Date ? d : new Date(String(d).slice(0, 10) + "T12:00:00");
  return isNaN(x) ? "" : `${x.getDate()}. ${x.getMonth() + 1}. ${x.getFullYear()}`;
};
