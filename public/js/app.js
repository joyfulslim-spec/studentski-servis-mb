/* =========================================================
   Skupni JavaScript: glava, noga, stanje uporabnika in logika posameznih strani.
   Vsaka stran ima na <body> atribut data-page, po katerem se zažene ustrezna funkcija.
   ========================================================= */
(function () {
  "use strict";
  const SS = window.SS;
  document.documentElement.classList.add("js");
  // Pisave se naložijo brez blokiranja izrisa (prej z onload v HTML, ki ga varnostna politika CSP ne dovoli)
  document.querySelectorAll('link[rel="preload"][as="style"]').forEach(l => { l.rel = "stylesheet"; });

  /* Temni način: izbira uporabnika (shranjena) ali nastavitev brskalnika. Nastavi se pred izrisom, da stran ne utripne. */
  const THEME_KEY = "ssmb-tema";
  const darkQuery = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  const storedTheme = () => { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } };
  function applyTheme() {
    const t = storedTheme() || (darkQuery && darkQuery.matches ? "dark" : "light");
    document.documentElement.dataset.theme = t;
    const b = document.querySelector(".theme-toggle");
    if (b) { b.setAttribute("aria-pressed", String(t === "dark")); b.setAttribute("aria-label", t === "dark" ? "Vklopi svetli način" : "Vklopi temni način"); b.title = b.getAttribute("aria-label"); }
  }
  applyTheme();
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", () => { if (!storedTheme()) applyTheme(); });
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Pomožne funkcije ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = n => (Number(n) || 0).toLocaleString("sl-SI", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  const params = new URLSearchParams(location.search);
  const today = () => new Date().toLocaleDateString("sl-SI", { day: "numeric", month: "numeric", year: "numeric" });
  const slDatum = iso => { const [y, m, d] = String(iso).split("-"); return `${Number(d)}. ${Number(m)}. ${y}`; };   // "2026-12-09" → "9. 12. 2026"
  const isoDanes = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

  function toast(msg) {
    $$(".toast").forEach(t => t.remove());
    const t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2800);
  }

  /* ---------- Podatki s strežnika (različica 2) ----------
     Računi, oglasi, prijave in napotnice so na strežniku (REST API v js/api.js, dokumentacija 7.3).
     Ob nalaganju strani jih naloži /api/stanje. Prijavljeni uporabnik je shranjen še v sessionStorage,
     da se glava z imenom izriše takoj, brez premikanja vsebine (Lighthouse CLS). */
  const CACHE = "ssmb-jaz", PISKOTKI = "ssmb-piskotki";
  const state = { piskotki: null, session: null, users: [], jobs: [], applications: [], referrals: [], favs: [] };
  function apply(s) {
    state.users = s.jaz ? [s.jaz] : []; state.session = s.jaz ? s.jaz.id : null;
    if (s.dela) { state.jobs = s.dela; state.applications = s.prijave || []; state.referrals = s.napotnice || []; state.favs = s.priljubljena || []; }
    if (s.novice) SS.NEWS = s.novice;   // novice objavlja skrbnik (FZ-16)
  }
  try { const c = JSON.parse(sessionStorage.getItem(CACHE) || "null"); if (c) apply({ jaz: c }); } catch (e) {}
  try { state.piskotki = localStorage.getItem(PISKOTKI); } catch (e) {}
  SS.JOBS = [];   // vzorčni oglasi so zdaj v bazi in pridejo z /api/stanje
  async function reload() {
    const s = await API.stanje(); apply(s);
    try { s.jaz ? sessionStorage.setItem(CACHE, JSON.stringify(s.jaz)) : sessionStorage.removeItem(CACHE); } catch (e) {}
  }
  async function logout() { try { await API.odjava(); } catch (e) {} try { sessionStorage.removeItem(CACHE); } catch (e) {} location.href = "index.html"; }
  // med čakanjem na strežnik gumb onemogoči, da obrazca ni mogoče oddati dvakrat
  async function busy(btn, fn) {
    if (btn) btn.disabled = true;
    try { return await fn(); } catch (e) { toast(e.message); return null; } finally { if (btn) btn.disabled = false; }
  }

  const me = () => state.users.find(u => u.id === state.session) || null;
  const isStudent = () => (me() || {}).tip === "student";
  const isCompany = () => (me() || {}).tip === "podjetje";
  const findUser = email => state.users.find(u => u.email.toLowerCase() === String(email).trim().toLowerCase());
  const allJobs = () => state.jobs.filter(j => j.aktiven !== false).concat(SS.JOBS);
  const jobById = id => state.jobs.concat(SS.JOBS).find(j => String(j.id) === String(id));
  const companyJobs = c => state.jobs.concat(SS.JOBS).filter(j => j.ownerId === c.id || j.podjetje === c.naziv);
  const myApplication = jobId => { const u = me(); return u && state.applications.find(a => a.jobId === jobId && a.studentId === u.id); };
  const fullName = u => u.tip === "podjetje" ? u.naziv : `${u.ime} ${u.priimek || ""}`.trim();
  const nextUrl = fallback => { const n = params.get("next"); return n && /^[a-z0-9-]+\.html(\?[\w=&%.-]*)?$/i.test(n) ? n : fallback; };
  const here_q = () => encodeURIComponent((location.pathname.split("/").pop() || "index.html") + location.search);

  /* Kartica »prijavi se«, ko stran zahteva račun */
  function needLogin(el, title, text, tip) {
    const next = here_q();
    el.innerHTML = `<div class="card form-card stack"><h2>${title}</h2><p class="muted">${text}</p><div class="form-actions">
      <a class="btn btn-primary" href="prijava.html?next=${next}">Prijava</a>
      <a class="btn btn-outline" href="${tip === "podjetje" ? "vpis-partnerja.html" : "vclani-se.html"}?next=${next}">${tip === "podjetje" ? "Vpis podjetja" : "Včlani se"}</a></div></div>`;
  }
  const statusBadge = s => s === "Sprejeta" ? "tag-ok" : s === "Zavrnjena" ? "tag-red" : "tag-warn";

  /* Število stvari, ki čakajo uporabnika (testiranje s personami, ugotovitev U4):
     podjetje – nove prijave; študent – sprejete prijave, za katere še ni napotnice */
  function notifCount(u = me()) {
    if (!u) return 0;
    if (u.tip === "podjetje") { const ids = companyJobs(u).map(j => j.id); return state.applications.filter(a => ids.includes(a.jobId) && a.status === "Oddana").length; }
    return state.applications.filter(a => a.studentId === u.id && a.status === "Sprejeta" && !state.referrals.some(r => r.studentId === u.id && r.jobId === a.jobId)).length;
  }
  const badgeHTML = n => n ? `<span class="badge" aria-label="${n} novih obvestil">${n}</span>` : "";

  /* ---------- Ikone ---------- */
  const I = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    upload: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.7 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
  };
  SS.I = I;

  /* ---------- Glava in noga ---------- */
  const NAV = [
    { naslov: "Za študente", items: [
      ["prosta-dela.html", "Prosta dela", "Išči po kraju, vrsti dela in plačilu"],
      ["vclani-se.html", "Včlani se", "Spletna včlanitev v 3 korakih"],
      ["podaljsaj-status.html", "Podaljšaj status", "Naloži potrdilo o vpisu"],
      ["napotnica.html", "Naroči napotnico", "E-napotnica brez obiska poslovalnice"],
      ["kalkulator.html", "Kalkulator zaslužka", "Koliko dobiš neto"],
      ["dohodnina-obrazci.html", "Dohodnina in obrazci", "Pogosta vprašanja in dokumenti"],
    ] },
    { naslov: "Za podjetja", items: [
      ["podjetja.html", "Pregled za podjetja", "Kako poteka sodelovanje"],
      ["oddaja-oglasa.html", "Oddaja oglasa za delo", "Objava v nekaj minutah"],
      ["vpis-partnerja.html", "Vpis poslovnega partnerja", "Pogodba in dostop"],
      ["izracun-stroska.html", "Izračun stroška dela", "Informativni bruto strošek"],
      ["predpisi.html", "Predpisi in informacije", "Zakonodaja o študentskem delu"],
    ] },
  ];
  const SIMPLE = [["novice.html", "Novice"], ["poslovalnice.html", "Poslovalnice"], ["kontakti.html", "Kontakt"]];
  const here = location.pathname.split("/").pop() || "index.html";

  function headerHTML() {
    const u = me();
    const acc = u
      ? `<a class="btn btn-outline account-btn" href="moj-racun.html${notifCount(u) ? "#prijave" : ""}" aria-label="Moj račun">${I.user}<span class="label">${esc(u.tip === "podjetje" ? u.naziv : u.ime)}</span>${badgeHTML(notifCount(u))}</a>`
      : `<a class="btn btn-outline account-btn" href="prijava.html" aria-label="Prijava">${I.user}<span class="label">Prijava</span></a>`;
    return `
<a class="skip" href="#main">Skoči na vsebino</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="logo" href="index.html" aria-label="Študentski servis Maribor – domov"><img src="img/logo.svg" alt="Študentski servis Maribor" width="138" height="44"></a>
    <nav class="main-nav" aria-label="Glavni meni">
      ${NAV.map((g, i) => `
        <div class="nav-item">
          <button class="nav-link ${g.items.some(x => x[0] === here) ? "active" : ""}" aria-expanded="false" aria-controls="dd${i}">${g.naslov} ${I.chev}</button>
          <div class="dropdown" id="dd${i}">${g.items.map(x => `<a href="${x[0]}">${x[1]}<small>${x[2]}</small></a>`).join("")}</div>
        </div>`).join("")}
      ${SIMPLE.map(x => `<a class="nav-link ${x[0] === here ? "active" : ""}" href="${x[0]}">${x[1]}</a>`).join("")}
    </nav>
    <div class="header-actions">
      ${I18N.lang === "en"
        ? `<button class="lang-btn" type="button" data-lang="sl" lang="sl" aria-label="Preklopi v slovenščino" title="Slovenščina" data-no-i18n>SL</button>`
        : `<button class="lang-btn" type="button" data-lang="en" lang="en" aria-label="Switch to English" title="English" data-no-i18n>EN</button>`}
      <button class="theme-toggle" type="button" aria-pressed="false" aria-label="Vklopi temni način">
        <svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>
        <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
      ${acc}
      <button class="menu-toggle" aria-label="Odpri meni" aria-expanded="false" aria-controls="drawer">${I.menu}</button>
    </div>
  </div>
</header>
<div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Meni">
  <div class="drawer-head">
    <a href="index.html"><img src="img/logo.svg" alt="Študentski servis Maribor" height="40" style="height:40px;width:auto"></a>
    <button class="menu-toggle" data-close aria-label="Zapri meni">${I.close}</button>
  </div>
  <div class="drawer-body">
    <a class="btn btn-accent btn-block" href="prosta-dela.html">${I.search} Poišči delo</a>
    ${NAV.map(g => `<div class="drawer-group"><p class="drawer-title">${g.naslov}</p>${g.items.map(x => `<a href="${x[0]}">${x[1]}</a>`).join("")}</div>`).join("")}
    <div class="drawer-group"><p class="drawer-title">Informacije</p>${SIMPLE.map(x => `<a href="${x[0]}">${x[1]}</a>`).join("")}<a href="o-nas.html">O podjetju</a></div>
  </div>
</div>`;
  }

  function footerHTML() {
    return `
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="img/logo_white.svg" alt="Študentski servis Maribor" width="145" height="46">
        <p class="small">Z vami že od leta 1961. Posredujemo dijaška in študentska dela v Mariboru in vzhodni Sloveniji.</p>
        <p class="small">Gregorčičeva ulica 23, 2000 Maribor</p>
      </div>
      <div><h2 class="footer-title">Za študente</h2><ul>${NAV[0].items.slice(0, 5).map(x => `<li><a href="${x[0]}">${x[1]}</a></li>`).join("")}</ul></div>
      <div><h2 class="footer-title">Za podjetja</h2><ul>${NAV[1].items.map(x => `<li><a href="${x[0]}">${x[1]}</a></li>`).join("")}</ul></div>
      <div><h2 class="footer-title">Servis</h2><ul><li><a href="o-nas.html">O podjetju</a></li><li><a href="poslovalnice.html">Poslovalnice</a></li><li><a href="novice.html">Novice</a></li><li><a href="kontakti.html">Kontakt</a></li></ul></div>
    </div>
    <div class="footer-bottom">
      <p class="proto-note">Študentski projekt – prenova spletne strani, različica 2 (avtor: Timi Svenšek). To ni uradna stran Študentskega servisa Maribor; podatki o delih, osebah in urnikih so izmišljeni.</p>
      <p>Logotip: Študentski servis Maribor. Fotografije: <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a> (brezplačna licenca).</p>
    </div>
  </div>
</footer>`;
  }

  function bottomBarHTML() {
    const items = [["index.html", "Domov", I.home], ["prosta-dela.html", "Dela", I.search],
      isCompany() ? ["oddaja-oglasa.html", "Nov oglas", I.doc] : ["napotnica.html", "Napotnica", I.doc],
      [me() ? "moj-racun.html" : "prijava.html", "Moj račun", I.user]];
    return `<nav class="bottom-bar" aria-label="Hitri meni">${items.map((x, k) => `<a href="${x[0]}" class="${x[0] === here ? "active" : ""}">${k === 3 ? `<span class="ico-wrap">${x[2]}${badgeHTML(notifCount())}</span>` : x[2]}${x[1]}</a>`).join("")}</nav>`;
  }

  function cookieHTML() {
    return `<div class="cookie" role="region" aria-label="Piškotki"><div class="container cookie-inner">
      <p>Uporabljamo nujne piškotke za delovanje strani. Analitične piškotke uporabimo le z vašim soglasjem.</p>
      <div class="row"><button class="btn btn-primary btn-sm" data-cookie="vse">Sprejmi vse</button><button class="btn btn-outline btn-sm" data-cookie="nujni">Samo nujni</button></div>
    </div></div>`;
  }

  /* Glava in pas za piškotke se vstavita takoj (skripta je na začetku <body>), preden se izriše vsebina,
     zato se nič ne premakne (Lighthouse CLS). Noga in ostalo pride ob DOMContentLoaded. */
  function mountChrome() {
    // Obvestilo o piškotkih je pas pod glavo (ni plavajoče), zato nikoli ne prekrije obrazca.
    document.body.insertAdjacentHTML("afterbegin", headerHTML() + (state.piskotki ? "" : cookieHTML()));

    // Spustni meniji na računalniku
    $$(".nav-item").forEach(item => {
      const btn = $(".nav-link", item);
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const open = !item.classList.contains("open");
        $$(".nav-item").forEach(i => { i.classList.remove("open"); $(".nav-link", i).setAttribute("aria-expanded", "false"); });
        item.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open));
      });
    });
    document.addEventListener("click", () => $$(".nav-item.open").forEach(i => { i.classList.remove("open"); $(".nav-link", i).setAttribute("aria-expanded", "false"); }));

    // Mobilni meni
    const drawer = $("#drawer"), openBtn = $(".header-actions .menu-toggle");
    const setDrawer = open => { drawer.classList.toggle("open", open); document.body.classList.toggle("no-scroll", open); openBtn.setAttribute("aria-expanded", String(open)); if (open) $("[data-close]", drawer).focus(); else openBtn.focus(); };
    openBtn.addEventListener("click", () => setDrawer(true));
    $("[data-close]", drawer).addEventListener("click", () => setDrawer(false));
    document.addEventListener("keydown", e => { if (e.key === "Escape") { if (drawer.classList.contains("open")) setDrawer(false); $$(".nav-item.open").forEach(i => i.classList.remove("open")); } });

    $$("[data-cookie]").forEach(b => b.addEventListener("click", () => { state.piskotki = b.dataset.cookie; try { localStorage.setItem(PISKOTKI, b.dataset.cookie); } catch (e) {} $(".cookie").remove(); }));

    // FZ-19: jezik (izbira se zapomni, stran se ponovno naloži)
    $(".lang-btn").addEventListener("click", e => I18N.nastavi(e.currentTarget.dataset.lang));

    const tt = $(".theme-toggle");
    tt.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme();
    });
    applyTheme();
  }

  function mountBottom() {
    document.body.insertAdjacentHTML("beforeend", footerHTML() + bottomBarHTML());

    // Senca glave, trak napredka drsenja in gumb »na vrh«
    const header = $(".site-header");
    header.insertAdjacentHTML("beforeend", '<div class="scroll-progress" aria-hidden="true"></div>');
    document.body.insertAdjacentHTML("beforeend", `<button class="to-top" type="button" aria-label="Na vrh strani"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>`);
    const topBtn = $(".to-top"), bar = $(".scroll-progress");
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
    let ticking = false;
    const onScroll = () => {
      const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
      header.classList.toggle("scrolled", y > 8);
      topBtn.classList.toggle("show", y > 600);
      bar.style.setProperty("--p", max > 0 ? Math.min(1, y / max) : 0);
      ticking = false;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    // Valovanje ob kliku na gumb
    document.addEventListener("pointerdown", e => {
      const b = e.target.closest(".btn, .chip, .quick");
      if (!b || reduceMotion || b.classList.contains("account-btn")) return;
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
      const rip = document.createElement("span");
      rip.className = "ripple";
      rip.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      if (getComputedStyle(b).position === "static") b.style.position = "relative";
      b.style.overflow = "hidden";
      b.appendChild(rip);
      setTimeout(() => rip.remove(), 600);
    });
  }

  /* ---------- Animacije: pojav ob drsenju, štetje številk ---------- */
  function countUp(el) {
    const txt = el.textContent.trim();
    if (!/^\d{1,4}$/.test(txt) || reduceMotion) return;
    const to = Number(txt), from = to > 1000 ? to - 65 : 0, t0 = performance.now(), dur = 1100;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function setupReveal() {
    const targets = $$("main .section h2, main .quick, main .job-item, main .news-card, main .stat, main .split > *, main .office, main .kpi, main .file-row, main .accordion details, main .card:not(.form-card):not(.filters-panel), main .status-banner");
    if (!("IntersectionObserver" in window) || reduceMotion) { $$(".stat b, .kpi b, #jobCount").forEach(countUp); return; }
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      $$(".stat b, .kpi b, #jobCount", en.target).forEach(countUp);
      io.unobserve(en.target);
    }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    targets.forEach(el => {
      if (el.closest(".step, .home-hero, .page-hero, #jobList")) return;
      const sibs = [...el.parentElement.children].filter(c => targets.includes(c));
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 6) * 0.07 + "s");
      el.classList.add("reveal");
      io.observe(el);
    });
    const jc = $("#jobCount"); if (jc) countUp(jc);
  }

  /* Gladko štetje zneska v evrih (kalkulator) */
  function tweenEur(el, to) {
    const from = Number(el.dataset.v || 0); el.dataset.v = to;
    if (reduceMotion) { el.textContent = eur(to); return; }
    const t0 = performance.now(), dur = 450;
    cancelAnimationFrame(el._raf);
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = eur(from + (to - from) * e);
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
    el.classList.add("bump"); setTimeout(() => el.classList.remove("bump"), 200);
  }

  /* ---------- Skupni gradniki ---------- */
  const katColor = k => (SS.KAT_BARVE && SS.KAT_BARVE[k]) || "#5a6a7e";
  // FZ-15: srček za priljubljena dela (študentom in obiskovalcem; podjetjem ne)
  const isFav = id => state.favs.includes(Number(id));
  function favBtn(j, big) {
    const u = me(); if ((u && u.tip !== "student") || typeof j.id !== "number") return "";
    const on = isFav(j.id), label = on ? "Odstrani iz priljubljenih" : "Shrani med priljubljene";
    return big
      ? `<button class="btn btn-outline btn-block fav-big${on ? " on" : ""}" type="button" data-fav="${j.id}" aria-pressed="${on}">${I.heart}<span data-fav-label>${on ? "Shranjeno med priljubljenimi" : "Shrani med priljubljene"}</span></button>`
      : `<button class="fav-btn${on ? " on" : ""}" type="button" data-fav="${j.id}" aria-pressed="${on}" aria-label="${label}: ${esc(j.naziv)}" title="${label}">${I.heart}</button>`;
  }
  function jobCard(j) {
    const app = typeof j.id === "number" ? myApplication(j.id) : null;
    const applied = !!app;
    // Sličica in barva kategorije (predlog iz testiranja: več barve in slik)
    return `<div class="job-item" style="--k:${katColor(j.kat)}"><a class="job-card" href="delo.html?id=${j.id}">
      <div class="job-top">
        <img class="job-thumb" src="img/mini/${esc(j.img || "podjetja.jpg")}" alt="" width="56" height="56" loading="lazy">
        <div class="stack-sm" style="gap:4px;min-width:0;flex:1"><span class="job-code">Šifra ${j.id} · ${esc(j.objavljeno)}</span><h3>${esc(j.naziv)}</h3></div>
        <div class="pay"><b>${eur(j.urna)}</b><small>na uro, bruto</small></div>
      </div>
      <div class="meta"><span>${I.building}${esc(j.podjetje)}</span><span>${I.pin}${esc(j.kraj)}</span><span>${I.clock}${esc(j.cas)}</span></div>
      <div class="tags"><span class="tag tag-kat">${esc(j.kat)}</span>${j.dijaki ? '<span class="tag tag-ok">Tudi za dijake</span>' : ""}${applied ? `<span class="tag ${statusBadge(app.status)}">Prijava: ${esc(app.status.toLowerCase())}</span>` : ""}${j.ownerId ? '<span class="tag tag-red">Novo</span>' : ""}</div>
    </a>${favBtn(j)}</div>`;
  }
  const statusText = (u = me()) => !u || !u.status ? "" : u.status.veljaven ? `Status veljaven do ${u.status.do}` : `Status je potekel ${u.status.do}`;

  /* Večkoračni obrazec: koraki so <section class="step">, števec je <ol class="stepper"> */
  function wizard(form, { onStep, onFinish }) {
    const steps = $$(".step", form), stepper = $(".stepper", form.parentElement) || $(".stepper", form);
    let i = 0;
    const show = () => {
      steps.forEach((s, k) => s.hidden = k !== i);
      if (stepper) $$("li", stepper).forEach((li, k) => { li.className = k < i ? "done" : k === i ? "current" : ""; li.toggleAttribute("aria-current", k === i); });
      $("[data-prev]", form).hidden = i === 0;
      $("[data-next]", form).textContent = steps[i].dataset.nextLabel || "Naprej";
      onStep && onStep(i);
    };
    $("[data-prev]", form).addEventListener("click", () => { i--; show(); form.scrollIntoView({ block: "start" }); });
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!validate(steps[i])) return;
      if (i < steps.length - 1) { i++; show(); form.scrollIntoView({ block: "start" }); }
      else onFinish();
    });
    show();
  }

  /* Preverjanje polj: required, pattern, data-len, checkbox */
  function validate(scope) {
    let firstBad = null;
    $$(".error[data-auto]", scope).forEach(e => e.remove());
    $$("input, select, textarea", scope).forEach(el => {
      if (el.disabled || el.type === "file") return;
      let msg = "";
      const v = el.type === "checkbox" ? el.checked : el.value.trim();
      if (el.required && !v) msg = el.type === "checkbox" ? "To polje je obvezno." : "Izpolni to polje.";
      else if (v && el.dataset.pattern && !new RegExp(el.dataset.pattern).test(el.value.replace(/\s/g, ""))) msg = el.dataset.msg || "Preveri vnos.";
      else if (v && el.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) msg = "Vpiši veljaven e-poštni naslov (npr. ime@primer.si).";
      else if (v && el.dataset.minlen && v.length < Number(el.dataset.minlen)) msg = `Geslo mora imeti vsaj ${el.dataset.minlen} znakov.`;
      else if (el.dataset.match && el.value !== $(el.dataset.match).value) msg = "Gesli se ne ujemata.";
      else if (v && "uniqueEmail" in el.dataset && findUser(v)) msg = "Račun s tem e-naslovom že obstaja. Prijavi se ali uporabi drug naslov.";
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) {
        const p = document.createElement("p"); p.className = "error"; p.dataset.auto = ""; p.textContent = msg;
        (el.closest(".field") || el.closest(".check") || el.parentElement).appendChild(p);
        firstBad = firstBad || el;
      }
    });
    const fileReq = $$("[data-file-required]", scope).find(z => !z.closest("[hidden]") && !z.dataset.name);
    if (fileReq) { toast(fileReq.dataset.fileMsg || "Najprej naloži datoteko."); firstBad = firstBad || fileReq; }
    if (firstBad) { firstBad.focus(); return false; }
    return true;
  }
  document.addEventListener("input", e => { if (e.target.getAttribute && e.target.getAttribute("aria-invalid") === "true") { e.target.setAttribute("aria-invalid", "false"); const er = e.target.closest(".field, .check")?.querySelector(".error[data-auto]"); if (er) er.remove(); } });

  /* Izmišljeno potrdilo o vpisu kot pravi PDF, da ga skrbnik pri preizkusu lahko odpre (FZ-16) */
  function testnoPotrdilo(ime, leto) {
    const ascii = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]|[()\\]/g, "");
    const txt = `BT /F1 20 Tf 60 770 Td (POTRDILO O VPISU - TESTNO) Tj /F1 13 Tf 0 -36 Td (Student: ${ascii(ime)}) Tj 0 -20 Td (Solsko leto: ${ascii(leto)}) Tj 0 -20 Td (Izmisljen dokument za preizkus strani, ni veljaven.) Tj ET`;
    const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${txt.length} >>\nstream\n${txt}\nendstream`];
    let out = "%PDF-1.4\n"; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") +
      `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return new Blob([out], { type: "application/pdf" });
  }

  /* Nalaganje datoteke (klik ali povleci in spusti) */
  function dropzone(zone) {
    const input = $("input[type=file]", zone), title = $("[data-title]", zone);
    const setFile = name => { zone.dataset.name = name; zone.classList.add("has-file"); title.textContent = name; $("[data-sub]", zone).textContent = "Datoteka je naložena. Lahko jo zamenjaš."; };
    input.addEventListener("change", () => input.files[0] && setFile(input.files[0].name));
    ["dragenter", "dragover"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add("drag"); }));
    ["dragleave", "drop"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove("drag"); }));
    zone.addEventListener("drop", e => e.dataTransfer.files[0] && setFile(e.dataTransfer.files[0].name));
    const demo = $("[data-demo-file]", zone); if (demo) demo.addEventListener("click", () => setFile(demo.dataset.demoFile));
    return () => zone.dataset.name || "";
  }

  /* Po prijavi ali odjavi osveži gumb za račun in spodnjo vrstico brez ponovnega nalaganja strani */
  function refreshChrome() {
    const a = $(".account-btn"), u = me();
    if (a) {
      a.href = u ? "moj-racun.html" : "prijava.html"; $(".label", a).textContent = u ? (u.tip === "podjetje" ? u.naziv : u.ime) : "Prijava";
      const old = $(".badge", a); if (old) old.remove(); a.insertAdjacentHTML("beforeend", badgeHTML(notifCount(u)));
    }
    const bb = $(".bottom-bar"); if (bb) bb.outerHTML = bottomBarHTML();
  }

  function successHTML(title, text, actions) {
    return `<div class="success"><div class="tick">${I.tick}</div><h2>${title}</h2><p class="lead">${text}</p><div class="form-actions" style="width:100%;max-width:520px">${actions}</div></div>`;
  }

  /* FZ-15: klik na srček kjer koli na strani. Brez prijave vodi na prijavo in nazaj. */
  function syncFav(x) {
    const on = isFav(x.dataset.fav), label = on ? "Odstrani iz priljubljenih" : "Shrani med priljubljene";
    x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on));
    const l = $("[data-fav-label]", x);
    if (l) l.textContent = on ? "Shranjeno med priljubljenimi" : "Shrani med priljubljene";
    else { x.title = label; x.setAttribute("aria-label", label + x.getAttribute("aria-label").replace(/^[^:]*/, "")); }
  }
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-fav]"); if (!b) return;
    e.preventDefault();
    if (!me()) { location.href = "prijava.html?next=" + here_q(); return; }
    const id = Number(b.dataset.fav), on = isFav(id);
    const seznam = await busy(b, () => on ? API.odstraniPriljubljeno(id) : API.dodajPriljubljeno(id));
    if (!seznam) return;
    state.favs = seznam;
    $$(`[data-fav="${id}"]`).forEach(syncFav);
    toast(on ? "Odstranjeno iz priljubljenih." : "Shranjeno med priljubljena dela.");
    if (document.body.dataset.page === "account") PAGES.account();
  });

  /* ============ STRANI ============ */
  const PAGES = {};

  PAGES.home = () => {
    $("#latestJobs").innerHTML = allJobs().slice(0, 4).map(jobCard).join("");
    $("#homeNews").innerHTML = SS.NEWS.slice(0, 3).map(n => `<a class="news-card" href="novice.html#n${n.id}"><time>${n.datum}</time><span class="tag" style="justify-self:start">${esc(n.kat)}</span><h3>${esc(n.naslov)}</h3><p class="muted small">${esc(n.povzetek)}</p></a>`).join("");
    $("#jobCount").textContent = allJobs().length;
    const sel = $("#hRegija"); sel.innerHTML += SS.REGIJE.map(r => `<option>${r}</option>`).join("");
    const kat = $("#hKat"); kat.innerHTML += SS.KATEGORIJE.map(r => `<option>${r}</option>`).join("");

    // Iskalno polje »tipka« primere, dokler ga uporabnik ne izbere
    const q = $("#hQ"), examples = I18N.lang === "en" ? ["catering", "programmer", "stocktaking", "tutoring", "bike delivery"]
      : ["strežba", "programer", "inventura", "inštrukcije", "dostava s kolesom"];
    if (!reduceMotion) {
      let w = 0, c = 0, del = false, timer;
      const tick = () => {
        if (document.activeElement === q || q.value) { q.placeholder = "npr. strežba, programer, inventura"; timer = setTimeout(tick, 1200); return; }
        const word = examples[w];
        c += del ? -1 : 1;
        q.placeholder = I18N.t("npr.") + " " + word.slice(0, c) + (c % 2 ? "|" : "");
        let wait = del ? 45 : 90;
        if (!del && c === word.length) { del = true; wait = 1400; }
        else if (del && c === 0) { del = false; w = (w + 1) % examples.length; wait = 300; }
        timer = setTimeout(tick, wait);
      };
      timer = setTimeout(tick, 1200);
    }
    const u = me(), sb = $("#statusBanner");
    if (u && u.tip === "student") {
      sb.hidden = false; sb.classList.toggle("ok", u.status.veljaven);
      sb.innerHTML = `<div class="stack-sm" style="gap:2px"><b>Živjo, ${esc(u.ime)}!</b><span class="small">${statusText(u)}${u.status.veljaven ? "" : " – brez veljavnega statusa ne moreš naročiti napotnice."}</span></div>
        ${u.status.veljaven ? `<a class="btn btn-outline btn-sm" href="moj-racun.html">Moj račun</a>` : `<a class="btn btn-primary btn-sm" href="podaljsaj-status.html">Podaljšaj status</a>`}`;
    } else if (u) {
      const ids = companyJobs(u).map(j => j.id), nove = state.applications.filter(a => ids.includes(a.jobId) && a.status === "Oddana").length;
      sb.hidden = false; sb.classList.add("ok");
      sb.innerHTML = `<div class="stack-sm" style="gap:2px"><b>Pozdravljeni, ${esc(u.naziv)}!</b><span class="small">${nove ? `Imate ${nove} ${nove === 1 ? "novo prijavo" : nove === 2 ? "novi prijavi" : "nove prijave"} na vaše oglase.` : "Ni novih prijav."}</span></div>
        <div class="row"><a class="btn btn-primary btn-sm" href="moj-racun.html#prijave">Poglej prijave</a><a class="btn btn-outline btn-sm" href="oddaja-oglasa.html">Nov oglas</a></div>`;
    }
  };

  PAGES.jobs = () => {
    const list = k => (params.get(k) || "").split(",").filter(Boolean);
    const f = { q: params.get("q") || "", regija: params.get("regija") || "", kat: params.get("kat") || "", min: params.get("min") || "", max: params.get("max") || "",
      dijaki: params.get("dijaki") === "1", traj: list("traj"), cas: list("cas"), sort: params.get("sort") || "novo" };
    const regSel = $("#fRegija"), katSel = $("#fKat"), minR = $("#fMin"), maxR = $("#fMax");
    regSel.innerHTML = `<option value="">Vse regije</option>` + SS.REGIJE.map(r => `<option>${r}</option>`).join("");
    katSel.innerHTML = `<option value="">Vse vrste dela</option>` + SS.KATEGORIJE.map(r => `<option>${r}</option>`).join("");
    $("#fQ").value = f.q; regSel.value = f.regija; katSel.value = f.kat; $("#fDijaki").checked = f.dijaki; $("#fSort").value = f.sort;
    if (f.min) minR.value = f.min; if (f.max) maxR.value = f.max;
    $$("input[name=traj]").forEach(c => c.checked = f.traj.includes(c.value));
    $$("input[name=cas]").forEach(c => c.checked = f.cas.includes(c.value));

    // Razvrstitev dela po trajanju in delovnem času (iz besedila oglasa)
    const trajOf = j => { const t = (j.trajanje || "").toLowerCase(); return /enkrat|dni|občasno/.test(t) ? "enkratno" : /mesec/.test(t) ? "kratko" : "dolgo"; };
    const casOf = j => { const s = `${j.cas} ${j.kraj}`.toLowerCase(); return [
      /vikend|sobota|nedelja/.test(s) && "vikend", /popoldne|1[6-9][.:]|20[.:]/.test(s) && "popoldne",
      /fleksib|dogovor/.test(s) && "fleks", /doma/.test(s) && "doma"].filter(Boolean); };

    // Dvojni drsnik za plačilo: ročaja se ne smeta prekrižati, vmes je pobarvan pas
    const R_MIN = Number(minR.min), R_MAX = Number(minR.max);
    function syncRange(changed) {
      let lo = Number(minR.value), hi = Number(maxR.value);
      if (lo > hi) { if (changed === minR) { minR.value = hi; lo = hi; } else { maxR.value = lo; hi = lo; } }
      $("#fMinVal").textContent = eur(lo); $("#fMaxVal").textContent = eur(hi) + (hi === R_MAX ? " +" : "");
      $("#payFill").style.left = ((lo - R_MIN) / (R_MAX - R_MIN) * 100) + "%";
      $("#payFill").style.right = (100 - (hi - R_MIN) / (R_MAX - R_MIN) * 100) + "%";
      f.min = lo > R_MIN ? String(lo) : ""; f.max = hi < R_MAX ? String(hi) : "";
    }
    [minR, maxR].forEach(r => r.addEventListener("input", () => { syncRange(r); run(); }));
    syncRange();

    const chips = $("#chips");
    const topKats = ["Strežba", "Delo v trgovini", "Računalniška dela, informatika", "Skladiščna dela", "Poučevanje"];
    // »Za dijake« je prvi gumb, ker ga dijaki na telefonu niso našli v skritih filtrih (lastni pregled, U1)
    chips.innerHTML = `<button type="button" class="chip" data-dijaki aria-pressed="${f.dijaki}">Za dijake</button>` +
      topKats.map(k => `<button type="button" class="chip" data-kat="${k}" aria-pressed="${f.kat === k}" style="--k:${katColor(k)}">${k.split(",")[0]}</button>`).join("");
    chips.addEventListener("click", e => {
      const c = e.target.closest(".chip"); if (!c) return;
      if ("dijaki" in c.dataset) { f.dijaki = !f.dijaki; $("#fDijaki").checked = f.dijaki; }
      else { f.kat = f.kat === c.dataset.kat ? "" : c.dataset.kat; katSel.value = f.kat; }
      run();
    });

    function run() {
      const q = f.q.trim().toLowerCase();
      let list = allJobs().filter(j =>
        (!q || `${j.naziv} ${j.podjetje} ${j.kat} ${j.kraj} ${j.id}`.toLowerCase().includes(q)) &&
        (!f.regija || j.regija === f.regija) && (!f.kat || j.kat === f.kat) &&
        (!f.min || j.urna >= Number(f.min)) && (!f.max || j.urna <= Number(f.max)) && (!f.dijaki || j.dijaki) &&
        (!f.traj.length || f.traj.includes(trajOf(j))) && (!f.cas.length || casOf(j).some(c => f.cas.includes(c))));
      if (f.sort === "urna") list = list.slice().sort((a, b) => b.urna - a.urna);
      if (f.sort === "urna-asc") list = list.slice().sort((a, b) => a.urna - b.urna);
      $("#count").textContent = list.length;
      const jl = $("#jobList");
      jl.classList.remove("anim-in"); void jl.offsetWidth; jl.classList.add("anim-in");
      jl.innerHTML = list.length ? list.map((j, k) => jobCard(j).replace('style="--k:', `style="--i:${Math.min(k, 8)};--k:`)).join("")
        : `<div class="card empty stack" style="align-items:center"><h3>Ni del, ki ustrezajo izbiri.</h3><p class="muted">Odstrani kakšen filter ali poišči z drugo besedo.</p><button class="btn btn-outline" id="clearAll" type="button">Počisti vse filtre</button></div>`;
      $$(".chip", chips).forEach(c => c.setAttribute("aria-pressed", String("dijaki" in c.dataset ? f.dijaki : c.dataset.kat === f.kat)));
      const p = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => { if (Array.isArray(v)) { if (v.length) p.set(k, v.join(",")); } else if (v && !(k === "sort" && v === "novo")) p.set(k, v === true ? "1" : v); });
      history.replaceState(null, "", "prosta-dela.html" + (p.toString() ? "?" + p : ""));
      const n = [f.regija, f.kat, f.min || f.max, f.dijaki].filter(Boolean).length + f.traj.length + f.cas.length;
      $("#filterCount").textContent = n ? `(${n})` : "";
    }
    $("#fQ").addEventListener("input", e => { f.q = e.target.value; run(); });
    regSel.addEventListener("change", e => { f.regija = e.target.value; run(); });
    katSel.addEventListener("change", e => { f.kat = e.target.value; run(); });
    $("#fDijaki").addEventListener("change", e => { f.dijaki = e.target.checked; run(); });
    $$("input[name=traj], input[name=cas]").forEach(c => c.addEventListener("change", () => {
      f[c.name] = $$(`input[name=${c.name}]:checked`).map(x => x.value); run();
    }));
    $("#fSort").addEventListener("change", e => { f.sort = e.target.value; run(); });
    $("#searchForm").addEventListener("submit", e => e.preventDefault());
    document.addEventListener("click", e => {
      if (e.target.id !== "clearAll" && e.target.id !== "clearFilters") return;
      Object.assign(f, { q: "", regija: "", kat: "", min: "", max: "", dijaki: false, traj: [], cas: [] });
      $("#fQ").value = ""; regSel.value = ""; katSel.value = ""; $("#fDijaki").checked = false; minR.value = R_MIN; maxR.value = R_MAX;
      $$("input[name=traj], input[name=cas]").forEach(c => c.checked = false); syncRange(); run();
    });
    const panel = $("#filtersPanel"), tgl = $("#filterToggle");
    tgl.addEventListener("click", () => { panel.hidden = !panel.hidden; tgl.setAttribute("aria-expanded", String(!panel.hidden)); });
    run();
  };

  PAGES.job = () => {
    const cl = $("#calcLink"); if (cl) cl.href = "kalkulator.html" + location.search.replace("id=", "job=");
    const j = jobById(params.get("id")) || allJobs()[0];
    if (!j) return;
    document.title = `${j.naziv} – Prosta dela – Študentski servis Maribor`;
    $("#jTitle").textContent = j.naziv; $("#jCrumb").textContent = j.naziv;
    $("#jSub").textContent = `${j.podjetje} · ${j.kraj}`;
    $("#jPhoto").src = "img/" + (j.img || "podjetja.jpg");
    const list = (t, arr) => arr && arr.length ? `<h3>${t}</h3><ul>${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
    $("#jBody").innerHTML = `
      <div class="tags" style="--k:${katColor(j.kat)}"><span class="tag tag-kat">${esc(j.kat)}</span>${j.dijaki ? '<span class="tag tag-ok">Tudi za dijake</span>' : '<span class="tag tag-warn">Samo za študente</span>'}<span class="tag">Šifra ${j.id}</span>${j.aktiven === false ? '<span class="tag tag-red">Oglas je zaključen</span>' : ""}</div>
      <p style="white-space:pre-line">${esc(j.opis)}</p>
      ${list("Kaj boš delal", j.naloge)}${list("Kaj pričakujemo", j.pogoji)}`;
    $("#jFacts").innerHTML = `<dt>Plačilo</dt><dd>${eur(j.urna)} /h bruto<br><span class="muted small">≈ ${eur(j.urna * (1 - SS.STOPNJE.prispevkiStudent))} /h neto</span></dd>
      <dt>Kraj</dt><dd>${esc(j.kraj)}</dd><dt>Delovni čas</dt><dd>${esc(j.cas)}</dd><dt>Trajanje</dt><dd>${esc(j.trajanje || "Po dogovoru")}</dd><dt>Začetek</dt><dd>${esc(j.od || "takoj")}</dd><dt>Objavljeno</dt><dd>${esc(j.objavljeno)}</dd>`;
    const fb = favBtn(j, true); if (fb) $("#jFacts").insertAdjacentHTML("afterend", `<div style="margin:6px 0 14px">${fb}</div>`);
    const others = allJobs().filter(x => x.id !== j.id);
    $("#similar").innerHTML = others.filter(x => x.kat === j.kat).concat(others.filter(x => x.regija === j.regija && x.kat !== j.kat)).slice(0, 2).map(jobCard).join("");

    const box = $("#applyBox"), u = me();
    const showApp = a => {
      const next = a.status === "Sprejeta"
        ? `<p class="small"><b>Delodajalec te je izbral.</b> Zdaj naroči e-napotnico – brez nje dela ne smeš začeti.</p><a class="btn btn-primary btn-block" href="napotnica.html?job=${j.id}">Naroči e-napotnico</a>`
        : a.status === "Zavrnjena" ? `<p class="small">Delodajalec je izbral drugega kandidata. Poglej podobna dela spodaj.</p>`
        : `<p class="small">Delodajalec je prejel tvojo prijavo. Ko te izbere, boš to videl tukaj in v Mojem računu.</p>`;
      box.innerHTML = `<div class="stack"><span class="tag ${statusBadge(a.status)}" style="align-self:flex-start">Prijava: ${esc(a.status.toLowerCase())}</span><h3>Oddano ${esc(a.datum)}</h3>${next}<a class="btn btn-outline btn-block" href="moj-racun.html#prijave">Moje prijave</a></div>`;
    };
    if (j.aktiven === false) { box.innerHTML = `<p class="muted">Oglas je zaključen in ne sprejema novih prijav.</p>`; return; }
    if (u && u.tip === "podjetje") {
      const owner = j.ownerId === u.id || j.podjetje === u.naziv, n = state.applications.filter(a => a.jobId === j.id).length;
      box.innerHTML = owner
        ? `<div class="stack"><span class="tag" style="align-self:flex-start">Vaš oglas</span><h3>${n} ${n === 1 ? "prijava" : n === 2 ? "prijavi" : n < 5 ? "prijave" : "prijav"}</h3><a class="btn btn-primary btn-block" href="moj-racun.html#prijave">Poglej kandidate</a></div>`
        : `<p class="muted">Prijavljeni ste kot podjetje. Na dela se lahko prijavijo samo študenti in dijaki.</p>`;
      return;
    }
    if (!u) { needLogin(box, "Prijavi se na delo", "Za prijavo potrebuješ račun. Tako boš v Mojem računu videl, ali te je delodajalec izbral.", "student"); return; }
    const existing = myApplication(j.id);
    if (existing) { showApp(existing); return; }
    $("#apIme").value = fullName(u); $("#apEmail").value = u.email; $("#apTel").value = u.tel || "";
    $("#applyForm").addEventListener("submit", async e => {
      e.preventDefault();
      if (!validate(e.target)) return;
      const a = await busy($("button[type=submit]", e.target), () => API.prijaviNaDelo({ delo_id: j.id, ime: $("#apIme").value.trim(),
        tel: $("#apTel").value.replace(/\s/g, ""), email: $("#apEmail").value.trim(), sporocilo: $("#apMsg").value.trim(),
        soglasje: $("#applyForm input[type=checkbox][required]").checked }));
      if (!a) return;
      state.applications.unshift(a); showApp(a); toast("Prijava je oddana."); refreshChrome();
    });
  };

  PAGES.join = () => {
    if (me()) { $("#joinWrap").innerHTML = `<div class="card form-card stack"><h2>Že si prijavljen</h2><p class="muted">Prijavljen si kot ${esc(fullName(me()))}. Za nov račun se najprej odjavi.</p><div class="form-actions"><a class="btn btn-primary" href="moj-racun.html">Moj račun</a></div></div>`; return; }
    const form = $("#joinForm"); const file = dropzone($("#jnPotrdilo"));
    // Mladoletni potrebujejo soglasje staršev (testiranje s personami, ugotovitev U2)
    const consent = dropzone($("#jnSoglasje")), minor = $("#jnMlad"), minorBox = $("#jnMladBox");
    minor.addEventListener("change", () => { minorBox.hidden = !minor.checked; });
    wizard(form, {
      onStep: i => { if (i === 2) $("#joinSummary").innerHTML = `<dt>Ime</dt><dd>${esc($("#jnIme").value)} ${esc($("#jnPriimek").value)}</dd><dt>E-pošta</dt><dd>${esc($("#jnEmail").value)}</dd><dt>Šola</dt><dd>${esc($("#jnSola").value)}</dd><dt>Potrdilo</dt><dd>${esc(file())}</dd>${minor.checked ? `<dt>Soglasje staršev</dt><dd>${esc(consent())}</dd>` : ""}<dt>TRR</dt><dd>${esc($("#jnTrr").value)}</dd>`; },
      onFinish: async () => {
        const u = await busy($("[data-next]", form), () => API.registracija({ vloga: "student",
          email: $("#jnEmail").value.trim(), geslo: $("#jnGeslo").value,
          ime: $("#jnIme").value.trim(), priimek: $("#jnPriimek").value.trim(), tel: $("#jnTel").value.replace(/\s/g, ""),
          profil: { naslov: $("#jnNaslov").value.trim(), sola: $("#jnSola").value.trim(), trr: $("#jnTrr").value.replace(/\s/g, ""), mladoleten: minor.checked } }));
        if (!u) return;
        await reload();
        const next = nextUrl("");
        $("#joinWrap").innerHTML = successHTML(`Dobrodošel med člani, ${esc(u.ime)}!`, `Tvoja članska številka je <b>${esc(u.clanska)}</b>. Status velja do ${esc(u.status.do)}. Prijavljen si in se lahko prijaviš na dela.`,
          next ? `<a class="btn btn-primary" href="${esc(next)}">Nadaljuj</a><a class="btn btn-outline" href="moj-racun.html">Moj račun</a>` : `<a class="btn btn-primary" href="prosta-dela.html">Poišči delo</a><a class="btn btn-outline" href="moj-racun.html">Moj račun</a>`);
        refreshChrome();
      }
    });
  };

  PAGES.status = () => {
    const wrap = $("#statusWrap");
    const next = params.get("next");
    const u = me();
    if (!u) { needLogin(wrap, "Prijavi se za podaljšanje statusa", "Status je vezan na tvoj račun. Prijavi se, pa ga podaljšaš v treh korakih.", "student"); return; }
    if (u.tip !== "student") { wrap.innerHTML = `<div class="card form-card"><p class="muted">Prijavljeni ste kot podjetje. Status podaljšujejo študenti in dijaki.</p></div>`; return; }
    if (u.status.veljaven) {
      wrap.innerHTML = `<div class="card form-card stack"><span class="tag tag-ok" style="align-self:flex-start">Veljaven do ${u.status.do}</span><h2>Tvoj status je veljaven</h2><p class="muted">Ni ti treba storiti ničesar. Status boš podaljšal ob začetku naslednjega šolskega leta – opomnili te bomo po e-pošti.</p><div class="form-actions">${next === "napotnica" ? `<a class="btn btn-primary" href="napotnica.html${params.get("job") ? "?job=" + encodeURIComponent(params.get("job")) : ""}">Nadaljuj z napotnico</a>` : `<a class="btn btn-primary" href="prosta-dela.html">Poišči delo</a>`}<a class="btn btn-outline" href="moj-racun.html">Moj račun</a></div></div>`;
      return;
    }
    const pv = u.status.preverjanje;
    if (pv && pv.stanje === "caka") {   // FZ-16: zahteva že čaka na skrbnika
      wrap.innerHTML = `<div class="card form-card stack"><span class="tag tag-warn" style="align-self:flex-start">V preverjanju</span><h2>Potrdilo čaka na pregled</h2><p class="muted">Potrdilo za šolsko leto ${esc(pv.leto)} si oddal ${esc(pv.datum)}. Skrbnik ga pregleda običajno isti delovni dan. Ko ga potrdi, dobiš e-pošto in lahko naročiš napotnico.</p><div class="form-actions"><a class="btn btn-primary" href="moj-racun.html">Moj račun</a><a class="btn btn-outline" href="prosta-dela.html">Poišči delo</a></div></div>`;
      return;
    }
    if (pv && pv.stanje === "zavrnjen")
      $("#statusForm").insertAdjacentHTML("afterbegin", `<div class="notice warn" style="margin-bottom:16px"><b>Prejšnje potrdilo ni bilo potrjeno:</b> ${esc(pv.razlog)} Naloži novo potrdilo.</div>`);
    $("#stIme").value = fullName(u); $("#stEmail").value = u.email; $("#stClan").value = u.clanska || "";
    $$("input[name=leto]").forEach(r => r.addEventListener("change", () => { $("#stLeto").value = r.value; }));
    const form = $("#statusForm"); const file = dropzone($(".dropzone", form));
    wizard(form, {
      onStep: i => { if (i === 2) $("#stSummary").innerHTML = `<dt>Ime</dt><dd>${esc($("#stIme").value)}</dd><dt>Članska št.</dt><dd>${esc($("#stClan").value)}</dd><dt>Šola</dt><dd>${esc($("#stSola").value)}</dd><dt>Šolsko leto</dt><dd>${esc($("#stLeto").value)}</dd><dt>Potrdilo</dt><dd>${esc(file())}</dd>`; },
      onFinish: async () => {
        const fd = new FormData();
        fd.append("solsko_leto", $("#stLeto").value); fd.append("sola", $("#stSola").value.trim());
        const f = $(".dropzone input[type=file]", form).files[0];
        if (f) fd.append("potrdilo", f);
        else if (file()) fd.append("potrdilo", testnoPotrdilo(fullName(u), $("#stLeto").value), file());   // »Uporabi testno potrdilo«
        const nu = await busy($("[data-next]", form), () => API.podaljsajStatus(fd));
        if (!nu) return;
        Object.assign(u, nu); try { sessionStorage.setItem(CACHE, JSON.stringify(nu)); } catch (er) {}
        const leto = $("#stLeto").value, konec = Number(leto.slice(0, 4)) + 1;
        wrap.innerHTML = `<div class="card form-card">${successHTML("Potrdilo je oddano", `Skrbnik ga bo pregledal, običajno isti delovni dan. Ko ga potrdi, dobiš e-pošto na ${esc($("#stEmail").value)} in status bo veljaven do <b>30. 9. ${konec}</b>.`,
          `<a class="btn btn-primary" href="moj-racun.html">Moj račun</a><a class="btn btn-outline" href="prosta-dela.html">Poišči delo</a>`)}</div>`;
        toast("Potrdilo je oddano v pregled.");
      }
    });
  };

  PAGES.referral = () => {
    const wrap = $("#napWrap"), jobId = Number(params.get("job")) || "";
    const u = me();
    if (!u) { needLogin(wrap, "Prijavi se za naročilo napotnice", "Napotnica je vezana na tvoj račun in veljaven status. Prijavi se ali se včlani.", "student"); return; }
    if (u.tip !== "student") { wrap.innerHTML = `<div class="card form-card stack"><p class="muted">Prijavljeni ste kot podjetje. Napotnice naročajo študenti; naročene napotnice za vaše oglase vidite v <a href="moj-racun.html">Mojem računu</a>.</p></div>`; return; }
    if (!u.status.veljaven && u.status.preverjanje && u.status.preverjanje.stanje === "caka") {
      wrap.innerHTML = `<div class="card form-card stack"><span class="tag tag-warn" style="align-self:flex-start">Status v preverjanju</span><h2>Počakaj na potrditev statusa</h2><p>Tvoje potrdilo o vpisu za ${esc(u.status.preverjanje.leto)} pregleduje skrbnik. Ko ga potrdi, dobiš e-pošto in lahko naročiš napotnico.</p><div class="form-actions"><a class="btn btn-outline" href="moj-racun.html">Moj račun</a></div></div>`;
      return;
    }
    if (!u.status.veljaven) {
      wrap.innerHTML = `<div class="card form-card stack"><span class="tag tag-warn" style="align-self:flex-start">${statusText(u)}</span><h2>Najprej podaljšaj status</h2><p>Napotnico lahko izdamo le z veljavnim statusom dijaka ali študenta. Podaljšanje traja približno 2 minuti, potem te vrnemo sem in podatki o delu ostanejo izbrani.</p><div class="form-actions"><a class="btn btn-primary" href="podaljsaj-status.html?next=napotnica${jobId ? "&job=" + jobId : ""}">Podaljšaj status</a></div></div>`;
      return;
    }
    const sel = $("#npDelo");
    sel.innerHTML = `<option value="">Izberi delo …</option>` + allJobs().map(j => `<option value="${j.id}">${esc(j.naziv)} – ${esc(j.podjetje)} (šifra ${j.id})</option>`).join("") + `<option value="drugo">Delo, ki ga ni na seznamu</option>`;
    sel.value = String(jobId || "");
    const other = $("#npOther");
    const syncOther = () => { other.hidden = sel.value !== "drugo"; $$("input", other).forEach(i => { i.required = sel.value === "drugo"; i.disabled = sel.value !== "drugo"; }); };
    sel.addEventListener("change", syncOther); syncOther();
    $("#npIme").value = fullName(u); $("#npEmail").value = u.email;
    const form = $("#napForm");
    const jobLabel = () => sel.value === "drugo" ? `${$("#npPodjetje").value} – ${$("#npNaziv").value}` : (jobById(sel.value) || {}).podjetje;
    wizard(form, {
      onStep: i => { if (i === 2) $("#npSummary").innerHTML = `<dt>Ime</dt><dd>${esc($("#npIme").value)}</dd><dt>Delodajalec</dt><dd>${esc(jobLabel())}</dd><dt>Začetek</dt><dd>${esc($("#npZacetek").value || "po dogovoru")}</dd><dt>EMŠO</dt><dd>${esc($("#npEmso").value.slice(0, 4))}•••••••••</dd><dt>Prevzem</dt><dd>${esc($("input[name=prevzem]:checked").value)}</dd>`; },
      onFinish: async () => {
        // EMŠO gre na strežnik, ki preveri kontrolno števko in ga shrani šifriranega (NFZ-05); v brskalniku se ne hrani
        const drugo = sel.value === "drugo";
        const n = await busy($("[data-next]", form), () => API.narociNapotnico({ delo_id: drugo ? null : Number(sel.value),
          podjetje: drugo ? $("#npPodjetje").value.trim() : "", naziv: drugo ? $("#npNaziv").value.trim() : "",
          ime: $("#npIme").value.trim(), emso: $("#npEmso").value, zacetek: $("#npZacetek").value,
          prevzem: $("input[name=prevzem]:checked").value }).catch(e => {
            if (e.data && e.data.preusmeri) location.href = e.data.preusmeri + "?next=napotnica" + (jobId ? "&job=" + jobId : "");
            throw e;
          }));
        if (!n) return;
        state.referrals.unshift(n);
        const st = esc(n.st);
        wrap.innerHTML = `<div class="card form-card">${successHTML("Napotnica je naročena", `Številka napotnice: <b>${st}</b>. Delodajalec jo prejme elektronsko, ti pa obvestilo po e-pošti, ko bo potrjena (običajno isti delovni dan).`, `<a class="btn btn-primary" href="moj-racun.html">Poglej v Mojem računu</a><a class="btn btn-outline" href="prosta-dela.html">Poišči še eno delo</a>`)}</div>`;
        toast("Napotnica je naročena.");
      }
    });
  };

  PAGES.calc = () => {
    let mode = "bruto";
    const p = SS.STOPNJE.prispevkiStudent;
    const run = () => {
      const urna = Math.max(0, parseFloat($("#cUrna").value) || 0), ure = Math.max(0, parseFloat($("#cUre").value) || 0);
      // isti modul kot na strežniku in v enotskih testih (js/izracun.js, TP-05)
      const r = mode === "neto" ? Izracun.izNeto(urna * ure, SS.STOPNJE) : Izracun.zasluzek(urna, ure, SS.STOPNJE);
      const pr = r.prispevki, neto = r.neto, bruto = r.bruto;
      if (!$("#cNeto")) $("#cOut").innerHTML = `
        <div class="result-row"><span>Bruto zaslužek</span><b id="cBruto"></b></div>
        <div class="result-row"><span>Prispevki (${(p * 100).toLocaleString("sl-SI")} %)</span><b id="cPr"></b></div>
        <div class="stack-sm" style="gap:2px"><span>Neto izplačilo</span><span class="result-total" id="cNeto"></span></div>`;
      $("#cBruto").textContent = eur(bruto); $("#cPr").textContent = "−" + eur(pr);
      tweenEur($("#cNeto"), neto);
      $("#cUrnaLbl").textContent = mode === "neto" ? "Neto urna postavka (€)" : "Bruto urna postavka (€)";
    };
    $$(".seg button").forEach(b => b.addEventListener("click", () => { mode = b.dataset.mode; $$(".seg button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); run(); }));
    $$("#calcForm input").forEach(i => i.addEventListener("input", run));
    $("#calcForm").addEventListener("submit", e => e.preventDefault());
    const j = params.get("job") && jobById(params.get("job")); if (j) $("#cUrna").value = j.urna;
    run();
  };

  PAGES.costCalc = () => {
    const d = SS.STOPNJE.dajatveDelodajalec;
    const run = () => {
      const urna = Math.max(0, parseFloat($("#kUrna").value) || 0), ure = Math.max(0, parseFloat($("#kUre").value) || 0), st = Math.max(1, parseInt($("#kSt").value) || 1);
      const k = Izracun.strosekPodjetja(urna * ure * st, SS.STOPNJE), bruto = k.bruto, daj = k.dajatve;
      if (!$("#kTot")) $("#kOut").innerHTML = `<div class="result-row"><span>Bruto za študente</span><b id="kBruto"></b></div><div class="result-row"><span>Dajatve in prispevki (${(d * 100).toLocaleString("sl-SI")} %)</span><b id="kDaj"></b></div><div class="stack-sm" style="gap:2px"><span>Skupni strošek podjetja</span><span class="result-total" id="kTot"></span></div><p class="small" style="color:#c8d6e8">Študent prejme neto <span id="kNeto"></span>.</p>`;
      $("#kBruto").textContent = eur(bruto); $("#kDaj").textContent = eur(daj);
      $("#kNeto").textContent = eur(Izracun.zasluzek(bruto, 1, SS.STOPNJE).neto);
      tweenEur($("#kTot"), k.skupaj);
    };
    $$("#costForm input").forEach(i => i.addEventListener("input", run));
    $("#costForm").addEventListener("submit", e => e.preventDefault());
    run();
  };

  PAGES.login = () => {
    if (me()) { location.replace(nextUrl("moj-racun.html")); return; }
    const fill = acc => { $("#lgEmail").value = acc.email; $("#lgPass").value = acc.geslo; $("#lgErr").hidden = true; $("#lgEmail").focus(); };
    $("#demoStudent").addEventListener("click", () => fill(SS.DEMO_ACCOUNTS[0]));
    $("#demoCompany").addEventListener("click", () => fill(SS.DEMO_ACCOUNTS[1]));
    const n = params.get("next"); if (n) $$("[data-keep-next]").forEach(a => a.href += "?next=" + encodeURIComponent(n));
    $("#loginForm").addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(e.target)) return;
      const btn = $("button[type=submit]", e.target); btn.disabled = true;
      try {
        const u = await API.prijava($("#lgEmail").value.trim(), $("#lgPass").value);
        try { sessionStorage.setItem(CACHE, JSON.stringify(u)); } catch (er) {}
        location.href = nextUrl("moj-racun.html");
      } catch (er) {
        btn.disabled = false;
        if (er.status === 401) { $("#lgErr").hidden = false; $("#lgPass").value = ""; $("#lgPass").focus(); } else toast(er.message);
      }
    });
  };

  let openUre = null;   // napotnica, pri kateri ima podjetje odprt vpis ur
  PAGES.account = () => {
    const u = me();
    if (!u) { location.replace("prijava.html?next=moj-racun.html"); return; }
    if (u.tip === "skrbnik") { location.replace("skrbnik.html"); return; }
    $("#logout").onclick = logout;
    const root = $("#accRoot");
    // Moji podatki: urejanje profila in menjava gesla
    const fld = (id, label, val, extra = "") => `<div class="field"><label for="${id}">${label}</label><input type="text" id="${id}" value="${esc(val || "")}" ${extra}></div>`;
    const profileCard = () => `<form class="card stack" id="podatki" novalidate>
        <h2 style="font-size:1.3rem">Moji podatki</h2>
        <div class="form-grid two">
          ${u.tip === "student"
            ? fld("pfIme", "Ime", u.ime, "required autocomplete=\"given-name\"") + fld("pfPriimek", "Priimek", u.priimek, "required autocomplete=\"family-name\"") + fld("pfTel", "Telefon", u.tel, "required inputmode=\"tel\" data-pattern=\"^\\+?[0-9]{8,12}$\" data-msg=\"Vpiši telefonsko številko, npr. 041123456.\"") + fld("pfSola", "Šola ali fakulteta", u.sola, "required")
            : fld("pfOseba", "Kontaktna oseba", u.oseba, "required") + fld("pfTel", "Telefon", u.tel, "required inputmode=\"tel\" data-pattern=\"^\\+?[0-9]{8,12}$\" data-msg=\"Vpiši telefonsko številko, npr. 022345678.\"") + `<div class="span-2">${fld("pfNaslov", "Naslov sedeža", u.naslov, "required")}</div>`}
          <div class="field span-2"><span class="label">E-pošta</span><span>${esc(u.email)} <span class="small muted">(za spremembo nas kontaktirajte)</span></span></div>
          <label class="check span-2"><input type="checkbox" id="pfObv" ${u.obvestila === false ? "" : "checked"}> Pošiljaj mi obvestila po e-pošti (prijave, napotnice, status)</label>
        </div>
        <details class="accordion"><summary>Spremeni geslo</summary><div class="acc-body form-grid two">
          <div class="field"><label for="pfOld">Trenutno geslo</label><input type="password" id="pfOld" autocomplete="current-password"></div>
          <div class="field"><label for="pfNew">Novo geslo</label><input type="password" id="pfNew" autocomplete="new-password" data-minlen="8"></div>
        </div></details>
        <div class="form-actions" style="margin-top:0"><button class="btn btn-primary" type="submit">Shrani podatke</button></div>
      </form>
      <div class="card stack" id="zasebnost">
        <h2 style="font-size:1.3rem">Moji podatki in zasebnost</h2>
        <p class="muted small">Po GDPR lahko kadar koli prenesete vse podatke, ki jih hranimo o vas, ali izbrišete račun skupaj s prijavami in napotnicami.</p>
        <div class="row" style="gap:10px;flex-wrap:wrap"><a class="btn btn-outline btn-sm" href="/api/me/izvoz" download>Prenesi moje podatke (JSON)</a><button class="btn btn-outline btn-sm" type="button" data-delete-account>Izbriši račun</button></div>
      </div>`;
    root.onsubmit = async e => {
      if (e.target.id !== "podatki") return;
      e.preventDefault(); if (!validate(e.target)) return;
      const nw = $("#pfNew").value;
      const podatki = u.tip === "student"
        ? { ime: $("#pfIme").value.trim(), priimek: $("#pfPriimek").value.trim(), sola: $("#pfSola").value.trim() }
        : { oseba: $("#pfOseba").value.trim(), naslov: $("#pfNaslov").value.trim() };
      podatki.tel = $("#pfTel").value.replace(/\s/g, "");
      podatki.obvestila = $("#pfObv").checked;
      if (nw) { podatki.staroGeslo = $("#pfOld").value; podatki.novoGeslo = nw; }
      const nu = await busy($("button[type=submit]", e.target), () => API.posodobiProfil(podatki));
      if (!nu) { if (nw) $("#pfOld").focus(); return; }
      Object.assign(u, nu); try { sessionStorage.setItem(CACHE, JSON.stringify(nu)); } catch (er) {}
      toast(nw ? "Podatki in geslo so shranjeni." : "Podatki so shranjeni."); PAGES.account(); refreshChrome();
    };
    // Izbris računa zahteva drugi klik (enako kot zavrnitev kandidata, ugotovitev U5)
    const deleteClick = async e => {
      const b = e.target.closest("[data-delete-account]"); if (!b) return false;
      if (!b.dataset.armed) {
        b.dataset.armed = "1"; b.textContent = "Res izbriši? Tega ni mogoče razveljaviti."; b.classList.add("btn-red"); b.classList.remove("btn-outline");
        setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "Izbriši račun"; b.classList.remove("btn-red"); b.classList.add("btn-outline"); } }, 5000);
        return true;
      }
      if (await busy(b, () => API.izbrisiRacun().then(() => true))) { try { sessionStorage.removeItem(CACHE); } catch (er) {} location.href = "index.html"; }
      return true;
    };
    const kpi = (label, val, sub, color) => `<div class="kpi"><span class="small muted">${label}</span><b${color ? ` style="font-size:1.05rem;color:${color}"` : ""}>${val}</b><span class="small muted">${sub}</span></div>`;
    const nav = items => `<nav class="dash-nav" aria-label="Moj račun">${items.map(x => `<a href="#${x[0]}">${x[1]}</a>`).join("")}</nav>`;

    if (u.tip === "student") {
      $("#accName").textContent = fullName(u);
      $("#accMeta").textContent = `Članska številka ${u.clanska} · ${u.sola || "šola ni vpisana"}`;
      const apps = state.applications.filter(a => a.studentId === u.id);
      const refs = state.referrals.filter(r => r.studentId === u.id);
      // Zaslužek po mesecih: pretekli meseci (vzorčni podatki) + ure, ki jih je podjetje vpisalo na napotnice (FZ-17)
      const MES = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Avg", "Sep", "Okt", "Nov", "Dec"], leto = String(new Date().getFullYear());
      const z = (u.zasluzki || []).map(x => [x[0], x[1]]);
      // bruto seštejemo po mesecih in neto izračunamo enkrat, da se zaokroži enako kot na napotnici
      const brutoMes = {};
      refs.forEach(n => (n.ure || []).filter(x => x.datum.startsWith(leto)).forEach(x => {
        const m = MES[Number(x.datum.slice(5, 7)) - 1]; brutoMes[m] = (brutoMes[m] || 0) + n.urna * x.ure;
      }));
      Object.entries(brutoMes).forEach(([m, b]) => {
        const neto = Izracun.zasluzek(Izracun.r2(b), 1, SS.STOPNJE).neto;
        const row = z.find(r => r[0] === m); if (row) row[1] = Izracun.r2(row[1] + neto); else z.push([m, neto]);
      });
      z.sort((a, b) => MES.indexOf(a[0]) - MES.indexOf(b[0]));
      const letos = Izracun.r2(z.reduce((s, x) => s + x[1], 0)), max = Math.max(...z.map(x => x[1]), 1);
      const pv = u.status.preverjanje, caka = pv && pv.stanje === "caka";
      const favJobs = state.favs.map(id => jobById(id)).filter(Boolean);
      root.innerHTML = `<div class="dash">${nav([["pregled", "Pregled"], ["prijave", "Prijave na dela"], ["napotnice", "Napotnice"], ["priljubljena", "Priljubljena dela"], ["zasluzek", "Zaslužek"], ["podatki", "Moji podatki"]])}
        <div class="stack">
          ${caka ? `<div class="status-banner"><span><b>Potrdilo o vpisu za ${esc(pv.leto)} čaka na pregled</b> (oddano ${esc(pv.datum)}). Status bo veljaven, ko ga potrdi skrbnik.</span></div>`
            : pv && pv.stanje === "zavrnjen" && !u.status.veljaven ? `<div class="status-banner"><span><b>Potrdilo ni bilo potrjeno:</b> ${esc(pv.razlog)}</span><a class="btn btn-primary btn-sm" href="podaljsaj-status.html">Naloži novo potrdilo</a></div>`
            : u.status.veljaven ? "" : `<div class="status-banner"><span><b>${statusText(u)}.</b> Brez veljavnega statusa ne moreš naročiti napotnice.</span><a class="btn btn-primary btn-sm" href="podaljsaj-status.html">Podaljšaj status</a></div>`}
          ${apps.some(a => a.status === "Sprejeta") && !refs.length ? `<div class="status-banner ok"><span><b>Delodajalec te je izbral!</b> Naroči napotnico, preden začneš z delom.</span><a class="btn btn-primary btn-sm" href="napotnica.html?job=${apps.find(a => a.status === "Sprejeta").jobId}">Naroči napotnico</a></div>` : ""}
          <div id="pregled"><div class="kpis">
            ${kpi("Status", u.status.veljaven ? "Veljaven" : caka ? "V preverjanju" : "Potekel", u.status.veljaven ? "do " + u.status.do : caka ? "potrdilo za " + esc(pv.leto) : u.status.do, u.status.veljaven ? "var(--ok)" : "var(--warn)")}
            ${kpi("Prijave na dela", apps.length, `${apps.filter(a => a.status === "Sprejeta").length} sprejetih`)}
            ${kpi("Napotnice", refs.length, "naročene")}
            ${kpi("Neto zaslužek " + leto, eur(letos), z.length ? `${z[0][0].toLowerCase()}–${z[z.length - 1][0].toLowerCase()}` : "še ni izplačil")}
          </div></div>
          <div class="card stack" id="prijave">
            <div class="row between"><h2 style="font-size:1.3rem">Moje prijave na dela</h2><a class="btn btn-outline btn-sm" href="prosta-dela.html">Poišči delo</a></div>
            ${apps.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Delo</th><th>Podjetje</th><th>Oddano</th><th>Stanje</th><th></th></tr></thead><tbody>
              ${apps.map(a => { const j = jobById(a.jobId) || {}; return `<tr><td><a href="delo.html?id=${a.jobId}">${esc(j.naziv || "Delo " + a.jobId)}</a></td><td>${esc(j.podjetje || "")}</td><td>${esc(a.datum)}</td><td><span class="tag ${statusBadge(a.status)}">${esc(a.status)}</span></td>
                <td>${a.status === "Sprejeta" ? `<a class="btn btn-primary btn-sm" href="napotnica.html?job=${a.jobId}">Napotnica</a>` : a.status === "Oddana" ? `<button class="link-btn small" data-withdraw="${a.id}">Umakni</button>` : ""}</td></tr>`; }).join("")}
              </tbody></table></div>` : `<p class="muted">Še nisi oddal nobene prijave. <a href="prosta-dela.html">Poglej prosta dela</a>.</p>`}
          </div>
          <div class="card stack" id="napotnice">
            <div class="row between"><h2 style="font-size:1.3rem">Moje napotnice</h2><a class="btn btn-primary btn-sm" href="napotnica.html">Nova napotnica</a></div>
            <div class="table-wrap"><table class="tbl"><thead><tr><th>Številka</th><th>Delodajalec</th><th>Datum</th><th>Stanje</th><th class="num">Ure</th><th class="num">Neto</th></tr></thead><tbody>
              ${refs.length ? refs.map(n => `<tr><td>${esc(n.st)}</td><td>${esc(n.podjetje)}</td><td>${esc(n.datum)}</td><td><span class="tag ${n.status === "Potrjena" ? "tag-ok" : "tag-warn"}">${esc(n.status)}</span></td>
                <td class="num">${n.skupajUr ? String(n.skupajUr).replace(".", ",") + " h" : "–"}</td><td class="num">${n.skupajUr ? eur(n.zasluzek.neto) : "–"}</td></tr>`).join("")
                : `<tr><td colspan="6" class="muted">Še nimaš naročenih napotnic.</td></tr>`}
            </tbody></table></div>
            ${refs.filter(n => n.ure && n.ure.length).map(n => `<details class="accordion"><summary>Vpisane ure – ${esc(n.st)} (${esc(n.podjetje)})</summary><div class="acc-body stack-sm">
              <ul class="ure-list">${n.ure.map(x => `<li><span>${esc(slDatum(x.datum))}</span><b>${String(x.ure).replace(".", ",")} h</b></li>`).join("")}</ul>
              <p class="small muted">${String(n.skupajUr).replace(".", ",")} h × ${eur(n.urna)} = <b>${eur(n.zasluzek.bruto)}</b> bruto, prispevki ${eur(n.zasluzek.prispevki)}, neto <b>${eur(n.zasluzek.neto)}</b>.</p></div></details>`).join("")}
          </div>
          <div class="card stack" id="priljubljena">
            <div class="row between"><h2 style="font-size:1.3rem">Priljubljena dela</h2><span class="small muted">${favJobs.length} shranjenih</span></div>
            ${favJobs.length ? `<div class="job-list cols">${favJobs.map(jobCard).join("")}</div>`
              : `<p class="muted">Dela shraniš s srčkom na kartici dela. <a href="prosta-dela.html">Poglej prosta dela</a>.</p>`}
          </div>
          <div class="card stack" id="zasluzek">
            <div class="row between"><h2 style="font-size:1.3rem">Neto zaslužek po mesecih</h2><span class="small muted">v evrih</span></div>
            ${z.length ? `<div class="bars">${z.map((x, k) => `<div class="bar ${k === z.length - 1 ? "cur" : ""}" title="${x[0]}: ${eur(x[1])}"><span class="v">${Math.round(x[1])}</span><i style="height:${Math.max(2, (x[1] / max) * 110)}px;--i:${k}"></i>${x[0]}</div>`).join("")}</div>`
              : `<p class="muted">Ko boš opravil prvo delo, boš tukaj videl zaslužek po mesecih.</p>`}
          </div>
          ${profileCard()}
        </div></div>`;
      root.onclick = async e => {
        if (await deleteClick(e)) return;
        const b = e.target.closest("[data-withdraw]"); if (!b) return;
        if (!(await busy(b, () => API.umakniPrijavo(b.dataset.withdraw).then(() => true)))) return;
        state.applications = state.applications.filter(a => String(a.id) !== b.dataset.withdraw);
        toast("Prijava je umaknjena."); PAGES.account(); refreshChrome();
      };
      return;
    }

    // Podjetje
    $("#accName").textContent = u.naziv;
    $("#accMeta").textContent = `Poslovni partner · ${u.oseba || ""} · ${u.email}`;
    const jobs = companyJobs(u), ids = jobs.map(j => j.id);
    const apps = state.applications.filter(a => ids.includes(a.jobId));
    const refs = state.referrals.filter(r => ids.includes(r.jobId));
    const nove = apps.filter(a => a.status === "Oddana").length;
    const fmtH = h => String(h).replace(".", ",") + " h";
    const urePanel = n => `<div class="ure-panel">
        <form class="ure-form" data-ure-form="${n.id}" novalidate>
          <div class="field"><label for="ureD${n.id}">Datum</label><input type="date" id="ureD${n.id}" max="${isoDanes()}" value="${isoDanes()}" required></div>
          <div class="field"><label for="ureH${n.id}">Opravljene ure</label><input type="number" id="ureH${n.id}" min="0.5" max="16" step="0.5" value="8" required></div>
          <button class="btn btn-primary btn-sm" type="submit">Vpiši ure</button>
        </form>
        ${n.ure.length ? `<ul class="ure-list">${n.ure.map(x => `<li><span>${esc(slDatum(x.datum))} · <b>${fmtH(x.ure)}</b></span><button class="link-btn small" type="button" data-ure-del="${n.id}:${x.id}">Izbriši</button></li>`).join("")}</ul>
          <p class="small">Skupaj ${fmtH(n.skupajUr)} × ${eur(n.urna)} = <b>${eur(n.zasluzek.bruto)}</b> bruto. Študent prejme <b>${eur(n.zasluzek.neto)}</b> neto, vaš strošek z dajatvami je <b>${eur(Izracun.strosekPodjetja(n.zasluzek.bruto, SS.STOPNJE).skupaj)}</b>.</p>`
          : `<p class="small muted">Ure vpišete po dnevih. Če isti dan vpišete znova, se vpis popravi.</p>`}
      </div>`;
    root.innerHTML = `<div class="dash">${nav([["pregled", "Pregled"], ["prijave", "Prijave kandidatov"], ["oglasi", "Moji oglasi"], ["napotnice", "Napotnice"], ["podatki", "Podatki podjetja"]])}
      <div class="stack">
        ${u.odobren === false ? `<div class="status-banner"><span><b>Račun čaka na odobritev skrbnika.</b> Oglase boste lahko oddali, ko vas odobrimo (običajno isti delovni dan). O odobritvi vas obvestimo po e-pošti.</span></div>` : ""}
        <div id="pregled"><div class="kpis">
          ${kpi("Aktivni oglasi", jobs.filter(j => j.aktiven !== false).length, "objavljeni")}
          ${kpi("Nove prijave", nove, "čakajo na odgovor")}
          ${kpi("Sprejeti kandidati", apps.filter(a => a.status === "Sprejeta").length, "skupaj")}
          ${kpi("Napotnice", refs.length, "za vaše oglase")}
        </div></div>
        <div class="card stack" id="prijave">
          <h2 style="font-size:1.3rem">Prijave kandidatov</h2>
          ${apps.length ? apps.map(a => { const j = jobById(a.jobId) || {}; return `<div class="file-row" style="align-items:flex-start;flex-wrap:wrap">
              <span class="stack-sm" style="gap:2px;flex:1 1 260px"><b>${esc(a.ime)}</b><span class="small muted">za »${esc(j.naziv || "")}« · ${esc(a.datum)}</span>
                ${a.sporocilo ? `<span class="small">»${esc(a.sporocilo)}«</span>` : ""}
                ${a.status === "Sprejeta" ? `<span class="small">Kontakt: <b>${esc(a.tel)}</b> · <b>${esc(a.email)}</b></span>` : ""}</span>
              ${a.status === "Oddana" ? `<span class="row" style="gap:8px"><button class="btn btn-primary btn-sm" data-decide="Sprejeta" data-id="${a.id}">Sprejmi</button><button class="btn btn-outline btn-sm" data-decide="Zavrnjena" data-id="${a.id}">Zavrni</button></span>`
                : `<span class="tag ${statusBadge(a.status)}">${esc(a.status)}</span>`}
            </div>`; }).join("") : `<p class="muted">Na vaše oglase še ni prijav.</p>`}
        </div>
        <div class="card stack" id="oglasi">
          <div class="row between"><h2 style="font-size:1.3rem">Moji oglasi</h2><a class="btn btn-red btn-sm" href="oddaja-oglasa.html">Nov oglas</a></div>
          ${jobs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Oglas</th><th>Objavljeno</th><th class="num">Prijave</th><th>Stanje</th><th></th></tr></thead><tbody>
            ${jobs.map(j => `<tr><td><a href="delo.html?id=${j.id}">${esc(j.naziv)}</a><br><span class="small muted">Šifra ${j.id} · ${eur(j.urna)}/h</span></td><td>${esc(j.objavljeno)}</td><td class="num">${apps.filter(a => a.jobId === j.id).length}</td>
              <td><span class="tag ${j.aktiven === false ? "tag-red" : "tag-ok"}">${j.aktiven === false ? "Zaključen" : "Aktiven"}</span></td>
              <td>${j.ownerId === u.id ? `<span class="row" style="gap:10px"><a class="small" href="oddaja-oglasa.html?uredi=${j.id}">Uredi</a><button class="link-btn small" data-toggle-job="${j.id}">${j.aktiven === false ? "Ponovno objavi" : "Zaključi"}</button></span>` : ""}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="muted">Še nimate oglasov. <a href="oddaja-oglasa.html">Oddajte prvi oglas</a>.</p>`}
        </div>
        <div class="card stack" id="napotnice">
          <h2 style="font-size:1.3rem">Napotnice za vaše oglase</h2>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Številka</th><th>Študent</th><th>Delo</th><th>Stanje</th></tr></thead><tbody>
            ${refs.length ? refs.map(n => `<tr><td>${esc(n.st)}</td><td>${esc(n.ime || "")}</td><td>${esc((jobById(n.jobId) || {}).naziv || "")}</td><td>${n.status === "V obdelavi" ? `<button class="btn btn-primary btn-sm" data-confirm-ref="${n.id}">Potrdi</button>`
              : `<span class="row" style="gap:10px;flex-wrap:wrap"><span class="tag tag-ok">${esc(n.status)}</span><button class="link-btn small" type="button" data-ure-toggle="${n.id}" aria-expanded="${openUre === n.id}">${n.skupajUr ? "Ure: " + fmtH(n.skupajUr) : "Vpiši ure"}</button></span>`}</td></tr>
              ${n.status === "Potrjena" && openUre === n.id ? `<tr><td colspan="4">${urePanel(n)}</td></tr>` : ""}`).join("")
              : `<tr><td colspan="4" class="muted">Ko izbrani študent naroči napotnico, jo boste videli tukaj.</td></tr>`}
          </tbody></table></div>
        </div>
        ${profileCard()}
      </div></div>`;
    // FZ-17: vpis ur (obrazec v razširjeni vrstici napotnice)
    const profilSubmit = root.onsubmit;
    root.onsubmit = async e => {
      const f = e.target.closest("[data-ure-form]"); if (!f) return profilSubmit(e);
      e.preventDefault(); if (!validate(f)) return;
      const id = Number(f.dataset.ureForm), n = state.referrals.find(x => x.id === id);
      const nn = await busy($("button[type=submit]", f), () => API.vpisiUre(id, $(`#ureD${id}`).value, Number($(`#ureH${id}`).value)));
      if (!nn) return;
      Object.assign(n, nn); toast("Ure so vpisane. Študent jih vidi v svojem računu."); PAGES.account();
    };
    root.onclick = async e => {
      if (await deleteClick(e)) return;
      const ut = e.target.closest("[data-ure-toggle]"), ud = e.target.closest("[data-ure-del]");
      if (ut) { const id = Number(ut.dataset.ureToggle); openUre = openUre === id ? null : id; PAGES.account(); if (openUre) $(`#ureH${id}`).focus(); return; }
      if (ud) {
        const [nid, uid] = ud.dataset.ureDel.split(":").map(Number), n = state.referrals.find(x => x.id === nid);
        const nn = await busy(ud, () => API.izbrisiUre(nid, uid)); if (!nn) return;
        Object.assign(n, nn); toast("Vpis je izbrisan."); PAGES.account(); return;
      }
      const d = e.target.closest("[data-decide]"), t = e.target.closest("[data-toggle-job]"), r = e.target.closest("[data-confirm-ref]");
      if (d && d.dataset.decide === "Zavrnjena" && !d.dataset.armed) {
        // Zavrnitev zahteva drugi klik, da je kandidat ne zavrne po nesreči (ugotovitev U5)
        d.dataset.armed = "1"; d.textContent = "Res zavrni?"; d.classList.add("btn-red"); d.classList.remove("btn-outline");
        setTimeout(() => { if (d.isConnected) { delete d.dataset.armed; d.textContent = "Zavrni"; d.classList.remove("btn-red"); d.classList.add("btn-outline"); } }, 4000);
        return;
      }
      if (d) {
        const a = state.applications.find(x => String(x.id) === d.dataset.id);
        const na = await busy(d, () => API.odlociPrijavo(a.id, d.dataset.decide)); if (!na) return;
        Object.assign(a, na); toast(a.status === "Sprejeta" ? `${a.ime} je sprejet(a). Študent to vidi v svojem računu.` : "Prijava je zavrnjena.");
      } else if (t) {
        const j = state.jobs.find(x => String(x.id) === t.dataset.toggleJob);
        const nj = await busy(t, () => API.aktivenOglas(j.id, j.aktiven === false)); if (!nj) return;
        Object.assign(j, nj); toast(j.aktiven ? "Oglas je ponovno objavljen." : "Oglas je zaključen in ni več med prostimi deli.");
      } else if (r) {
        const n = state.referrals.find(x => String(x.id) === r.dataset.confirmRef);
        const nn = await busy(r, () => API.potrdiNapotnico(n.id)); if (!nn) return;
        Object.assign(n, nn); toast("Napotnica je potrjena.");
      } else return;
      PAGES.account(); refreshChrome();
    };
  };

  /* FZ-16: pregled za skrbnika. Dostop preverja strežnik (403 za druge vloge). */
  PAGES.admin = async () => {
    const root = $("#admRoot"), u = me();
    $("#logout").onclick = logout;
    if (!u || u.tip !== "skrbnik") {
      root.innerHTML = `<div class="card form-card stack"><h2>Dostop imajo samo skrbniki</h2><p class="muted">Prijavite se z računom skrbnika.</p><div class="form-actions"><a class="btn btn-primary" href="prijava.html?next=skrbnik.html">Prijava</a></div></div>`;
      $("#logout").hidden = !u; return;
    }
    const p = await busy(null, () => API.skrbnik.pregled()); if (!p) return;
    const kpi = (label, val) => `<div class="kpi"><span class="small muted">${label}</span><b>${val}</b></div>`;
    const kats = ["Pomembno", "Za študente", "Za podjetja", "Nagradna igra", "Obvestilo"];
    root.innerHTML = `<div class="stack">
      <div class="kpis">${kpi("Uporabniki", p.stevilke.uporabniki)}${kpi("Oglasi", p.stevilke.dela)}${kpi("Prijave", p.stevilke.prijave)}${kpi("Napotnice", p.stevilke.napotnice)}</div>
      <div class="card stack" id="potrdila">
        <div class="row between"><h2 style="font-size:1.3rem">Potrdila o vpisu</h2><span class="tag ${p.statusi.length ? "tag-warn" : "tag-ok"}">${p.statusi.length} čaka</span></div>
        ${p.statusi.length ? p.statusi.map(s => `<div class="adm-row">
            <span class="stack-sm" style="gap:2px;flex:1 1 260px"><b>${esc(s.student)}</b><span class="small muted">${esc(s.email)} · ${esc(s.clanska)} · oddano ${esc(s.datum)}</span>
              <span class="small">Šolsko leto <b>${esc(s.leto)}</b> · ${esc(s.sola || "šola ni vpisana")}</span>
              ${s.imaDatoteko ? `<a class="small" href="/api/skrbnik/statusi/${s.id}/potrdilo" target="_blank" rel="noopener">Odpri potrdilo (${esc(s.datoteka || "datoteka")})</a>` : `<span class="small muted">Potrdilo ni priloženo.</span>`}</span>
            <span class="acts"><button class="btn btn-primary btn-sm" type="button" data-st-ok="${s.id}">Potrdi status</button>
              <input class="razlog" type="text" id="razlog${s.id}" aria-label="Razlog zavrnitve" placeholder="Razlog zavrnitve, npr. potrdilo je za lansko leto">
              <button class="btn btn-outline btn-sm" type="button" data-st-no="${s.id}">Zavrni</button></span>
          </div>`).join("") : `<p class="muted">Ni potrdil, ki bi čakala na pregled.</p>`}
      </div>
      <div class="card stack" id="podjetja">
        <div class="row between"><h2 style="font-size:1.3rem">Nova podjetja</h2><span class="tag ${p.podjetja.length ? "tag-warn" : "tag-ok"}">${p.podjetja.length} čaka</span></div>
        ${p.podjetja.length ? p.podjetja.map(c => `<div class="adm-row">
            <span class="stack-sm" style="gap:2px;flex:1 1 260px"><b>${esc(c.naziv)}</b><span class="small muted">Davčna ${esc(c.davcna || "–")} · ${esc(c.dejavnost || "dejavnost ni vpisana")} · vpis ${esc(c.datum)}</span>
              <span class="small">${esc(c.oseba)} · ${esc(c.email)} · ${esc(c.tel || "")} · ${esc(c.naslov)}</span></span>
            <span class="acts"><button class="btn btn-primary btn-sm" type="button" data-co-ok="${c.id}">Odobri</button><button class="btn btn-outline btn-sm" type="button" data-co-no="${c.id}">Zavrni in izbriši</button></span>
          </div>`).join("") : `<p class="muted">Ni podjetij, ki bi čakala na odobritev.</p>`}
      </div>
      <div class="card stack" id="novice">
        <h2 style="font-size:1.3rem">Novice</h2>
        <form class="stack" id="newsForm" novalidate>
          <div class="form-grid two">
            <div class="field"><label for="nvNaslov">Naslov</label><input type="text" id="nvNaslov" maxlength="200" required></div>
            <div class="field"><label for="nvKat">Kategorija</label><select id="nvKat">${kats.map(k => `<option>${k}</option>`).join("")}</select></div>
            <div class="field span-2"><label for="nvBesedilo">Besedilo</label><textarea id="nvBesedilo" maxlength="1000" required></textarea></div>
          </div>
          <div class="form-actions" style="margin-top:0"><button class="btn btn-primary" type="submit">Objavi novico</button></div>
        </form>
        ${p.novice.map(n => `<div class="adm-row"><span class="stack-sm" style="gap:2px;flex:1 1 260px"><b>${esc(n.naslov)}</b><span class="small muted">${esc(n.datum)} · ${esc(n.kat)}</span></span>
          <span class="acts"><button class="link-btn small" type="button" data-nv-del="${n.id}">Izbriši</button></span></div>`).join("")}
      </div>
    </div>`;
    root.onclick = async e => {
      const b = e.target.closest("button"); if (!b || b.type === "submit") return;
      let ok = null, msg = "Shranjeno. Uporabnik je obveščen po e-pošti.";
      if (b.dataset.nvDel) msg = "Novica je izbrisana.";
      if (b.dataset.stOk) ok = await busy(b, () => API.skrbnik.odlociStatus(b.dataset.stOk, "potrdi"));
      else if (b.dataset.stNo) {
        const r = $(`#razlog${b.dataset.stNo}`);
        if (!r.value.trim()) { toast("Vpiši razlog zavrnitve, da ga študent razume."); r.focus(); return; }
        ok = await busy(b, () => API.skrbnik.odlociStatus(b.dataset.stNo, "zavrni", r.value.trim()));
      }
      else if (b.dataset.coOk) ok = await busy(b, () => API.skrbnik.odobriPodjetje(b.dataset.coOk, true));
      else if (b.dataset.coNo) {
        if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Res zavrni?"; b.classList.add("btn-red"); return; }
        ok = await busy(b, () => API.skrbnik.odobriPodjetje(b.dataset.coNo, false));
      }
      else if (b.dataset.nvDel) ok = await busy(b, () => API.skrbnik.izbrisiNovico(b.dataset.nvDel).then(() => true));
      else return;
      if (ok) { toast(msg); PAGES.admin(); }
    };
    root.onsubmit = async e => {
      e.preventDefault(); if (!validate(e.target)) return;
      const n = await busy($("button[type=submit]", e.target), () => API.skrbnik.objaviNovico({ naslov: $("#nvNaslov").value.trim(), kat: $("#nvKat").value, povzetek: $("#nvBesedilo").value.trim() }));
      if (n) { toast("Novica je objavljena na strani Novice in na začetni strani."); PAGES.admin(); }
    };
  };

  PAGES.jobPost = () => {
    const u = me();
    if (!u || u.tip !== "podjetje") {
      needLogin($("#postWrap"), u ? "Oglase oddajajo podjetja" : "Prijavite se kot podjetje",
        u ? "Prijavljeni ste kot študent. Za oddajo oglasa se odjavite in prijavite z računom podjetja." : "Za oddajo oglasa potrebujete račun poslovnega partnerja. Vpis traja 2 minuti.", "podjetje");
      return;
    }
    if (u.odobren === false)
      $("#postForm").insertAdjacentHTML("afterbegin", `<div class="notice warn" style="margin-bottom:16px"><b>Vaš račun čaka na odobritev skrbnika.</b> Oglas lahko pripravite, objavite pa ga boste lahko po odobritvi.</div>`);
    $("#ogPodjetje").value = u.naziv; $("#ogDavcna").value = u.davcna || ""; $("#ogOseba").value = u.oseba || ""; $("#ogEmail").value = u.email;
    const katSel = $("#ogKat"); katSel.innerHTML = `<option value="">Izberi …</option>` + SS.KATEGORIJE.map(k => `<option>${k}</option>`).join("");
    const regSel = $("#ogRegija"); regSel.innerHTML = SS.REGIJE.map(k => `<option>${k}</option>`).join("");
    const prev = () => {
      const j = { id: "nova", naziv: $("#ogNaziv").value || "Naziv dela", podjetje: $("#ogPodjetje").value || "Vaše podjetje", kraj: $("#ogKraj").value || "Kraj dela", cas: $("#ogCas").value || "Delovni čas", urna: parseFloat($("#ogUrna").value) || 0, kat: katSel.value || "Vrsta dela", dijaki: $("#ogDijaki").checked, objavljeno: "danes" };
      $("#ogPreview").innerHTML = jobCard(j).replace(/href="[^"]*"/, 'href="#" tabindex="-1" aria-hidden="true"').replace("Šifra nova", "Predogled");
      // Delodajalec takoj vidi strošek in kaj dobi študent (testiranje s personami, ugotovitev U3)
      $("#ogCost").innerHTML = j.urna > 0
        ? `Vas stane <b>${eur(j.urna * (1 + SS.STOPNJE.dajatveDelodajalec))}</b> na uro z dajatvami. Študent prejme <b>${eur(j.urna * (1 - SS.STOPNJE.prispevkiStudent))}</b> neto. <a href="izracun-stroska.html">Podroben izračun</a>`
        : "Najmanj zakonska minimalna urna postavka.";
    };
    // Urejanje obstoječega oglasa (?uredi=šifra) – samo za oglase tega podjetja
    const editing = params.get("uredi") ? state.jobs.find(j => String(j.id) === params.get("uredi") && j.ownerId === u.id) : null;
    if (editing) {
      $("h1").textContent = "Uredi oglas"; $("#ogNaziv").value = editing.naziv; katSel.value = editing.kat; regSel.value = editing.regija;
      $("#ogKraj").value = editing.kraj; $("#ogUrna").value = editing.urna; $("#ogCas").value = editing.cas; $("#ogOpis").value = editing.opis;
      $("#ogDijaki").checked = editing.dijaki; $("#postForm button[type=submit]").textContent = "Shrani spremembe";
    }
    $$("#postForm input, #postForm select, #postForm textarea").forEach(el => el.addEventListener("input", prev));
    prev();
    $("#postForm").addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(e.target)) return;
      const oglas = { naziv: $("#ogNaziv").value.trim(), kat: katSel.value, regija: regSel.value, kraj: $("#ogKraj").value.trim(),
        urna: parseFloat($("#ogUrna").value) || 0, cas: $("#ogCas").value.trim(), opis: $("#ogOpis").value.trim(), dijaki: $("#ogDijaki").checked };
      const btn = $("button[type=submit]", e.target);
      if (editing) {
        const nj = await busy(btn, () => API.urediOglas(editing.id, oglas)); if (!nj) return;
        Object.assign(editing, nj);
        $("#postWrap").innerHTML = `<div class="card form-card">${successHTML("Oglas je posodobljen", `Spremembe oglasa »${esc(editing.naziv)}« (šifra ${editing.id}) so takoj vidne med prostimi deli.`, `<a class="btn btn-primary" href="delo.html?id=${editing.id}">Poglej oglas</a><a class="btn btn-outline" href="moj-racun.html#oglasi">Moji oglasi</a>`)}</div>`;
        window.scrollTo({ top: 0 }); return;
      }
      const j = await busy(btn, () => API.oddajOglas(oglas)); if (!j) return;
      state.jobs.unshift(j);
      $("#postWrap").innerHTML = `<div class="card form-card">${successHTML("Oglas je objavljen", `Oglas »${esc(j.naziv)}« (šifra ${j.id}) je zdaj med prostimi deli. Prijave kandidatov boste videli v Mojem računu.`, `<a class="btn btn-primary" href="delo.html?id=${j.id}">Poglej oglas</a><a class="btn btn-outline" href="moj-racun.html#oglasi">Moji oglasi</a>`)}</div>`;
      window.scrollTo({ top: 0 });
    });
  };

  PAGES.partner = () => {
    if (me()) { $("#partnerWrap").innerHTML = `<div class="card form-card stack"><h2>Že ste prijavljeni</h2><p class="muted">Prijavljeni ste kot ${esc(fullName(me()))}. Za nov račun podjetja se najprej odjavite.</p><div class="form-actions"><a class="btn btn-primary" href="moj-racun.html">Moj račun</a></div></div>`; return; }
    $("#partnerForm").addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(e.target)) return;
      const email = $("#ptEmail").value.trim();
      const u = await busy($("button[type=submit]", e.target), () => API.registracija({ vloga: "podjetje", email, geslo: $("#ptGeslo").value,
        naziv: $("#ptNaziv").value.trim(), davcna: $("#ptDavcna").value.replace(/\s/g, ""), tel: $("#ptTel").value.replace(/\s/g, ""),
        profil: { maticna: $("#ptMaticna").value.trim(), naslov: $("#ptNaslov").value.trim(), dejavnost: $("#ptDejavnost").value.trim(), oseba: $("#ptOseba").value.trim() } }));
      if (!u) return;
      await reload(); refreshChrome();
      $("#partnerWrap").innerHTML = `<div class="card form-card">${successHTML("Račun podjetja je ustvarjen", `Dobrodošli, ${esc(u.naziv)}! Prijavljeni ste in lahko takoj objavite oglas. Pogodbo o sodelovanju boste prejeli na ${esc(email)}.`, `<a class="btn btn-red" href="${esc(nextUrl("oddaja-oglasa.html"))}">Oddaj prvi oglas</a><a class="btn btn-outline" href="moj-racun.html">Moj račun</a>`)}</div>`;
      window.scrollTo({ top: 0 });
    });
  };

  PAGES.news = () => {
    const kats = ["Vse", ...new Set(SS.NEWS.map(n => n.kat))];
    let cur = "Vse";
    const chips = $("#newsChips");
    chips.innerHTML = kats.map(k => `<button type="button" class="chip" aria-pressed="${k === cur}" data-k="${k}">${k}</button>`).join("");
    const run = () => {
      $("#newsList").innerHTML = SS.NEWS.filter(n => cur === "Vse" || n.kat === cur).map(n => `<article class="news-card" id="n${n.id}"><time>${n.datum}</time><span class="tag" style="justify-self:start">${esc(n.kat)}</span><h3>${esc(n.naslov)}</h3><p class="muted">${esc(n.povzetek)}</p></article>`).join("");
      $$(".chip", chips).forEach(c => c.setAttribute("aria-pressed", String(c.dataset.k === cur)));
    };
    chips.addEventListener("click", e => { const c = e.target.closest(".chip"); if (c) { cur = c.dataset.k; run(); } });
    run();
  };

  PAGES.offices = () => {
    $("#offices").innerHTML = SS.OFFICES.map(o => `
      <article class="card office">
        <h3>${esc(o.mesto)}</h3>
        <p class="meta"><span>${I.pin}${esc(o.naslov)}</span></p>
        <dl class="hours">${o.urnik.map(u => `<dt>${u[0]}</dt><dd>${u[1]}</dd>`).join("")}</dl>
        <p class="small">Telefon: <b>${esc(o.tel)}</b></p>
        <a class="btn btn-outline btn-sm" style="justify-self:start" href="https://www.google.com/maps/search/${encodeURIComponent(o.naslov)}" target="_blank" rel="noopener">Pokaži na zemljevidu</a>
      </article>`).join("");
  };

  PAGES.contact = () => {
    $("#contactForm").addEventListener("submit", e => {
      e.preventDefault(); if (!validate(e.target)) return;
      e.target.outerHTML = successHTML("Sporočilo je poslano", "Odgovorili vam bomo v 1 delovnem dnevu.", `<a class="btn btn-outline" href="index.html">Na začetno stran</a>`);
    });
  };

  PAGES.reset = () => {
    const zeton = params.get("zeton");
    let demo = null;
    const showNew = () => { $("#resetForm").hidden = true; $("#resetSent").hidden = true; $("#newPassForm").hidden = false; $("#rsFor").textContent = "svoj račun"; $("#rsGeslo").focus(); };
    if (zeton) showNew();   // odprta povezava iz e-pošte
    $("#resetForm").addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(e.target)) return;
      // Strežnik vrne isto sporočilo ne glede na to, ali račun obstaja, zato stran ne izda registriranih naslovov
      const r = await busy($("button[type=submit]", e.target), () => API.pozabljeno($("#rsEmail").value.trim())); if (!r) return;
      demo = r.demoPovezava || null;
      e.target.hidden = true; $("#resetSent").hidden = false;
    });
    $("#resetOpen").addEventListener("click", () => {
      if (demo) location.href = demo;
      else toast("Povezavo za ponastavitev smo poslali na vaš e-naslov (če račun obstaja).");
    });
    $("#newPassForm").addEventListener("submit", async e => {
      e.preventDefault(); if (!validate(e.target)) return;
      const u = await busy($("button[type=submit]", e.target), () => API.ponastavi(zeton, $("#rsGeslo").value)); if (!u) return;
      try { sessionStorage.setItem(CACHE, JSON.stringify(u)); } catch (er) {}
      location.href = "moj-racun.html";
    });
  };

  PAGES.docs = () => {
    $$("[data-download]").forEach(b => b.addEventListener("click", () => toast("V prototipu prenos dokumentov ni na voljo.")));
  };

  /* ---------- Zagon ---------- */
  mountChrome();
  const start = async () => {
    mountBottom();
    try { await reload(); refreshChrome(); }
    catch (e) { toast("Strežnik se zaganja ali ni dosegljiv. Poskusite znova čez nekaj sekund."); }
    const page = document.body.dataset.page;
    if (PAGES[page]) PAGES[page]();
    setupReveal();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
