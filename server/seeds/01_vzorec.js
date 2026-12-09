/* Vzorčni podatki iz public/js/data.js: oglasi, demo računa (z zgoščenimi gesli), vzorčni prijavi in skrbnik iz .env.
   POZOR: pobriše vse obstoječe podatke. Ne poganjaj na produkcijski bazi s pravimi uporabniki. */
const bcrypt = require("bcryptjs");
const SS = require("../podatki");
const { vIso } = require("../oblika");

exports.seed = async knex => {
  for (const t of ["ure", "priljubljena", "novice", "statusi", "napotnice", "prijave", "dela", "uporabniki"]) await knex(t).del();

  await knex("novice").insert(SS.NEWS.slice().reverse().map(n => ({ naslov: n.naslov, kat: n.kat, povzetek: n.povzetek, datum: n.datum })));

  await knex("dela").insert(SS.JOBS.map(j => ({
    id: j.id, naziv: j.naziv, podjetje: j.podjetje, kat: j.kat, regija: j.regija, kraj: j.kraj,
    urna: j.urna, cas: j.cas, trajanje: j.trajanje, od: j.od, objavljeno: j.objavljeno, img: j.img,
    dijaki: j.dijaki ? 1 : 0, opis: j.opis,
    naloge: JSON.stringify(j.naloge || []), pogoji: JSON.stringify(j.pogoji || []),
  })));

  for (const a of SS.DEMO_ACCOUNTS) {
    const { id, tip, email, geslo, ime, priimek, tel, naziv, davcna, status, ...profil } = a;
    await knex("uporabniki").insert({
      email: email.toLowerCase(), geslo_hash: await bcrypt.hash(geslo, 10), vloga: tip,
      ime, priimek, tel, naziv, davcna,
      status_velja_do: status ? vIso(status.do) : null,
      profil: JSON.stringify(profil),
    });
  }
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_GESLO)
    await knex("uporabniki").insert({ email: process.env.ADMIN_EMAIL.toLowerCase(),
      geslo_hash: await bcrypt.hash(process.env.ADMIN_GESLO, 12), vloga: "skrbnik", ime: "Skrbnik", profil: "{}" });

  await knex("prijave").insert(SS.DEMO_APPLICATIONS.map(a => ({
    delo_id: a.jobId, ime: a.ime, tel: a.tel, email: a.email, sporocilo: a.sporocilo, status: a.status,
    created_at: `${vIso(a.datum)} 12:00:00`, updated_at: `${vIso(a.datum)} 12:00:00`,
  })));

  if (knex.client.config.client === "pg")   // PostgreSQL: števec id nadaljuj za vnesenimi oglasi
    await knex.raw("SELECT setval(pg_get_serial_sequence('dela','id'), (SELECT MAX(id) FROM dela))");

  // Primer za FZ-16: podjetje, ki čaka na odobritev skrbnika (za predstavitev)
  await knex("uporabniki").insert({ email: "novo-podjetje@primer.si", geslo_hash: await bcrypt.hash("Podjetje123", 10),
    vloga: "podjetje", naziv: "Pekarna Tabor", davcna: "SI12345678", tel: "022345678", odobren: 0,
    profil: JSON.stringify({ oseba: "Nina Kos", naslov: "Ulica Pohorskega bataljona 1, Maribor", dejavnost: "Pekarstvo" }) });
};
