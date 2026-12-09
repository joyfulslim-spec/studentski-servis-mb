/* Seja (JWT v piškotku HttpOnly), vloge in zaščita pred CSRF. */
const jwt = require("jsonwebtoken");
const COOKIE = "seja";
const SECRET = () => process.env.JWT_SECRET;

exports.prijavi = (res, u) => {
  const token = jwt.sign({ id: u.id, vloga: u.vloga }, SECRET(), { expiresIn: "7d" });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "strict", maxAge: 7 * 864e5, path: "/",
    secure: process.env.NODE_ENV === "production" });
};
exports.odjavi = res => res.clearCookie(COOKIE, { path: "/" });

// prebere sejo (če obstaja) v req.user
exports.uporabnik = (req, res, next) => {
  try { req.user = jwt.verify(req.cookies[COOKIE] || "", SECRET()); } catch { req.user = null; }
  next();
};

// zahteva("podjetje") = samo prijavljena podjetja; zahteva() = katerikoli prijavljen uporabnik
exports.zahteva = (...vloge) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ napaka: "Prijava je potrebna." });
  if (vloge.length && !vloge.includes(req.user.vloga)) return res.status(403).json({ napaka: "Nimate dostopa." });
  next();
};

// CSRF: piškotek SameSite=Strict + API sprejema samo JSON ali nalaganje datotek, ne navadnih obrazcev
exports.samoJson = (req, res, next) => {
  if (req.method !== "GET" && req.headers["content-type"] && !req.is(["application/json", "multipart/form-data"]))
    return res.status(415).json({ napaka: "Pričakovan JSON." });
  next();
};
