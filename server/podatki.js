/* Stopnje in vzorčni podatki iz public/js/data.js tudi na strežniku: stopnje so na enem mestu (NFZ-10). */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "public", "js", "data.js"), "utf8"), ctx);
module.exports = ctx.SS;
