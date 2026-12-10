/* Integracijski testi API (Supertest) na bazi SQLite v pomnilniku. Testni primeri iz dokumentacije, pogl. 9.3. */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-skrivnost";
process.env.ADMIN_EMAIL = "skrbnik@test.si";
process.env.ADMIN_GESLO = "Skrbnik123";
process.env.EMSO_KEY = "0".repeat(64);
// npm run test:pg nastavi TEST_DATABASE_URL (začasni PostgreSQL), sicer SQLite v pomnilniku
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else { process.env.DB_FILE = ":memory:"; delete process.env.DATABASE_URL; }

const request = require("supertest");
const app = require("../../server/app.js");
const db = require("../../server/db.js");

const STUDENT = { email: "luka.novak@student.um.si", geslo: "Student123" };
const PODJETJE = { email: "kavarna@lent-primer.si", geslo: "Podjetje123" };
const EMSO = "0101005500002";        // izmišljen, s pravilno kontrolno števko

const SKRBNIK = { email: "skrbnik@test.si", geslo: "Skrbnik123" };
const PDF = Buffer.from("%PDF-1.4\n% testno potrdilo\n");

const student = request.agent(app);   // agent si zapomni piškotek seje
const podjetje = request.agent(app);
const skrbnik = request.agent(app);

beforeAll(async () => { await db.migrate.latest(); await db.seed.run(); });
afterAll(() => db.destroy());

describe("iskanje del (FZ-01, FZ-02)", () => {
  it("vrne seznam aktivnih del", async () => {
    const r = await request(app).get("/api/dela").expect(200);
    expect(r.body.length).toBeGreaterThan(5);
  });
  it("TP-02: išče po delnem nizu", async () => {
    const r = await request(app).get("/api/dela?q=strež").expect(200);
    expect(r.body.length).toBeGreaterThan(0);
    expect(r.body.every(d => /strež/i.test(d.naziv + d.podjetje))).toBe(true);
  });
  it("TP-01: filtrira po urni postavki", async () => {
    const r = await request(app).get("/api/dela?min_postavka=10").expect(200);
    expect(r.body.every(d => d.urna >= 10)).toBe(true);
  });
  it("neobstoječe delo → 404", async () => {
    await request(app).get("/api/dela/999999").expect(404);
  });
});

describe("računi (FZ-07)", () => {
  it("napačno geslo → 401 brez razkritja, ali račun obstaja", async () => {
    const a = await request(app).post("/api/auth/login").send({ ...STUDENT, geslo: "narobe" }).expect(401);
    const b = await request(app).post("/api/auth/login").send({ email: "ni@primer.si", geslo: "narobe" }).expect(401);
    expect(a.body.napaka).toBe(b.body.napaka);
  });
  it("registracija, podvojen e-naslov → 409", async () => {
    const nov = { email: "nova@primer.si", geslo: "Geslo1234", vloga: "student", ime: "Nova", priimek: "Testna" };
    const r = await request(app).post("/api/auth/register").send(nov).expect(201);
    expect(r.body.status.veljaven).toBe(true);
    await request(app).post("/api/auth/register").send(nov).expect(409);
  });
  it("geslo je v bazi zgoščeno z bcrypt", async () => {
    const u = await db("uporabniki").where("email", STUDENT.email).first();
    expect(u.geslo_hash).toMatch(/^\$2[aby]\$/);
  });
  it("stanje brez prijave nima osebnih podatkov", async () => {
    const r = await request(app).get("/api/stanje").expect(200);
    expect(r.body.jaz).toBeNull();
    expect(r.body.prijave).toEqual([]);
  });
});

