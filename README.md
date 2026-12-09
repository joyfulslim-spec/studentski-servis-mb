# Študentski servis Maribor – prenova spletne strani (različica 2)

Študentski projekt, avtor: Timi Svenšek. To ni uradna stran Študentskega servisa Maribor. Podatki o delih, osebah in urnikih so izmišljeni.

Različica 1.0.0 (oznaka `v1.0.0`) je bila statični prototip s podatki v brskalniku. Različica 2 ima pravi strežnik, bazo in REST API.

## Zagon
Potrebuješ Node.js 22 ali novejši.

```
npm install
copy .env.example .env      # nato v .env vpiši JWT_SECRET in EMSO_KEY (64 hex znakov)
npm run migrate
npm run seed                # testni podatki; ponovno zaženi za vrnitev v začetno stanje
npm run dev                 # http://localhost:3000
```

Testi: `npm test` (vsi) ali `npx vitest run --coverage` (s pokritostjo, prag 80 % vrstic).

## Struktura
- `public/` – 21 strani, `css/`, `img/`, `js/app.js` (logika strani), `js/api.js` (klici strežnika), `js/izracun.js` (izračuni, isti modul v testih), `js/data.js` (šifranti, stopnje)
- `server/` – Express: `app.js`, `auth.js` (JWT v piškotku HttpOnly), `sifra.js` (AES-256-GCM za EMŠO), `routes/` (auth, me, dela, prijave, napotnice, status), `migrations/`, `seeds/`
- `tests/` – `unit/` (izračuni) in `api/` (integracijski testi celotne poti z bazo v pomnilniku)
- `.github/workflows/ci.yml` – testi ob vsakem pushu

## Varnost in zasebnost
- Gesla: bcrypt. Seja: JWT v piškotku `HttpOnly`, `SameSite=Strict`.
- Glave helmet (CSP brez vrstičnih skript), API sprejema le JSON ali datoteke (zaščita pred CSRF).
- EMŠO: preverjena kontrolna števka, shranjen šifriran (AES-256-GCM).
- GDPR: Moj račun → »Prenesi moje podatke« (JSON) in »Izbriši račun«.

## Testna računa (izmišljena)
| Vloga | E-pošta | Geslo |
|---|---|---|
| Študent (status je potekel) | luka.novak@student.um.si | Student123 |
| Podjetje (Kavarna Lent, 2 čakajoči prijavi) | kavarna@lent-primer.si | Podjetje123 |

Na strani Prijava ju izpolniš z gumboma »Testni študent« in »Testno podjetje«. Testni EMŠO: `0101004500122`.

## Celotna pot za preizkus
1. **Študent:** prijava → odpri oglas »Strežba v kavarni ob Lentu« → Pošlji prijavo.
2. **Podjetje:** odjava/prijava → Moj račun → Prijave kandidatov → Sprejmi.
3. **Študent:** Naroči napotnico → strežnik zavrne, ker je status potekel → Podaljšaj status (3 koraki) → Napotnica.
4. **Podjetje:** Moj račun → Napotnice → Potrdi.
5. **Podjetje:** Oddaja oglasa → oglas je takoj med prostimi deli (shranjen v bazi).
