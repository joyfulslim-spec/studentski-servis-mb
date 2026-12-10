/* /api/auth: registracija, prijava, odjava, pozabljeno geslo (FZ-06, FZ-07). */
const router = require("express").Router();
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { prijavi, odjavi } = require("../auth");
const { poslji, obvesti, slDatum } = require("../posta");
const { vUporabnika } = require("../oblika");
const { zasciten } = require("../demo");

const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const str = (v, max = 200) => String(v ?? "").trim().slice(0, max);

// status po včlanitvi velja do 30. 9. naslednjega šolskega leta
const konecSolskegaLeta = () => { const d = new Date(); return `${d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear()}-09-30`; };

router.post("/register", async (req, res) => {
  const b = req.body || {};
  const email = str(b.email).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || String(b.geslo || "").length < 8)
    return res.status(400).json({ napaka: "Neveljaven e-naslov ali prekratko geslo (vsaj 8 znakov)." });
  if (!["student", "podjetje"].includes(b.vloga)) return res.status(400).json({ napaka: "Neveljavna vloga." });
  if (b.vloga === "student" && !str(b.ime)) return res.status(400).json({ napaka: "Ime je obvezno." });
  if (b.vloga === "podjetje" && !str(b.naziv)) return res.status(400).json({ napaka: "Naziv podjetja je obvezen." });
  if (await db("uporabniki").where("email", email).first())
    return res.status(409).json({ napaka: "Račun s tem e-naslovom že obstaja. Prijavi se ali uporabi drug naslov." });

  const dovoljeno = ["naslov", "sola", "trr", "mladoleten", "maticna", "dejavnost", "oseba"];
  const profil = Object.fromEntries(dovoljeno.filter(k => b.profil && b.profil[k] !== undefined).map(k => [k, b.profil[k]]));
  if (b.vloga === "student") {
    profil.clanska = "SS-" + String(100000 + crypto.randomInt(899999)).replace(/(\d{3})(\d{3})/, "$1 $2");
    profil.zasluzki = [];
  }
  const [{ id }] = await db("uporabniki").insert({
    email, geslo_hash: await bcrypt.hash(b.geslo, 12), vloga: b.vloga,
    ime: str(b.ime), priimek: str(b.priimek), tel: str(b.tel, 20), naziv: str(b.naziv), davcna: str(b.davcna, 20),
    status_velja_do: b.vloga === "student" ? konecSolskegaLeta() : null,
    profil: JSON.stringify(profil),
    odobren: b.vloga === "podjetje" ? 0 : 1,      // FZ-16: podjetje odobri skrbnik
  }).returning("id");
  const u = await db("uporabniki").where("id", id).first();
  if (u.vloga === "podjetje") {
    if (process.env.ADMIN_EMAIL) poslji(process.env.ADMIN_EMAIL, "Novo podjetje čaka na odobritev",
      `${u.naziv} (${u.email}) se je vpisalo. Odobri ga na strani Skrbnik.`, { gumb: "Odpri stran Skrbnik", pot: "skrbnik.html" });
    obvesti(u, "Vpis podjetja smo prejeli", `Pozdravljeni,\nprejeli smo vpis podjetja ${u.naziv}. Skrbnik ga pregleda običajno isti delovni dan, o odločitvi vas obvestimo po e-pošti.\nPo odobritvi lahko oddajate oglase za delo.`,
      { gumb: "Moj račun", pot: "moj-racun.html" });
  } else {
    obvesti(u, "Včlanitev je uspešna", `Pozdravljen/a ${u.ime},\nvčlanitev je uspešna. Tvoja članska številka je ${profil.clanska}, status velja do ${slDatum(u.status_velja_do)}.\nZdaj lahko poiščeš delo in se nanj prijaviš.`,
      { gumb: "Poišči delo", pot: "prosta-dela.html" });
  }
  prijavi(res, u);
  res.status(201).json(vUporabnika(u));
});

router.post("/login", async (req, res) => {
  const { email, geslo } = req.body || {};
  const u = await db("uporabniki").where("email", str(email).toLowerCase()).first();
  if (!u || !(await bcrypt.compare(String(geslo || ""), u.geslo_hash)))
    return res.status(401).json({ napaka: "Napačen e-naslov ali geslo." });   // ne izda, ali račun obstaja
  prijavi(res, u);
  res.json(vUporabnika(u));
});

router.post("/logout", (req, res) => { odjavi(res); res.status(204).end(); });

// Odgovor je vedno enak, da ne izda, ali račun obstaja. V bazi je le zgoščen žeton, veljaven 30 minut.
router.post("/pozabljeno", async (req, res) => {
  const u = await db("uporabniki").where("email", str(req.body && req.body.email).toLowerCase()).first();
  const odgovor = { sporocilo: "Če račun obstaja, smo vam poslali povezavo za ponastavitev." };
  if (u) {
    const zeton = crypto.randomBytes(32).toString("hex");
    await db("uporabniki").where("id", u.id).update({ ponastavitev_hash: sha(zeton), ponastavitev_do: Date.now() + 30 * 60e3 });
    const povezava = `${process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || ""}/pozabljeno-geslo.html?zeton=${zeton}`;
    poslji(u.email, "Ponastavitev gesla", "Za tvoj račun je bila zahtevana ponastavitev gesla. Povezava velja 30 minut.\nČe tega nisi zahteval/a, sporočilo prezri – geslo ostane nespremenjeno.",
      { gumb: "Nastavi novo geslo", pot: `pozabljeno-geslo.html?zeton=${zeton}` });
    // Samo za predstavitev brez e-pošte (izrecno vklopljeno z DEMO_RESET_LINK=1): povezavo vrne kar v odgovoru.
    // Nikoli za skrbnika in ne za zaščitene testne račune, sicer bi lahko kdor koli prevzel račun.
    if (process.env.DEMO_RESET_LINK === "1" && u.vloga !== "skrbnik" && !zasciten(u)) odgovor.demoPovezava = povezava;
  }
  res.json(odgovor);
});

router.post("/ponastavi", async (req, res) => {
  const { zeton, geslo } = req.body || {};
  if (String(geslo || "").length < 8) return res.status(400).json({ napaka: "Geslo mora imeti vsaj 8 znakov." });
  const u = await db("uporabniki").where("ponastavitev_hash", sha(String(zeton || "")))
    .andWhere("ponastavitev_do", ">", Date.now()).first();
  if (!u) return res.status(400).json({ napaka: "Povezava je neveljavna ali je potekla. Zahtevaj novo." });
  await db("uporabniki").where("id", u.id).update({ geslo_hash: await bcrypt.hash(geslo, 12),
    ponastavitev_hash: null, ponastavitev_do: null, updated_at: db.fn.now() });
  prijavi(res, u);
  res.json(vUporabnika(u));
});

module.exports = router;
