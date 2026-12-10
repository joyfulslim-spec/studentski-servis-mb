/* /api/stanje (vse, kar stran potrebuje ob nalaganju) in /api/me (profil, izvoz in izbris po GDPR, FZ-20). */
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const db = require("../db");
const { zahteva, odjavi } = require("../auth");
const { desifriraj } = require("../sifra");
const { vDelo, vPrijavo, vUporabnika, vNovico, lastnik } = require("../oblika");
const { polneNapotnice } = require("../ure");
const { zadnjaZahteva } = require("./status");
const { seznam: priljubljena } = require("./priljubljena");
const { zasciten, SPOROCILO } = require("../demo");

// Oglasi, novice ter prijave in napotnice, ki jih sme videti ta uporabnik
async function stanje(user) {
  const dela = await db("dela").orderBy("id", "desc");
  const novice = (await db("novice").orderBy("id", "desc")).map(vNovico);
  const out = { jaz: null, dela: dela.map(vDelo), novice, prijave: [], napotnice: [], priljubljena: [] };
  if (!user) return out;
  const u = await db("uporabniki").where("id", user.id).first();
  if (!u) return out;
  out.jaz = vUporabnika(u, u.vloga === "student" ? await zadnjaZahteva(u.id) : null);
  if (u.vloga === "student") {
    out.prijave = (await db("prijave").where("student_id", u.id).orderBy("id", "desc")).map(vPrijavo);
    out.napotnice = await polneNapotnice(await db("napotnice").where("student_id", u.id).orderBy("id", "desc"));
    out.priljubljena = await priljubljena(u.id);
  } else if (u.vloga === "podjetje") {
    const moji = dela.filter(d => lastnik(d, u)).map(d => d.id);
    if (moji.length) {
      out.prijave = (await db("prijave").whereIn("delo_id", moji).orderBy("id", "desc")).map(vPrijavo);
      out.napotnice = await polneNapotnice(await db("napotnice").whereIn("delo_id", moji).orderBy("id", "desc"));
    }
  }
  return out;
}

router.get("/stanje", async (req, res) => res.json(await stanje(req.user)));

router.get("/me", zahteva(), async (req, res) => {
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!u) return res.status(401).json({ napaka: "Prijava je potrebna." });
  res.json(vUporabnika(u));
});

// Urejanje profila in menjava gesla
router.patch("/me", zahteva(), async (req, res) => {
  const b = req.body || {};
  const u = await db("uporabniki").where("id", req.user.id).first();
  const sprememba = { updated_at: db.fn.now() };
  if (b.novoGeslo) {
    if (zasciten(u)) return res.status(403).json({ napaka: SPOROCILO });
    if (!(await bcrypt.compare(String(b.staroGeslo || ""), u.geslo_hash))) return res.status(400).json({ napaka: "Trenutno geslo ni pravilno." });
    if (String(b.novoGeslo).length < 8) return res.status(400).json({ napaka: "Geslo mora imeti vsaj 8 znakov." });
    sprememba.geslo_hash = await bcrypt.hash(b.novoGeslo, 12);
  }
  for (const k of ["ime", "priimek", "tel"]) if (b[k] !== undefined) sprememba[k] = String(b[k]).trim().slice(0, 100);
  const profil = JSON.parse(u.profil || "{}");
  for (const k of ["sola", "oseba", "naslov"]) if (b[k] !== undefined) profil[k] = String(b[k]).trim().slice(0, 200);
  if (typeof b.obvestila === "boolean") profil.obvestila = b.obvestila;   // FZ-18: izklop obvestil po e-pošti
  sprememba.profil = JSON.stringify(profil);
  await db("uporabniki").where("id", u.id).update(sprememba);
  res.json(vUporabnika(await db("uporabniki").where("id", u.id).first()));
});

// Izvoz vseh podatkov uporabnika (GDPR, člen 20)
router.get("/me/izvoz", zahteva(), async (req, res) => {
  const id = req.user.id;
  const u = await db("uporabniki").where("id", id).first();
  const { geslo_hash, ponastavitev_hash, ponastavitev_do, emso_sifriran, ...profil } = u;
  profil.emso = emso_sifriran ? desifriraj(emso_sifriran) : null;
  profil.profil = JSON.parse(u.profil || "{}");
  res.attachment("moji-podatki.json").json({
    profil,
    prijave: await db("prijave").where("student_id", id),
    napotnice: await polneNapotnice(await db("napotnice").where("student_id", id)),
    statusi: await db("statusi").where("student_id", id).select("solsko_leto", "sola", "stanje", "razlog", "datoteka", "created_at"),
    priljubljena: await priljubljena(id),
    oglasi: await db("dela").where("podjetje_id", id),
    izvozeno: new Date().toISOString(),
  });
});

// Izbris računa (GDPR, člen 17). ON DELETE CASCADE pobriše prijave, napotnice, statuse in oglase.
router.delete("/me", zahteva(), async (req, res) => {
  if (zasciten(await db("uporabniki").where("id", req.user.id).first())) return res.status(403).json({ napaka: SPOROCILO });
  await db("uporabniki").where("id", req.user.id).del();
  odjavi(res);
  res.status(204).end();
});

module.exports = Object.assign(router, { stanje });
