/* /api/priljubljena: študent shrani ali odstrani delo med priljubljena (FZ-15). Seznam pride z /api/stanje. */
const router = require("express").Router();
const db = require("../db");
const { zahteva } = require("../auth");

router.use(zahteva("student"));
const seznam = async id => (await db("priljubljena").where("student_id", id).orderBy("id", "desc")).map(p => p.delo_id);

router.post("/", async (req, res) => {
  const delo = await db("dela").where("id", Number(req.body && req.body.delo_id) || 0).first();
  if (!delo) return res.status(404).json({ napaka: "Delo ne obstaja." });
  if (!(await db("priljubljena").where({ student_id: req.user.id, delo_id: delo.id }).first()))
    await db("priljubljena").insert({ student_id: req.user.id, delo_id: delo.id });
  res.status(201).json(await seznam(req.user.id));
});

router.delete("/:deloId", async (req, res) => {
  await db("priljubljena").where({ student_id: req.user.id, delo_id: Number(req.params.deloId) || 0 }).del();
  res.json(await seznam(req.user.id));
});

module.exports = Object.assign(router, { seznam });
