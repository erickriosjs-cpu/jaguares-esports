// Genera seed-demo.sql con datos FICTICIOS y fechas alrededor de hoy.
// Uso: node scripts/generar-demo.mjs && npx wrangler d1 execute jaguares-demo --remote --file=seed-demo.sql
import { writeFileSync } from "node:fs";
import { generarDemo, TABLAS_DEMO } from "../functions/_lib/demo.js";
const sql = [...TABLAS_DEMO.map((t) => `DELETE FROM ${t};`), ...generarDemo(new Date())].join("\n");
writeFileSync("seed-demo.sql", sql + "\n");
console.log("seed-demo.sql listo:", sql.length, "caracteres");
