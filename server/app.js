/* Express aplikacija: REST API (dokumentacija 7.3) in statične strani iz public/. Uvozijo jo tudi testi. */
const path = require("node:path");
const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const db = require("./db");
const { uporabnik, samoJson } = require("./auth");
const PUB = path.join(__dirname, "..", "public");

const app = express();
app.set("trust proxy", 1);                       // za posrednikom gostitelja (HTTPS)
app.disable("x-powered-by");
app.use(helmet());                                // varnostne glave (NFZ-04)
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(uporabnik);

app.use("/api", samoJson);
app.get("/api/zdravje", async (req, res) => { await db.raw("select 1"); res.json({ ok: true }); });
app.use("/api/auth", require("./routes/auth"));
app.use("/api", require("./routes/me"));          // /api/stanje, /api/me
app.use("/api/dela", require("./routes/dela"));
app.use("/api/prijava", require("./routes/prijave"));
app.use("/api/napotnica", require("./routes/napotnice"));
app.use("/api/status", require("./routes/status"));
app.use("/api/priljubljena", require("./routes/priljubljena"));
app.use("/api/skrbnik", require("./routes/skrbnik"));
app.use("/api", (req, res) => res.status(404).json({ napaka: "Ni najdeno." }));

app.use(express.static(PUB, { extensions: ["html"] }));
app.use((req, res) => res.status(404).sendFile(path.join(PUB, "404.html")));

app.use((err, req, res, next) => {
  if (err.name === "MulterError") return res.status(400).json({ napaka: "Datoteka je prevelika (največ 5 MB) ali neveljavna." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ napaka: "Neveljaven JSON." });
  console.error(err);
  res.status(err.status || 500).json({ napaka: err.expose ? err.message : "Napaka na strežniku." });
});

module.exports = app;
