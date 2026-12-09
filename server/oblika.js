/* Pretvorba vrstic iz baze v obliko, ki jo pozna public/js/app.js (enaka imena polj kot v prototipu). */

// "30. 9. 2026" -> "2026-09-30"
exports.vIso = sl => {
  const m = String(sl || "").match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};

// datum iz baze (Date, "2026-12-09" ali "2026-12-09 13:50:00") -> "2026-12-09"
const iso = x => {
  if (!x) return null;
  if (x instanceof Date) return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  return String(x).slice(0, 10);
};
exports.iso = iso;
exports.danes = () => iso(new Date());

// -> "9. 12. 2026"
const sl = x => { const i = iso(x); if (!i) return ""; const [y, m, d] = i.split("-"); return `${Number(d)}. ${Number(m)}. ${y}`; };
exports.sl = sl;

const json = (s, privzeto) => { try { return s ? JSON.parse(s) : privzeto; } catch { return privzeto; } };

exports.vDelo = r => ({
  id: r.id, ownerId: r.podjetje_id || undefined, naziv: r.naziv, podjetje: r.podjetje, kat: r.kat, regija: r.regija,
  kraj: r.kraj, urna: Number(r.urna), cas: r.cas, trajanje: r.trajanje, od: r.od, objavljeno: r.objavljeno, img: r.img,
  dijaki: !!r.dijaki, aktiven: !!r.aktiven, opis: r.opis, naloge: json(r.naloge, []), pogoji: json(r.pogoji, []),
});

exports.vPrijavo = r => ({
  id: r.id, jobId: r.delo_id, studentId: r.student_id, ime: r.ime, tel: r.tel, email: r.email,
  sporocilo: r.sporocilo, datum: sl(r.created_at), status: r.status,
});

exports.vNapotnico = r => ({
  id: r.id, st: r.st, studentId: r.student_id, ime: r.ime, jobId: r.delo_id, podjetje: r.podjetje,
  datum: sl(r.created_at), zacetek: r.zacetek, status: r.status,
});

exports.vUporabnika = u => {
  const do_ = iso(u.status_velja_do);
  return {
    ...json(u.profil, {}),
    id: u.id, tip: u.vloga, email: u.email, ime: u.ime, priimek: u.priimek, tel: u.tel, naziv: u.naziv, davcna: u.davcna,
    status: u.vloga === "student" ? { veljaven: !!do_ && do_ >= iso(new Date()), do: do_ ? sl(do_) : "–" } : undefined,
  };
};

// Ali je oglas last tega podjetja? Vzorčni oglasi (brez podjetje_id) pripadajo podjetju z enakim nazivom.
exports.lastnik = (delo, u) => !!delo && !!u && u.vloga === "podjetje" &&
  (delo.podjetje_id === u.id || (delo.podjetje_id == null && delo.podjetje === u.naziv));
