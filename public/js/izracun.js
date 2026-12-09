/* Izračuni zaslužka in stroška – v brskalniku kot window.Izracun, v Node.js prek require() (strežnik, testi).
   Stopnje pridejo iz SS.STOPNJE (js/data.js), da so na enem mestu (NFZ-10). */
(function (root) {
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;

  // bruto, prispevki in neto za študenta
  function zasluzek(urna, ure, stopnje) {
    if (!(urna >= 0) || !(ure >= 0)) throw new RangeError("Urna postavka in ure ne smejo biti negativne.");
    const bruto = r2(urna * ure);
    const prispevki = r2(bruto * stopnje.prispevkiStudent);
    return { bruto, prispevki, neto: r2(bruto - prispevki) };
  }

  // iz želenega neto zneska nazaj na bruto (način »neto« v kalkulatorju)
  function izNeto(neto, stopnje) {
    if (!(neto >= 0)) throw new RangeError("Znesek ne sme biti negativen.");
    const bruto = r2(neto / (1 - stopnje.prispevkiStudent));
    return { bruto, prispevki: r2(bruto - neto), neto: r2(neto) };
  }

  // skupni strošek podjetja za dani bruto znesek
  function strosekPodjetja(bruto, stopnje) {
    if (!(bruto >= 0)) throw new RangeError("Znesek ne sme biti negativen.");
    const dajatve = r2(bruto * stopnje.dajatveDelodajalec);
    return { bruto: r2(bruto), dajatve, skupaj: r2(bruto + dajatve) };
  }

  const api = { zasluzek, izNeto, strosekPodjetja, r2 };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Izracun = api;
})(typeof window !== "undefined" ? window : globalThis);
