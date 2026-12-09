/* Šifriranje EMŠO (AES-256-GCM, ključ EMSO_KEY) in preverjanje kontrolne števke. */
const crypto = require("node:crypto");
// 64 šestnajstiških znakov = ključ sam; drugačno besedilo (npr. ključ, ki ga ustvari Render) se zgosti v 32 bajtov
const kljuc = () => { const k = String(process.env.EMSO_KEY); return /^[0-9a-f]{64}$/i.test(k) ? Buffer.from(k, "hex") : crypto.createHash("sha256").update(k).digest(); };

exports.sifriraj = txt => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", kljuc(), iv);
  const enc = Buffer.concat([c.update(txt, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map(b => b.toString("base64")).join(".");
};

exports.desifriraj = s => {
  const [iv, tag, enc] = s.split(".").map(x => Buffer.from(x, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", kljuc(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
};

exports.emsoOk = e => {
  if (!/^\d{13}$/.test(e)) return false;
  const s = [7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((a, w, i) => a + w * Number(e[i]), 0);
  let k = 11 - (s % 11);
  if (k === 11) k = 0;
  return k !== 10 && k === Number(e[12]);
};