describe("tok: prijava na delo → izbira → napotnica (FZ-05, FZ-10, FZ-08, FZ-03)", () => {
  let prijavaId, napotnicaId;
  it("brez prijave v račun → 401", async () => {
    await request(app).post("/api/prijava").send({ delo_id: 2611, soglasje: true }).expect(401);
  });
  it("TP-06: brez soglasja → 400, s soglasjem → 201, drugič → 409", async () => {
    await student.post("/api/auth/login").send(STUDENT).expect(200);
    await student.post("/api/prijava").send({ delo_id: 2611 }).expect(400);
    const r = await student.post("/api/prijava").send({ delo_id: 2611, soglasje: true, sporocilo: "Lahko začnem takoj." }).expect(201);
    prijavaId = r.body.id;
    expect(r.body.status).toBe("Oddana");
    await student.post("/api/prijava").send({ delo_id: 2611, soglasje: true }).expect(409);
  });
  it("podjetje vidi prijavo in jo sprejme; študent ne more odločati", async () => {
    await podjetje.post("/api/auth/login").send(PODJETJE).expect(200);
    const s = await podjetje.get("/api/stanje").expect(200);
    expect(s.body.prijave.some(p => p.id === prijavaId)).toBe(true);
    await student.patch(`/api/prijava/${prijavaId}`).send({ status: "Zavrnjena" }).expect(403);
    const r = await podjetje.patch(`/api/prijava/${prijavaId}`).send({ status: "Sprejeta" }).expect(200);
    expect(r.body.status).toBe("Sprejeta");
  });
  it("FZ-08: s poteklim statusom napotnice ni mogoče naročiti", async () => {
    const r = await student.post("/api/napotnica").send({ delo_id: 2611, emso: EMSO }).expect(409);
    expect(r.body.preusmeri).toBe("podaljsaj-status.html");
  });
  let zahtevaId;
  it("FZ-16: podaljšan status čaka na skrbnika, napotnica še ni mogoča", async () => {
    const r = await student.post("/api/status").field("solsko_leto", "2026/27").field("sola", "FERI")
      .attach("potrdilo", PDF, { filename: "potrdilo.pdf", contentType: "application/pdf" }).expect(201);
    expect(r.body.status.veljaven).toBe(false);
    expect(r.body.status.preverjanje).toMatchObject({ leto: "2026/27", stanje: "caka" });
    await student.post("/api/status").field("solsko_leto", "2026/27").expect(409);     // druga zahteva ne
    await student.post("/api/napotnica").send({ delo_id: 2611, emso: EMSO }).expect(409);
  });
  it("FZ-16: do pregleda skrbnika nimata dostopa študent in podjetje", async () => {
    await student.get("/api/skrbnik/pregled").expect(403);
    await podjetje.get("/api/skrbnik/pregled").expect(403);
    await request(app).get("/api/skrbnik/pregled").expect(401);
  });
  it("FZ-16: skrbnik vidi potrdilo, zavrnitev brez razloga → 400, potrditev podaljša status", async () => {
    await skrbnik.post("/api/auth/login").send(SKRBNIK).expect(200);
    const p = await skrbnik.get("/api/skrbnik/pregled").expect(200);
    const z = p.body.statusi.find(s => s.email === STUDENT.email);
    expect(z).toMatchObject({ leto: "2026/27", imaDatoteko: true });
    zahtevaId = z.id;
    const f = await skrbnik.get(`/api/skrbnik/statusi/${zahtevaId}/potrdilo`).buffer(true).expect(200);
    expect(f.headers["content-type"]).toContain("application/pdf");
    await skrbnik.patch(`/api/skrbnik/statusi/${zahtevaId}`).send({ odlocitev: "zavrni" }).expect(400);
    await skrbnik.patch(`/api/skrbnik/statusi/${zahtevaId}`).send({ odlocitev: "potrdi" }).expect(200);
    const s = await student.get("/api/stanje").expect(200);
    expect(s.body.jaz.status).toMatchObject({ veljaven: true, do: "30. 9. 2027", preverjanje: null });
  });
  it("po odločitvi se potrdilo izbriše (NFZ-05)", async () => {
    const z = await db("statusi").where("id", zahtevaId).first();
    expect(z.vsebina).toBeNull();
    await skrbnik.get(`/api/skrbnik/statusi/${zahtevaId}/potrdilo`).expect(404);
  });
  it("TP-03: neveljaven EMŠO → 400, veljaven → 201", async () => {
    await student.post("/api/napotnica").send({ delo_id: 2611, emso: "0101005500003" }).expect(400);
    const r = await student.post("/api/napotnica").send({ delo_id: 2611, emso: EMSO }).expect(201);
    expect(r.body.st).toMatch(/^EN-\d{4}-\d{5}$/);
    expect(r.body.status).toBe("V obdelavi");
    napotnicaId = r.body.id;
  });
  it("EMŠO je v bazi šifriran", async () => {
    const u = await db("uporabniki").where("email", STUDENT.email).first();
    expect(u.emso_sifriran).toBeTruthy();
    expect(u.emso_sifriran).not.toContain(EMSO);
  });
  it("FZ-17: pred potrditvijo ur ni mogoče vpisati", async () => {
    await podjetje.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2026-12-01", ure: 6 }).expect(409);
  });
  it("podjetje potrdi napotnico", async () => {
    const r = await podjetje.patch(`/api/napotnica/${napotnicaId}/potrdi`).expect(200);
    expect(r.body.status).toBe("Potrjena");
  });
  it("FZ-17: ure po dnevih, izračun bruto in neto, isti dan se prepiše", async () => {
    await student.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2026-12-01", ure: 6 }).expect(403);
    await podjetje.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2099-01-01", ure: 6 }).expect(400);
    await podjetje.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2026-12-01", ure: 20 }).expect(400);
    await podjetje.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2026-12-01", ure: 4 }).expect(201);
    await podjetje.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2026-12-01", ure: 6 }).expect(200);
    const r = await podjetje.post(`/api/napotnica/${napotnicaId}/ure`).send({ datum: "2026-12-02", ure: 4 }).expect(201);
    // delo 2611: 8,20 €/h × 10 h = 82,00 € bruto; prispevki 15,5 % = 12,71 €; neto 69,29 €
    expect(r.body.ure.length).toBe(2);
    expect(r.body.skupajUr).toBe(10);
    expect(r.body.zasluzek).toEqual({ bruto: 82, prispevki: 12.71, neto: 69.29 });
  });
  it("FZ-17: študent vidi ure in zaslužek; podjetje lahko vnos izbriše", async () => {
    const s = await student.get("/api/stanje").expect(200);
    const n = s.body.napotnice.find(x => x.id === napotnicaId);
    expect(n.zasluzek.neto).toBe(69.29);
    const r = await podjetje.delete(`/api/napotnica/${napotnicaId}/ure/${n.ure[1].id}`).expect(200);
    expect(r.body.skupajUr).toBe(6);
  });
});

