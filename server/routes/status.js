/* /api/status: podaljšanje statusa s potrdilom o vpisu (FZ-08).
   Potrdilo se shrani v data/potrdila (ni javno dostopno). Zaenkrat se status podaljša takoj;
   ko bo dodan skrbnik (FZ-16), bo stanje »caka«, dokler ga ne potrdi. */
const router = require("express").Router();
const path = require("node:path");
const multer = require("multer");
const db = require("../db");
const { zahteva } = require("../auth");
const { vUporabnika } = require("../oblika");

const SHRAMBA = path.join(__dirname, "..", "..", "data", "potrdila");
const upload = multer({ dest: SHRAMBA, limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, ["application/pdf", "image/jpeg", "image/png"].includes(f.mimetype)) });

router.post("/", zahteva("student"), upload.single("potrdilo"), async (req, res) => {
  const leto = String((req.body && req.body.solsko_leto) || "");
  const m = leto.match(/^(\d{4})\/(\d{2})$/);          // "2026/27"
  if (!m) return res.status(400).json({ napaka: "Izberi šolsko leto." });
  const konec = Number(m[1]) + 1;
  const sola = String(req.body.sola || "").trim().slice(0, 200);
  await db("statusi").insert({ student_id: req.user.id, solsko_leto: leto, sola,
    datoteka: req.file ? req.file.filename : null, mime: req.file ? req.file.mimetype : null });
  const u = await db("uporabniki").where("id", req.user.id).first();
  const profil = JSON.parse(u.profil || "{}"); if (sola) profil.sola = sola;
  await db("uporabniki").where("id", u.id).update({ status_velja_do: `${konec}-09-30`, profil: JSON.stringify(profil), updated_at: db.fn.now() });
  res.status(201).json(vUporabnika(await db("uporabniki").where("id", u.id).first()));
});

module.exports = Object.assign(router, { SHRAMBA });
