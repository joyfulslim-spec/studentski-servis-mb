/* /api/prijava: prijava na delo (FZ-05), umik, odločitev podjetja (FZ-10). */
const router = require("express").Router();
const db = require("../db");
const { zahteva } = require("../auth");
const { vPrijavo, lastnik } = require("../oblika");
const { poslji } = require("../posta");

const str = (v, max = 200) => String(v ?? "").trim().slice(0, max);

router.post("/", zahteva("student"), async (req, res) => {
  const b = req.body || {};
  if (b.soglasje !== true) return res.status(400).json({ napaka: "Soglasje za posredovanje podatkov je obvezno." });
  const delo = await db("dela").where({ id: Number(b.delo_id) || 0, aktiven: 1 }).first();
  if (!delo) return res.status(404).json({ napaka: "Delo ne obstaja ali je oglas zaključen." });
  const u = await db("uporabniki").where("id", req.user.id).first();
  try {
    const [{ id }] = await db("prijave").insert({ delo_id: delo.id, student_id: u.id,
      ime: str(b.ime) || `${u.ime} ${u.priimek || ""}`.trim(), tel: str(b.tel, 20) || u.tel, email: str(b.email) || u.email,
      sporocilo: str(b.sporocilo, 1000) }).returning("id");
    res.status(201).json(vPrijavo(await db("prijave").where("id", id).first()));
  } catch (e) {
    if (/unique/i.test(e.message)) return res.status(409).json({ napaka: "Na to delo si se že prijavil." });
    throw e;
  }
});

// študent umakne prijavo, dokler podjetje še ni odločilo
router.delete("/:id", zahteva("student"), async (req, res) => {
  const n = await db("prijave").where({ id: Number(req.params.id) || 0, student_id: req.user.id, status: "Oddana" }).del();
  n ? res.status(204).end() : res.status(404).json({ napaka: "Prijave ni mogoče umakniti." });
});

router.patch("/:id", zahteva("podjetje"), async (req, res) => {
  const { status } = req.body || {};
  if (!["Sprejeta", "Zavrnjena"].includes(status)) return res.status(400).json({ napaka: "Neveljavno stanje." });
  const p = await db("prijave").where("id", Number(req.params.id) || 0).first();
  const delo = p && await db("dela").where("id", p.delo_id).first();
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!p || !lastnik(delo, u)) return res.status(404).json({ napaka: "Prijava ne obstaja." });
  await db("prijave").where("id", p.id).update({ status, updated_at: db.fn.now() });
  if (p.email) poslji(p.email, `Prijava na delo: ${status.toLowerCase()}`,
    `Vaša prijava na delo »${delo.naziv}« je ${status.toLowerCase()}.`).catch(console.error);   // FZ-18
  res.json(vPrijavo(await db("prijave").where("id", p.id).first()));
});

module.exports = router;