describe("priljubljena dela (FZ-15)", () => {
  it("študent doda in odstrani delo; seznam ostane po ponovni prijavi", async () => {
    await podjetje.post("/api/priljubljena").send({ delo_id: 2611 }).expect(403);
    await student.post("/api/priljubljena").send({ delo_id: 999999 }).expect(404);
    await student.post("/api/priljubljena").send({ delo_id: 2611 }).expect(201);
    const r = await student.post("/api/priljubljena").send({ delo_id: 2610 }).expect(201);
    expect(r.body).toEqual([2610, 2611]);
    await student.post("/api/priljubljena").send({ delo_id: 2611 }).expect(201);   // brez podvajanja
    await student.post("/api/auth/logout").expect(204);
    await student.post("/api/auth/login").send(STUDENT).expect(200);
    const s = await student.get("/api/stanje").expect(200);
    expect(s.body.priljubljena.sort()).toEqual([2610, 2611]);
    const d = await student.delete("/api/priljubljena/2610").expect(200);
    expect(d.body).toEqual([2611]);
  });
});

describe("skrbnik: podjetja in novice (FZ-16)", () => {
  const novo = request.agent(app);
  it("novo podjetje ne more oddati oglasa, dokler ga skrbnik ne odobri", async () => {
    const r = await novo.post("/api/auth/register").send({ email: "pekarna@primer.si", geslo: "Geslo1234", vloga: "podjetje", naziv: "Pekarna Test" }).expect(201);
    expect(r.body.odobren).toBe(false);
    await novo.post("/api/dela").send({ naziv: "Prodaja kruha", kat: "Delo v trgovini", urna: 8 }).expect(403);
    const p = await skrbnik.get("/api/skrbnik/pregled").expect(200);
    const id = p.body.podjetja.find(x => x.email === "pekarna@primer.si").id;
    await skrbnik.patch(`/api/skrbnik/podjetja/${id}`).send({ odobren: true }).expect(200);
    await novo.post("/api/dela").send({ naziv: "Prodaja kruha", kat: "Delo v trgovini", urna: 8 }).expect(201);
  });
  it("zavrnjeno podjetje je izbrisano", async () => {
    const p = await skrbnik.get("/api/skrbnik/pregled").expect(200);
    const id = p.body.podjetja.find(x => x.email === "novo-podjetje@primer.si").id;
    await skrbnik.patch(`/api/skrbnik/podjetja/${id}`).send({ odobren: false }).expect(200);
    expect(await db("uporabniki").where("id", id).first()).toBeUndefined();
  });
  it("skrbnik objavi in izbriše novico; vidijo jo vsi", async () => {
    await podjetje.post("/api/skrbnik/novice").send({ naslov: "X", povzetek: "Y" }).expect(403);
    await skrbnik.post("/api/skrbnik/novice").send({ naslov: "" }).expect(400);
    const r = await skrbnik.post("/api/skrbnik/novice").send({ naslov: "Decembrski urnik", kat: "Pomembno", povzetek: "Med prazniki smo odprti od 8. do 12. ure." }).expect(201);
    let s = await request(app).get("/api/stanje").expect(200);
    expect(s.body.novice[0].naslov).toBe("Decembrski urnik");
    await skrbnik.delete(`/api/skrbnik/novice/${r.body.id}`).expect(204);
    s = await request(app).get("/api/stanje").expect(200);
    expect(s.body.novice.some(n => n.id === r.body.id)).toBe(false);
  });
});

