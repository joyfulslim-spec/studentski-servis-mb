require("dotenv").config({ quiet: true });
for (const k of ["JWT_SECRET", "EMSO_KEY"]) if (!process.env[k]) { console.error(`Manjka spremenljivka ${k} (glej .env.example).`); process.exit(1); }

const app = require("./app");
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Strežnik teče na http://localhost:${port}`));
