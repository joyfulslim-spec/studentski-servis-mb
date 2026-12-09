/* Klici strežnika (različica 2) – nadomestijo »bazo« v localStorage iz prototipa.
   Napake strežnika imajo slovensko sporočilo v e.message. */
window.API = (() => {
  async function klic(pot, metoda = "GET", telo) {
    const opt = { method: metoda, credentials: "same-origin", headers: { Accept: "application/json" } };
    if (telo instanceof FormData) opt.body = telo;                       // nalaganje datoteke
    else if (telo !== undefined) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(telo); }
    let r;
    try { r = await fetch("/api" + pot, opt); }
    catch (e) { throw Object.assign(new Error("Strežnik ni dosegljiv. Preveri povezavo in poskusi znova."), { status: 0 }); }
    const data = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error((data && data.napaka) || "Napaka " + r.status), { status: r.status, data });
    return data;
  }

  return {
    stanje: () => klic("/stanje"),
    prijava: (email, geslo) => klic("/auth/login", "POST", { email, geslo }),
    registracija: podatki => klic("/auth/register", "POST", podatki),
    odjava: () => klic("/auth/logout", "POST"),
    pozabljeno: email => klic("/auth/pozabljeno", "POST", { email }),
    ponastavi: (zeton, geslo) => klic("/auth/ponastavi", "POST", { zeton, geslo }),
    posodobiProfil: podatki => klic("/me", "PATCH", podatki),
    izbrisiRacun: () => klic("/me", "DELETE"),
    oddajOglas: oglas => klic("/dela", "POST", oglas),
    urediOglas: (id, oglas) => klic("/dela/" + id, "PUT", oglas),
    aktivenOglas: (id, aktiven) => klic("/dela/" + id, "PATCH", { aktiven }),
    prijaviNaDelo: podatki => klic("/prijava", "POST", podatki),
    umakniPrijavo: id => klic("/prijava/" + id, "DELETE"),
    odlociPrijavo: (id, status) => klic("/prijava/" + id, "PATCH", { status }),
    narociNapotnico: podatki => klic("/napotnica", "POST", podatki),
    potrdiNapotnico: id => klic("/napotnica/" + id + "/potrdi", "PATCH"),
    podaljsajStatus: formData => klic("/status", "POST", formData),
    // FZ-15 priljubljena dela
    dodajPriljubljeno: deloId => klic("/priljubljena", "POST", { delo_id: deloId }),
    odstraniPriljubljeno: deloId => klic("/priljubljena/" + deloId, "DELETE"),
    // FZ-17 ure na napotnici
    vpisiUre: (napId, datum, ure) => klic("/napotnica/" + napId + "/ure", "POST", { datum, ure }),
    izbrisiUre: (napId, uraId) => klic("/napotnica/" + napId + "/ure/" + uraId, "DELETE"),
    // FZ-16 skrbnik
    skrbnik: {
      pregled: () => klic("/skrbnik/pregled"),
      odlociStatus: (id, odlocitev, razlog) => klic("/skrbnik/statusi/" + id, "PATCH", { odlocitev, razlog }),
      odobriPodjetje: (id, odobren) => klic("/skrbnik/podjetja/" + id, "PATCH", { odobren }),
      objaviNovico: n => klic("/skrbnik/novice", "POST", n),
      izbrisiNovico: id => klic("/skrbnik/novice/" + id, "DELETE"),
    },
  };
})();