describe("oglasi podjetja (FZ-09)", () => {
  let id;
  it("študent ne more oddati oglasa", async () => {
    await student.post("/api/dela").send({ naziv: "X", kat: "Strežba", urna: 9 }).expect(403);
  });
  it("podjetje odda, uredi in zaključi oglas", async () => {
    const r = await podjetje.post("/api/dela").send({ naziv: "Pomoč v kuhinji", kat: "Strežba", regija: "Mariborska", kraj: "Maribor", urna: 8.5, cas: "Popoldne", dijaki: true }).expect(201);
    id = r.body.id;
    expect(r.body.podjetje).toBe("Kavarna Lent");
    await podjetje.put(`/api/dela/${id}`).send({ naziv: "Pomoč v kuhinji", kat: "Strežba", urna: 9 }).expect(200);
    await podjetje.patch(`/api/dela/${id}`).send({ aktiven: false }).expect(200);
    const seznam = await request(app).get("/api/dela").expect(200);
    expect(seznam.body.some(d => d.id === id)).toBe(false);
  });
});

describe("pravice po GDPR (FZ-20)", () => {
  it("izvoz vrne profil z EMŠO in prijave", async () => {
    const r = await student.get("/api/me/izvoz").expect(200);
    expect(r.body.profil.email).toBe(STUDENT.email);
    expect(r.body.profil.emso).toBe(EMSO);
    expect(r.body.profil.geslo_hash).toBeUndefined();
    expect(r.body.prijave.length).toBeGreaterThan(0);
  });
  it("v javni predstavitvi testnega računa ni mogoče izbrisati in mu spremeniti gesla", async () => {
    process.env.DEMO_ZASCITA = "1";
    try {
      await student.delete("/api/me").expect(403);
      await student.patch("/api/me").send({ staroGeslo: STUDENT.geslo, novoGeslo: "Drugo12345" }).expect(403);
      const r = await request(app).post("/api/auth/pozabljeno").send({ email: SKRBNIK.email }).expect(200);
      expect(r.body.demoPovezava).toBeUndefined();   // povezave za ponastavitev skrbnika nikoli ne vrne
    } finally { delete process.env.DEMO_ZASCITA; }
  });
  it("izbris računa pobriše tudi prijave in napotnice", async () => {
    const u = await db("uporabniki").where("email", STUDENT.email).first();
    await student.delete("/api/me").expect(204);
    expect(await db("prijave").where("student_id", u.id)).toEqual([]);
    expect(await db("napotnice").where("student_id", u.id)).toEqual([]);
    await student.get("/api/me").expect(401);
  });
});

