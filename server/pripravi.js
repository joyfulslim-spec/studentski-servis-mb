/* Priprava baze ob zagonu (npm start, tudi na Renderju):
   1. migracije do zadnje različice,
   2. vzorčni podatki samo, če je baza prazna (ponovni zagon ne pobriše tega, kar so vnesli uporabniki),
   3. račun skrbnika iz ADMIN_EMAIL in ADMIN_GESLO (ustvari ga ali mu nastavi geslo iz okolja). */
const bcrypt = require("bcryptjs");
const db = require("./db");

(async () => {
  const [, ran] = await db.migrate.latest();
  if (ran.length) console.log("Migracije:", ran.map(f => f.split(/[\\/]/).pop()).join(", "));

  const [{ n }] = await db("uporabniki").count({ n: "*" });
  if (Number(n) === 0) { await db.seed.run(); console.log("Baza je bila prazna: vstavljeni so vzorčni podatki."); }

  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase(), geslo = process.env.ADMIN_GESLO || "";
  if (email && geslo.length >= 8) {
    const hash = await bcrypt.hash(geslo, 12), obstaja = await db("uporabniki").where("email", email).first();
    if (obstaja) await db("uporabniki").where("id", obstaja.id).update({ geslo_hash: hash, vloga: "skrbnik" });
    else await db("uporabniki").insert({ email, geslo_hash: hash, vloga: "skrbnik", ime: "Skrbnik", profil: "{}" });
  } else if (email) console.warn("ADMIN_GESLO mora imeti vsaj 8 znakov; račun skrbnika ni nastavljen.");

  await db.destroy();
})().catch(e => { console.error("Priprava baze ni uspela:", e.message); process.exit(1); });
