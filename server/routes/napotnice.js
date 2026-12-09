/* /api/napotnica: naročilo e-napotnice (FZ-03, FZ-08), potrditev podjetja (FZ-10) in vpis ur (FZ-17). */
const router = require("express").Router();
const crypto = require("node:crypto");
const db = require("../db");
const { zahteva } = require("../auth");
const { sifriraj, emsoOk } = require("../sifra");
const { vUporabnika, lastnik, iso } = require("../oblika");
const { polneNapotnice } = require("../ure");
const { poslji } = require("../posta");

const str = (v, max = 200) => String(v ?? "").trim().slice(0, max);

router.post("/", zahteva("student"), async (req, res) => {
  const b = req.body || {};
  const emso = String(b.emso || "").replace(/\s/g, "");
  if (!emsoOk(emso)) return res.status(400).json({ napaka: "EMŠO ni veljaven (13 števk s pravilno kontrolno števko)." });
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (!vUporabnika(u).status.veljaven) {
    const z = await db("statusi").where("student_id", u.id).orderBy("id", "desc").first();
    if (z && z.stanje === "caka") return res.status(409).json({ napaka: "Tvoje potrdilo o vpisu še čaka na pregled skrbnika. Ko ga potrdi, lahko naročiš napotnico." });
    return res.status(409).json({ napaka: "Status ni veljaven. Najprej podaljšaj status.", preusmeri: "podaljsaj-status.html" });
  }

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
  res.status(201).json(await ena(id));
});

const ena = async id => (await polneNapotnice([await db("napotnice").where("id", id).first()]))[0];

// Napotnica za oglas tega podjetja (vzorčni oglasi pripadajo podjetju z enakim nazivom)
async function mojaNapotnica(req) {
  const n = await db("napotnice").where("id", Number(req.params.id) || 0).first();
  const delo = n && n.delo_id && await db("dela").where("id", n.delo_id).first();
  const u = await db("uporabniki").where("id", req.user.id).first();
  return n && lastnik(delo, u) ? n : null;
}

router.patch("/:id/potrdi", zahteva("podjetje"), async (req, res) => {
  const n = await mojaNapotnica(req);
  if (!n) return res.status(404).json({ napaka: "Napotnica ne obstaja." });
  await db("napotnice").where("id", n.id).update({ status: "Potrjena", updated_at: db.fn.now() });
  const s = await db("uporabniki").where("id", n.student_id).first();
  if (s) await poslji(s.email, "Napotnica je potrjena", `Delodajalec ${n.podjetje} je potrdil napotnico ${n.st}. Z delom lahko začneš.`);
  res.json(await ena(n.id));
});

// FZ-17: podjetje vpiše ure po dnevih na potrjeno napotnico; isti dan se prepiše
router.post("/:id/ure", zahteva("podjetje"), async (req, res) => {
  const n = await mojaNapotnica(req);
  if (!n) return res.status(404).json({ napaka: "Napotnica ne obstaja." });
  if (n.status !== "Potrjena") return res.status(409).json({ napaka: "Ure lahko vpišete šele, ko potrdite napotnico." });
  const datum = String((req.body && req.body.datum) || "");
  const ure = Number(req.body && req.body.ure);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || Number.isNaN(Date.parse(datum)) || datum > iso(new Date()))
    return res.status(400).json({ napaka: "Vpiši veljaven datum, ki ni v prihodnosti." });
  if (!(ure > 0 && ure <= 16)) return res.status(400).json({ napaka: "Ure morajo biti med 0,5 in 16 na dan." });
  const obstaja = await db("ure").where({ napotnica_id: n.id, datum }).first();
  if (obstaja) await db("ure").where("id", obstaja.id).update({ ure, updated_at: db.fn.now() });
  else await db("ure").insert({ napotnica_id: n.id, datum, ure });
  res.status(obstaja ? 200 : 201).json(await ena(n.id));
});

router.delete("/:id/ure/:uraId", zahteva("podjetje"), async (req, res) => {
  const n = await mojaNapotnica(req);
  if (!n) return res.status(404).json({ napaka: "Napotnica ne obstaja." });
  await db("ure").where({ id: Number(req.params.uraId) || 0, napotnica_id: n.id }).del();
  res.json(await ena(n.id));
});

module.exports = router;
