/* E-pošta. Brez SMTP_URL sporočila le izpiše v konzolo (razvoj, testi). */
const nodemailer = (() => { try { return require("nodemailer"); } catch { return null; } })();
const t = nodemailer && process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;

exports.poslji = async (to, subject, text) => {
  if (!t) { if (process.env.NODE_ENV !== "test") console.log("[e-pošta]", to, "|", subject); return; }
  await t.sendMail({ from: process.env.MAIL_FROM || "Študentski servis Maribor <no-reply@localhost>", to, subject, text });
};
