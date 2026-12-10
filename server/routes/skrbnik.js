/* /api/skrbnik: ločen pregled za vlogo »skrbnik« (FZ-16). Drugi uporabniki dobijo 403.
   Skrbnik potrdi ali zavrne potrdila o vpisu, odobri nova podjetja in objavlja novice. */
const router = require("express").Router();
const db = require("../db");
const { zahteva } = require("../auth");
const { poslji, obvesti } = require("../posta");
const { vNovico, sl } = require("../oblika");

router.use(zahteva("skrbnik"));
const str = (v, max = 200) => String(v ?? "").trim().slice(0, max);
const ime = u => u.vloga === "podjetje" ? u.naziv : `${u.ime || ""} ${u.priimek || ""}`.trim();

router.get("/pregled", async (req, res) => {
  const statusi = await db("statusi as s").join("uporabniki as u", "u.id", "s.student_id").where("s.stanje", "caka")
    .orderBy("s.id").select("s.id", "s.solsko_leto", "s.sola", "s.datoteka", "s.mime", "s.created_at", "u.ime", "u.priimek", "u.email", "u.profil");
  const podjetja = await db("uporabniki").where({ vloga: "podjetje", odobren: 0 }).orderBy("id");
  const stevilo = async t => Number((await db(t).count({ n: "*" }).first()).n);
  res.json({
    statusi: statusi.map(s => ({ id: s.id, leto: s.solsko_leto, sola: s.sola, datoteka: s.datoteka, imaDatoteko: !!s.mime,
      datum: sl(s.created_at), student: `${s.ime || ""} ${s.priimek || ""}`.trim(), email: s.email,
      clanska: (JSON.parse(s.profil || "{}").clanska) || "" })),
    podjetja: podjetja.map(p => { const pr = JSON.parse(p.profil || "{}");
      return { id: p.id, naziv: p.naziv, davcna: p.davcna, email: p.email, tel: p.tel, oseba: pr.oseba || "", naslov: pr.naslov || "", dejavnost: pr.dejavnost || "", datum: sl(p.created_at) }; }),
    novice: (await db("novice").orderBy("id", "desc")).map(vNovico),
    stevilke: { uporabniki: await stevilo("uporabniki"), dela: await stevilo("dela"), prijave: await stevilo("prijave"), napotnice: await stevilo("napotnice") },
  });
});

// Ogled potrdila (samo skrbnik; v brskalniku se odpre PDF ali slika)
router.get("/statusi/:id/potrdilo", async (req, res) => {
  const s = await db("statusi").where("id", Number(req.params.id) || 0).first();
  if (!s || !s.vsebina) return res.status(404).json({ napaka: "Potrdilo ni na voljo." });
  res.type(s.mime).set("Content-Disposition", "inline").set("Cache-Control", "no-store").send(Buffer.from(s.vsebina));
});

router.patch("/statusi/:id", async (req, res) => {
  const s = await db("statusi").where("id", Number(req.params.id) || 0).first();
  if (!s || s.stanje !== "caka") return res.status(404).json({ napaka: "Zahteva ne obstaja ali je že rešena." });
  const potrdi = req.body && req.body.odlocitev === "potrdi";
  const razlog = str(req.body && req.body.razlog, 300);
  if (!potrdi && !razlog) return res.status(400).json({ napaka: "Vpiši razlog zavrnitve, da ga študent razume." });
  const u = await db("uporabniki").where("id", s.student_id).first();
  // vsebina potrdila se po odločitvi izbriše (NFZ-05)
  await db("statusi").where("id", s.id).update({ stanje: potrdi ? "potrjen" : "zavrnjen", razlog: potrdi ? null : razlog,
    pregledal_id: req.user.id, vsebina: null, updated_at: db.fn.now() });
  if (potrdi) {
    const profil = JSON.parse(u.profil || "{}"); if (s.sola) profil.sola = s.sola;
    await db("uporabniki").where("id", u.id).update({ status_velja_do: `${Number(s.solsko_leto.slice(0, 4)) + 1}-09-30`,
      profil: JSON.stringify(profil), updated_at: db.fn.now() });
    obvesti(u, "Status je podaljšan", `Tvoj status za šolsko leto ${s.solsko_leto} je potrjen. Zdaj lahko naročiš napotnico.`, { gumb: "Naroči napotnico", pot: "napotnica.html" });
  } else {
    obvesti(u, "Potrdilo o vpisu ni ustrezno", `Podaljšanja statusa nismo mogli potrditi: ${razlog}\nNaloži novo potrdilo o vpisu.`, { gumb: "Naloži novo potrdilo", pot: "podaljsaj-status.html" });
  }
  res.json({ ok: true });
});

router.patch("/podjetja/:id", async (req, res) => {
  const p = await db("uporabniki").where({ id: Number(req.params.id) || 0, vloga: "podjetje" }).first();
  if (!p) return res.status(404).json({ napaka: "Podjetje ne obstaja." });
  if (req.body && req.body.odobren === false) {
    await db("uporabniki").where("id", p.id).del();
    poslji(p.email, "Vpis podjetja ni odobren", "Vašega vpisa ne moremo odobriti. Za pojasnila nas pokličite na 02 229 90 20.");
  } else {
    await db("uporabniki").where("id", p.id).update({ odobren: 1, updated_at: db.fn.now() });
    obvesti(p, "Vpis podjetja je odobren", "Vaš račun je odobren. Zdaj lahko oddajate oglase za delo.", { gumb: "Oddaj oglas", pot: "oddaja-oglasa.html" });
  }
  res.json({ ok: true });
});

router.post("/novice", async (req, res) => {
  const b = req.body || {};
  if (!str(b.naslov) || !str(b.povzetek, 1000)) return res.status(400).json({ napaka: "Naslov in besedilo novice sta obvezna." });
  const [{ id }] = await db("novice").insert({ naslov: str(b.naslov), kat: str(b.kat, 60) || "Obvestilo",
    povzetek: str(b.povzetek, 1000), datum: sl(new Date()) }).returning("id");
  res.status(201).json(vNovico(await db("novice").where("id", id).first()));
});

router.delete("/novice/:id", async (req, res) => {
  await db("novice").where("id", Number(req.params.id) || 0).del();
  res.status(204).end();
});

module.exports = router;
