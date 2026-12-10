/* /api/status: podaljšanje statusa s potrdilom o vpisu (FZ-08).
   Od FZ-16 status postane veljaven šele, ko skrbnik potrdi potrdilo (routes/skrbnik.js).
   Potrdilo je shranjeno v bazi in po odločitvi skrbnika izbrisano. */
const router = require("express").Router();
const multer = require("multer");
const db = require("../db");
const { zahteva } = require("../auth");
const { vUporabnika } = require("../oblika");
const { poslji, obvesti } = require("../posta");

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, ["application/pdf", "image/jpeg", "image/png"].includes(f.mimetype)) });

const zadnjaZahteva = studentId => db("statusi").where("student_id", studentId).orderBy("id", "desc").first();

router.post("/", zahteva("student"), upload.single("potrdilo"), async (req, res) => {
  const leto = String((req.body && req.body.solsko_leto) || "");
  if (!/^\d{4}\/\d{2}$/.test(leto)) return res.status(400).json({ napaka: "Izberi šolsko leto." });
  const z = await zadnjaZahteva(req.user.id);
  if (z && z.stanje === "caka") return res.status(409).json({ napaka: "Tvoja zahteva za podaljšanje že čaka na pregled." });
  const sola = String(req.body.sola || "").trim().slice(0, 200);
  await db("statusi").insert({ student_id: req.user.id, solsko_leto: leto, sola, stanje: "caka",
    datoteka: req.file ? req.file.originalname.slice(0, 200) : null, mime: req.file ? req.file.mimetype : null,
    vsebina: req.file ? req.file.buffer : null });
  const u = await db("uporabniki").where("id", req.user.id).first();
  if (process.env.ADMIN_EMAIL) poslji(process.env.ADMIN_EMAIL, "Novo potrdilo o vpisu čaka na pregled",
    `${u.ime} ${u.priimek || ""} (${u.email}) je oddal potrdilo za šolsko leto ${leto}. Preglej ga na strani Skrbnik.`, { gumb: "Odpri stran Skrbnik", pot: "skrbnik.html" });
  obvesti(u, "Potrdilo o vpisu smo prejeli", `Potrdilo za šolsko leto ${leto} smo prejeli. Skrbnik ga pregleda običajno isti delovni dan. Ko ga potrdi, te obvestimo po e-pošti in lahko naročiš napotnico.`,
    { gumb: "Moj račun", pot: "moj-racun.html" });
  res.status(201).json(vUporabnika(u, await zadnjaZahteva(u.id)));
});

module.exports = Object.assign(router, { zadnjaZahteva });
