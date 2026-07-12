import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const dataDir = process.env.LITERATURE_DATA_DIR || path.join(rootDir, "data");
export const dbPath = process.env.LITERATURE_DB_PATH || path.join(dataDir, "literature.db");

fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

export function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS literatures (
      id TEXT PRIMARY KEY,
      title_cn TEXT NOT NULL,
      title_en TEXT,
      original_language TEXT,
      author TEXT,
      venue TEXT,
      date TEXT,
      year INTEGER,
      type TEXT,
      source_type TEXT,
      language TEXT,
      historical_period TEXT,
      regions_json TEXT NOT NULL DEFAULT '[]',
      themes_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      category TEXT,
      source_name TEXT,
      source_url TEXT,
      pdf_url TEXT,
      local_pdf_url TEXT,
      archive_path TEXT,
      abstract TEXT,
      motivation TEXT,
      argument TEXT,
      evidence TEXT,
      cited_sources TEXT,
      conclusion TEXT,
      why TEXT,
      full_text TEXT,
      content TEXT,
      citations INTEGER NOT NULL DEFAULT 0,
      added_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      literature_id TEXT PRIMARY KEY REFERENCES literatures(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reading_history (
      literature_id TEXT PRIMARY KEY REFERENCES literatures(id) ON DELETE CASCADE,
      viewed_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS import_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      imported_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      message TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_literatures_year ON literatures(year);
    CREATE INDEX IF NOT EXISTS idx_literatures_source_type ON literatures(source_type);
    CREATE INDEX IF NOT EXISTS idx_literatures_language ON literatures(language);
  `);
}

const json = (value, fallback = []) => {
  if (value == null || value === "") return fallback;
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

function toRow(item) {
  const now = Date.now();
  return {
    id: item.id,
    title_cn: item.titleCn || item.title || "",
    title_en: item.titleEn || "",
    original_language: item.originalLanguage || "",
    author: item.author || "",
    venue: item.venue || "",
    date: item.date || "",
    year: Number(item.year || String(item.date || "").match(/\d{4}/)?.[0] || 0),
    type: item.type || "",
    source_type: item.sourceType || "secondary source",
    language: item.language || "",
    historical_period: item.historicalPeriod || "通史/跨时期",
    regions_json: JSON.stringify(item.regions || []),
    themes_json: JSON.stringify(item.themes || item.tags || []),
    tags_json: JSON.stringify(item.tags || []),
    category: item.category || "",
    source_name: item.sourceName || "",
    source_url: item.sourceUrl || "",
    pdf_url: item.pdfUrl || "",
    local_pdf_url: item.localPdfUrl || "",
    archive_path: item.archivePath || "",
    abstract: item.abstract || "",
    motivation: item.motivation || "",
    argument: item.argument || "",
    evidence: item.evidence || "",
    cited_sources: item.citedSources || "",
    conclusion: item.conclusion || "",
    why: item.why || "",
    full_text: item.fullText || "",
    content: item.content || "",
    citations: Number(item.citations || 0),
    added_at: Number(item.addedAt || now),
    updated_at: now
  };
}

function fromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    titleCn: row.title_cn,
    title: row.title_cn,
    titleEn: row.title_en,
    originalLanguage: row.original_language,
    author: row.author,
    venue: row.venue,
    date: row.date,
    year: row.year,
    type: row.type,
    sourceType: row.source_type,
    language: row.language,
    historicalPeriod: row.historical_period,
    regions: json(row.regions_json),
    themes: json(row.themes_json),
    tags: json(row.tags_json),
    category: row.category,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    pdfUrl: row.pdf_url,
    localPdfUrl: row.local_pdf_url,
    archivePath: row.archive_path,
    abstract: row.abstract,
    motivation: row.motivation,
    argument: row.argument,
    evidence: row.evidence,
    citedSources: row.cited_sources,
    conclusion: row.conclusion,
    why: row.why,
    fullText: row.full_text,
    content: row.content,
    citations: row.citations,
    addedAt: row.added_at,
    updatedAt: row.updated_at
  };
}

const upsertSql = `
  INSERT INTO literatures (
    id, title_cn, title_en, original_language, author, venue, date, year, type,
    source_type, language, historical_period, regions_json, themes_json, tags_json,
    category, source_name, source_url, pdf_url, local_pdf_url, archive_path, abstract,
    motivation, argument, evidence, cited_sources, conclusion, why, full_text, content,
    citations, added_at, updated_at
  ) VALUES (
    :id, :title_cn, :title_en, :original_language, :author, :venue, :date, :year, :type,
    :source_type, :language, :historical_period, :regions_json, :themes_json, :tags_json,
    :category, :source_name, :source_url, :pdf_url, :local_pdf_url, :archive_path, :abstract,
    :motivation, :argument, :evidence, :cited_sources, :conclusion, :why, :full_text, :content,
    :citations, :added_at, :updated_at
  )
  ON CONFLICT(id) DO UPDATE SET
    title_cn = excluded.title_cn,
    title_en = excluded.title_en,
    original_language = excluded.original_language,
    author = excluded.author,
    venue = excluded.venue,
    date = excluded.date,
    year = excluded.year,
    type = excluded.type,
    source_type = excluded.source_type,
    language = excluded.language,
    historical_period = excluded.historical_period,
    regions_json = excluded.regions_json,
    themes_json = excluded.themes_json,
    tags_json = excluded.tags_json,
    category = excluded.category,
    source_name = excluded.source_name,
    source_url = excluded.source_url,
    pdf_url = excluded.pdf_url,
    local_pdf_url = excluded.local_pdf_url,
    archive_path = excluded.archive_path,
    abstract = excluded.abstract,
    motivation = excluded.motivation,
    argument = excluded.argument,
    evidence = excluded.evidence,
    cited_sources = excluded.cited_sources,
    conclusion = excluded.conclusion,
    why = excluded.why,
    full_text = excluded.full_text,
    content = excluded.content,
    citations = excluded.citations,
    updated_at = excluded.updated_at
`;

export function upsertLiterature(item) {
  db.prepare(upsertSql).run(toRow(item));
}

export function listLiteratures() {
  return db.prepare("SELECT * FROM literatures ORDER BY year DESC, added_at DESC").all().map(fromRow);
}

export function getLiterature(id) {
  return fromRow(db.prepare("SELECT * FROM literatures WHERE id = ?").get(id));
}

export function listFavorites() {
  return db.prepare("SELECT literature_id FROM favorites ORDER BY created_at DESC").all().map((row) => row.literature_id);
}

export function setFavorite(id, saved) {
  if (saved) {
    db.prepare("INSERT OR REPLACE INTO favorites (literature_id, created_at) VALUES (?, ?)").run(id, Date.now());
  } else {
    db.prepare("DELETE FROM favorites WHERE literature_id = ?").run(id);
  }
}

export function addHistory(id) {
  db.prepare("INSERT OR REPLACE INTO reading_history (literature_id, viewed_at) VALUES (?, ?)").run(id, Date.now());
}

export function listHistory(limit = 20) {
  return db.prepare(`
    SELECT literature_id FROM reading_history
    ORDER BY viewed_at DESC
    LIMIT ?
  `).all(limit).map((row) => row.literature_id);
}

migrate();
