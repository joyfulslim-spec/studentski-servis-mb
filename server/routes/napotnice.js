/* /api/napotnica: naročilo e-napotnice (FZ-03, FZ-08) in potrditev podjetja (FZ-10). */
const router = require("express").Router();
const crypto = require("node:crypto");
const db = require("../db");
const { zahteva } = require("../auth");
const { sifriraj, emsoOk } = require("../sifra");
const { vNapotnico, vUporabnika, lastnik } = require("../oblika");

const str = (v, max = 200) => String(v ?? "").trim().slice(0, max);

router.post("/", zahteva("student"), async (req, res) => {
  const b = req.body || {};
  const emso = String(b.emso || "").replace(/\s/g, "");
  if (!emsoOk(emso)) return res.status(400).json({ napaka: "EMŠO ni veljaven (13 števk s pravilno kontrolno števko)." });
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!vUporabnika(u).status.veljaven)
    return res.status(409).json({ napaka: "Status ni veljaven. Najprej podaljšaj status.", preusmeri: "podaljsaj-status.html" });

  let delo = null, podjetje = "";
  if (b.delo_id) {
    delo = await db("dela").where("id", Number(b.delo_id) || 0).first();
    if (!delo) return res.status(404).json({ napaka: "Delo ne obstaja." });
    podjetje = delo.podjetje;
  } else {
    podjetje = [str(b.podjetje), str(b.naziv)].filter(Boolean).join(" – ");
    if (!podjetje) return res.status(400).json({ napaka: "Izberi delo ali vpiši delodajalca." });
  }
  if (!u.emso_sifriran) await db("uporabniki").where("id", u.id).update({ emso_sifriran: sifriraj(emso) });

  const st = `EN-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
  const [{ id }] = await db("napotnice").insert({ st, student_id: u.id, delo_id: delo ? delo.id : null, podjetje,
    ime: str(b.ime) || `${u.ime} ${u.priimek || ""}`.trim(), zacetek: str(b.zacetek, 20), prevzem: str(b.prevzem, 40) }).returning("id");
  res.status(201).json(vNapotnico(await db("napotnice").where("id", id).first()));
});

router.patch("/:id/potrdi", zahteva("podjetje"), async (req, res) => {
  const n = await db("napotnice").where("id", Number(req.params.id) || 0).first();
  const delo = n && n.delo_id && await db("dela").where("id", n.delo_id).first();
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!n || !lastnik(delo, u)) return res.status(404).json({ napaka: "Napotnica ne obstaja." });
  await db("napotnice").where("id", n.id).update({ status: "Potrjena", updated_at: db.fn.now() });
  res.json(vNapotnico(await db("napotnice").where("id", n.id).first()));
});

module.exports = router;
