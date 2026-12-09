/* Napotnice z vpisanimi urami in zaslužkom (FZ-17). Zaslužek računa isti modul kot kalkulator na strani. */
const db = require("./db");
const { zasluzek, r2 } = require("../public/js/izracun.js");
const { STOPNJE } = require("./podatki");
const { vNapotnico } = require("./oblika");

async function polneNapotnice(vrstice) {
  if (!vrstice.length) return [];
  const ure = await db("ure").whereIn("napotnica_id", vrstice.map(n => n.id)).orderBy("datum");
  const delaIds = [...new Set(vrstice.map(n => n.delo_id).filter(Boolean))];
  const urne = Object.fromEntries((await db("dela").whereIn("id", delaIds).select("id", "urna")).map(d => [d.id, Number(d.urna)]));
  return vrstice.map(n => {
    const moje = ure.filter(x => x.napotnica_id === n.id).map(x => ({ id: x.id, datum: x.datum, ure: Number(x.ure) }));
    const skupajUr = r2(moje.reduce((s, x) => s + x.ure, 0));
    const urna = urne[n.delo_id] || 0;
    return { ...vNapotnico(n), urna, ure: moje, skupajUr, zasluzek: zasluzek(urna, skupajUr, STOPNJE) };
  });
}

module.exports = { polneNapotnice };
