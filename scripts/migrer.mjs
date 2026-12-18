// =====================================================================
// Installe ou met à jour la base de données.
// Lancé par Railway avant chaque mise en ligne (voir railway.json).
// En local : DATABASE_URL=... npm run db:migrer
// =====================================================================
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manquant : impossible d'installer la base.");
  process.exit(1);
}

const dossier = path.join(process.cwd(), "db");
const fichiers = readdirSync(dossier).filter((f) => f.endsWith(".sql")).sort();

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  for (const f of fichiers) {
    console.log(`→ ${f}`);
    await client.query(readFileSync(path.join(dossier, f), "utf8"));
  }
  console.log("Base prête ✅");
} finally {
  await client.end();
}