describe("e-poštna obvestila (FZ-18)", () => {
  const { poslano } = require("../../server/posta.js");
  const NINA = { email: "nina.potrdilo@studentka.si", geslo: "Geslo1234" };
  const nina = request.agent(app);
  const za = (to, zadeva) => poslano.filter(m => m.to === to && m.subject.startsWith(zadeva));
  let prijavaId;

  it("včlanitev pošlje dobrodošlico s člansko številko", async () => {
    await nina.post("/api/auth/register").send({ ...NINA, vloga: "student", ime: "Nina", priimek: "Potrdilo" }).expect(201);
    const [m] = za(NINA.email, "Včlanitev je uspešna");
    expect(m.preskoceno).toBe(false);
    expect(m.text).toMatch(/SS-\d{3} \d{3}/);
    expect(m.html).toContain("To ni uradno sporočilo");
  });
  it("prijava na delo: potrdilo študentu in obvestilo podjetju; vzorčni naslov se preskoči", async () => {
    const r = await nina.post("/api/prijava").send({ delo_id: 2611, soglasje: true }).expect(201);
    prijavaId = r.body.id;
    expect(za(NINA.email, "Prijava na delo je oddana")).toHaveLength(1);
    const p = za(PODJETJE.email, "Nova prijava na oglas").at(-1);
    expect(p.text).toContain("Nina Potrdilo");
    expect(p.preskoceno).toBe(true);           // kavarna@lent-primer.si je vzorčni račun
  });
  it("odločitev podjetja dobi študent z gumbom za napotnico", async () => {
    await podjetje.patch(`/api/prijava/${prijavaId}`).send({ status: "Sprejeta" }).expect(200);
    const [m] = za(NINA.email, "Prijava na delo je sprejeta");
    expect(m.text).toContain("napotnica.html?job=2611");
  });
  it("izklop obvestil v Mojem računu ustavi obvestila, ponastavitev gesla pa še vedno pride", async () => {
    const r = await nina.patch("/api/me").send({ obvestila: false }).expect(200);
    expect(r.body.obvestila).toBe(false);
    const prej = za(NINA.email, "").length;
    await nina.post("/api/status").field("solsko_leto", "2026/27").attach("potrdilo", PDF, { filename: "p.pdf", contentType: "application/pdf" }).expect(201);
    expect(za(NINA.email, "").length).toBe(prej);
    expect(za(SKRBNIK.email, "Novo potrdilo o vpisu")).not.toHaveLength(0);
    await request(app).post("/api/auth/pozabljeno").send({ email: NINA.email }).expect(200);
    expect(za(NINA.email, "Ponastavitev gesla")[0].text).toMatch(/pozabljeno-geslo\.html\?zeton=[0-9a-f]+/);
  });
});

describe("varnost (NFZ-04)", () => {
  it("obrazec, ki ni JSON, je zavrnjen (CSRF)", async () => {
    await request(app).post("/api/auth/login").type("form").send("email=a&geslo=b").expect(415);
  });
  it("varnostne glave so nastavljene", async () => {
    const r = await request(app).get("/").expect(200);
    expect(r.headers["content-security-policy"]).toBeTruthy();
    expect(r.headers["x-powered-by"]).toBeUndefined();
  });
});
