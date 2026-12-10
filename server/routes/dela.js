/* /api/dela: iskanje in filtriranje (FZ-01, FZ-02), oddaja in urejanje oglasov (FZ-09). */
const router = require("express").Router();
const db = require("../db");
const { zahteva } = require("../auth");
const { vDelo, lastnik, sl } = require("../oblika");
const { obvesti } = require("../posta");

router.get("/", async (req, res) => {
  const { kategorija, regija, min_postavka, q } = req.query;
  const qb = db("dela").where("aktiven", 1);
  if (kategorija) qb.andWhere("kat", String(kategorija));
  if (regija) qb.andWhere("regija", String(regija));
  if (min_postavka) qb.andWhere("urna", ">=", Number(min_postavka));
  if (q) {
    const s = `%${String(q).toLowerCase()}%`;
    qb.andWhere(b => b.whereRaw("lower(naziv) like ?", [s]).orWhereRaw("lower(podjetje) like ?", [s]));
  }
  res.json((await qb.orderBy("id", "desc")).map(vDelo));
});

router.get("/:id", async (req, res) => {
  const r = await db("dela").where("id", Number(req.params.id) || 0).first();
  if (!r) return res.status(404).json({ napaka: "Delo ne obstaja." });
  res.json(vDelo(r));
});

const IMG = { "Strežba": "strezba.jpg", "Skladiščna dela": "skladisce.jpg", "Proizvodna dela": "skladisce.jpg", "Računalniška dela, informatika": "it.jpg" };
const str = (v, max = 200) => String(v ?? "").trim().slice(0, max);

function preberiOglas(b) {
  const urna = Number(b.urna);
  if (!str(b.naziv) || !str(b.kat) || !(urna > 0) || urna > 200) return null;
  return { naziv: str(b.naziv), kat: str(b.kat), regija: str(b.regija), kraj: str(b.kraj), urna, cas: str(b.cas),
    opis: str(b.opis, 4000), dijaki: b.dijaki ? 1 : 0, img: IMG[str(b.kat)] || "podjetja.jpg",
    pogoji: JSON.stringify([b.dijaki ? "status dijaka ali študenta" : "status študenta"]) };
}

router.post("/", zahteva("podjetje"), async (req, res) => {
  const o = preberiOglas(req.body || {});
  if (!o) return res.status(400).json({ napaka: "Naziv, vrsta dela in urna postavka so obvezni." });
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!Number(u.odobren ?? 1))   // FZ-16: novo podjetje mora najprej odobriti skrbnik
    return res.status(403).json({ napaka: "Vaš račun čaka na odobritev skrbnika. Oglase boste lahko oddali po odobritvi (običajno isti delovni dan)." });
  const [{ id }] = await db("dela").insert({ ...o, podjetje_id: u.id, podjetje: u.naziv, trajanje: "Po dogovoru", od: "takoj",
    objavljeno: sl(new Date()), naloge: "[]" }).returning("id");
  obvesti(u, "Oglas je objavljen", `Oglas »${o.naziv}« je objavljen med prostimi deli. O vsaki novi prijavi kandidata vas obvestimo po e-pošti.`,
    { gumb: "Odpri oglas", pot: `delo.html?id=${id}` });
  res.status(201).json(vDelo(await db("dela").where("id", id).first()));
});

async function mojOglas(req, res) {
  const d = await db("dela").where("id", Number(req.params.id) || 0).first();
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!lastnik(d, u)) { res.status(404).json({ napaka: "Oglas ne obstaja." }); return null; }
  return d;
}

router.put("/:id", zahteva("podjetje"), async (req, res) => {
  const d = await mojOglas(req, res); if (!d) return;
  const o = preberiOglas(req.body || {});
  if (!o) return res.status(400).json({ napaka: "Naziv, vrsta dela in urna postavka so obvezni." });
  await db("dela").where("id", d.id).update({ ...o, updated_at: db.fn.now() });
  res.json(vDelo(await db("dela").where("id", d.id).first()));
});

// zaključi ali ponovno objavi oglas
router.patch("/:id", zahteva("podjetje"), async (req, res) => {
  const d = await mojOglas(req, res); if (!d) return;
  await db("dela").where("id", d.id).update({ aktiven: req.body && req.body.aktiven === false ? 0 : 1, updated_at: db.fn.now() });
  res.json(vDelo(await db("dela").where("id", d.id).first()));
});

module.exports = router;
