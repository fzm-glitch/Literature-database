import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db, upsertLiterature } from "../server/db.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const htmlPath = process.env.LITERATURE_DATABASE_HTML || path.join(rootDir, "文献数据库前端.html");
const html = fs.readFileSync(htmlPath, "utf8");
const match = html.match(/(?:const|let) importedLiteraturePapers = ([\s\S]*?);\n\n\s*(?:const|let) papers =/);

if (!match) {
  throw new Error("Could not find importedLiteraturePapers in HTML.");
}

const items = JSON.parse(match[1]);
db.exec("BEGIN");
try {
  for (const item of items) upsertLiterature(item);
  db.prepare(`
    INSERT INTO import_jobs (source, imported_count, status, message, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(htmlPath, items.length, "ok", "Imported from static HTML seed data", Date.now());
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

console.log(`Imported ${items.length} literature records from ${htmlPath}`);
