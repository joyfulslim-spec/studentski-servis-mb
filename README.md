# Študentski servis Maribor – prenova spletne strani (različica 2)

Študentski projekt, avtor: Timi Svenšek. To ni uradna stran Študentskega servisa Maribor. Podatki o delih, osebah in urnikih so izmišljeni.

**Javna stran: https://studentski-servis-mb.onrender.com** (brezplačni strežnik po mirovanju potrebuje približno minuto, da se zbudi).

Različica 1.0.0 (oznaka `v1.0.0`, v zgodovini repozitorija) je bila statični prototip s podatki v brskalniku. Različica 2 ima pravi strežnik, bazo in REST API.

## Funkcije
- Iskanje in filtriranje del, prijava na delo, izbira kandidatov (FZ-01 do FZ-10)
- E-napotnica, podaljšanje statusa s potrdilom o vpisu, kalkulatorja zaslužka in stroška
- **Priljubljena dela** (FZ-15): srček na kartici dela, seznam v Mojem računu
- **Skrbnik** (FZ-16): stran `skrbnik.html` (samo vloga skrbnik) – potrdi ali zavrne potrdilo o vpisu, odobri nova podjetja, objavlja novice. Status velja šele po potrditvi skrbnika.
- **Vpis ur** (FZ-17): podjetje vpiše ure po dnevih na potrjeno napotnico, študent vidi ure, bruto in neto
- **SL / EN** (FZ-19): gumb v glavi prevede menije, obrazce in sporočila; izbira se zapomni
- **E-poštna obvestila** (FZ-18): potrdilo ob včlanitvi, prijavi na delo, naročilu napotnice in oddaji potrdila o vpisu; obvestilo ob odločitvi podjetja ali skrbnika; podjetje dobi e-pošto o novi prijavi in napotnici. Izklop v Mojem računu. Pošilja prek Brevo API (`BREVO_API_KEY`, `MAIL_FROM`) ali SMTP (`SMTP_URL`), sicer izpiše v dnevnik. Vzorčni računi pošte ne dobijo.
- GDPR (FZ-20): izvoz podatkov in izbris računa

## Zagon na svojem računalniku
Potrebuješ Node.js 22 ali novejši.

```
npm install
copy .env.example .env      # v .env vpiši JWT_SECRET, EMSO_KEY (64 hex znakov), ADMIN_EMAIL, ADMIN_GESLO
npm run migrate
npm run seed                # testni podatki; ponovno zaženi za vrnitev v začetno stanje
npm run dev                 # http://localhost:3000
```

`npm start` naredi isto kot na spletu: migracije, testni podatki le v prazno bazo, račun skrbnika iz `.env`, zagon strežnika.

Testi: `npm test` (SQLite v pomnilniku), `npx vitest run --coverage` (s pokritostjo, prag 80 % vrstic), `npm run test:pg` (testi API na pravem PostgreSQL 17).

## Objava (Render)
`render.yaml` opiše spletno storitev in brezplačno bazo PostgreSQL. Na render.com: New → Blueprint → ta repozitorij, vpiši `ADMIN_EMAIL` in `ADMIN_GESLO`. `JWT_SECRET` in `EMSO_KEY` Render ustvari sam. `DEMO_ZASCITA=1` prepreči, da bi kdo testnima računoma izbrisal račun ali spremenil geslo.

Za pravo e-pošto: na brevo.com ustvari brezplačen račun (300 sporočil na dan), pod Senders potrdi svoj e-naslov, pod SMTP & API ustvari ključ API. V Renderju (Environment) vpiši `BREVO_API_KEY` in `MAIL_FROM` (potrjen naslov) ter shrani.

## Struktura
- `public/` – 22 strani, `css/`, `img/`, `js/app.js` (logika strani), `js/api.js` (klici strežnika), `js/i18n.js` (angleščina), `js/izracun.js` (izračuni, isti modul v testih), `js/data.js` (šifranti, stopnje)
- `server/` – Express: `app.js`, `auth.js` (JWT v piškotku HttpOnly), `sifra.js` (AES-256-GCM za EMŠO), `pripravi.js` (priprava baze ob zagonu), `routes/` (auth, me, dela, prijave, napotnice, status, priljubljena, skrbnik), `migrations/`, `seeds/`
- `tests/` – `unit/` (izračuni), `api/` (integracijski testi celotne poti), `pg.mjs` (isti testi na PostgreSQL)
- `.github/workflows/ci.yml` – testi ob vsakem pushu
- `docs/` – končna projektna dokumentacija in predstavitev projekta

## Varnost in zasebnost
- Gesla: bcrypt. Seja: JWT v piškotku `HttpOnly`, `SameSite=Strict`, na spletu `Secure`.
- Glave helmet (CSP brez vrstičnih skript), API sprejema le JSON ali datoteke (zaščita pred CSRF).
- EMŠO: preverjena kontrolna števka, shranjen šifriran (AES-256-GCM).
- Potrdilo o vpisu je v bazi samo do odločitve skrbnika, nato se izbriše.
- Stran skrbnika in njen API sta zaprta za druge vloge (403).
- GDPR: Moj račun → »Prenesi moje podatke« (JSON) in »Izbriši račun«.

## Testna računa (izmišljena)
| Vloga | E-pošta | Geslo |
|---|---|---|
| Študent (status je potekel) | luka.novak@student.um.si | Student123 |
| Podjetje (Kavarna Lent, 2 čakajoči prijavi) | kavarna@lent-primer.si | Podjetje123 |

Na strani Prijava ju izpolniš z gumboma »Testni študent« in »Testno podjetje«. Testni EMŠO: `0101004500122`. Račun skrbnika ni javen (nastavi ga `ADMIN_EMAIL` in `ADMIN_GESLO`).

## Celotna pot za preizkus
1. **Študent:** prijava → odpri oglas »Strežba v kavarni ob Lentu« → srček (shrani) → Pošlji prijavo.
2. **Podjetje:** Moj račun → Prijave kandidatov → Sprejmi.
3. **Študent:** Naroči napotnico → strežnik zavrne, ker je status potekel → Podaljšaj status → Uporabi testno potrdilo → Oddaj v pregled.
4. **Skrbnik:** Skrbnik → Potrdila o vpisu → Odpri potrdilo → Potrdi status.
5. **Študent:** Naroči napotnico (zdaj uspe).
6. **Podjetje:** Moj račun → Napotnice → Potrdi → Vpiši ure.
7. **Študent:** Moj račun → Napotnice (ure in neto) in Zaslužek po mesecih.
8. Gumb **EN** v glavi preklopi stran v angleščino.
