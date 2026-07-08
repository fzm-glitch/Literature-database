import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const databasePath = new URL("./文献数据库前端.html", import.meta.url);
const briefingRoot = "/Users/feizheming/Desktop/每日简报";
const cacheRoot = new URL("./literature-cache/", import.meta.url);
const pdfCacheRoot = new URL("./pdf/", cacheRoot);
const textCacheRoot = new URL("./text/", cacheRoot);
const pdfExtractorPath = new URL("./extract-pdf-text.py", import.meta.url);
const pdfCacheDir = fileURLToPath(pdfCacheRoot);
const textCacheDir = fileURLToPath(textCacheRoot);
const pdfExtractorFile = fileURLToPath(pdfExtractorPath);
const bundledPython = "/Users/feizheming/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3";
const refreshExtractedPdfText = true;

const titleTranslations = new Map([
  ["Strategic Stalemates: The Paradox of Export Controls in the U.S.-China AI Race", "出口管制悖论：中美 AI 竞赛中的战略僵局"],
  ["U.S. Policies Unintentionally Accelerated China's Open AI Ecosystems", "美国政策意外加速中国开放 AI 生态系统"],
  ["The Growing Self-Reliance of Chinese Innovation", "中国创新自立能力的增长"],
  ["Bilingual Bias in Large Language Models: A Taiwan Sovereignty Benchmark Study", "大语言模型中的双语偏差：台湾主权基准研究"],
  ["Cascading Impacts of the USA--China Trade War on Global Oilseed Supply Chain", "中美贸易战对全球油籽供应链的级联冲击"],
  ["Defending Taiwan: A Strategy to Prevent War With China", "保卫台湾：防止与中国开战的战略"],
  ["Defending Taiwan: The Future Vision of Taiwan's Defence Policy and Military Strategy", "保卫台湾：台湾防卫政策与军事战略的未来愿景"],
  ["关于俄罗斯疑似利用影子船队发动欧洲无人机活动的 IISS 报告", "关于俄罗斯疑似利用影子船队发动欧洲无人机活动的 IISS 报告"],
  ["China is a clear winner from Trump's war in Middle East, report concludes", "中东战争中的中国能源安全与清洁技术优势"]
]);

const titleEnglishByChinese = new Map([
  ["关于俄罗斯疑似利用影子船队发动欧洲无人机活动的 IISS 报告", "IISS Report on Russia's Suspected Use of a Shadow Fleet for Drone Activity in Europe"]
]);

const canonicalByArxiv = new Map([
  ["2605.23475", {
    titleEn: "Strategic Stalemates: The Paradox of Export Controls in the U.S.-China AI Race",
    titleCn: "出口管制悖论：中美 AI 竞赛中的战略僵局"
  }],
  ["2606.15999", {
    titleEn: "U.S. Policies Unintentionally Accelerated China's Open AI Ecosystems",
    titleCn: "美国政策意外加速中国开放 AI 生态系统"
  }],
  ["2606.26470", {
    titleEn: "The Growing Self-Reliance of Chinese Innovation",
    titleCn: "中国创新自立能力的增长"
  }],
  ["2602.06371", {
    titleEn: "Bilingual Bias in Large Language Models: A Taiwan Sovereignty Benchmark Study",
    titleCn: "大语言模型中的双语偏差：台湾主权基准研究"
  }],
  ["2606.30685", {
    titleEn: "Cascading Impacts of the USA--China Trade War on Global Oilseed Supply Chain",
    titleCn: "中美贸易战对全球油籽供应链的级联冲击"
  }],
  ["2602.18938", {
    titleEn: "Fiscal Limits to Protectionism: The 2025 U.S. Tariff Laffer Curve",
    titleCn: "保护主义的财政边界：2025 年美国关税拉弗曲线"
  }]
]);

const canonicalAuthorsByArxiv = new Map([
  ["2605.23475", "Jingwen Liu, Jyh-An Lee"],
  ["2606.15999", "Wang Jin, Nadav Kunievsky, Bowen Lou, Tianshu Sun, James Evans"],
  ["2606.26470", "Yanran Li, Shiqi Wang, Jiachen Ma, Guangzhi Ma, Jinghuai Zhang, Yangyu Tao, Maosong Sun, Yulong Chen"],
  ["2602.06371", "Ju-Chun Ko"],
  ["2606.30685", "Diksha Gupta, Ritwick Mishra, Achla Marathe, Krista Danielle Yu, Anil Vullikanti"],
  ["2602.18938", "Pau S. Pujolas, Jack Rossbach"],
  ["2602.10405", "Moxin Li, Yifang Ma, Yang Wang, Dashun Wang"]
]);

const categoryRules = [
  ["经济贸易", ["贸易", "供应链", "关税", "油籽", "制裁", "出口管制", "经济", "supply chain", "trade", "tariff"]],
  ["科技竞争", ["芯片", "半导体", "创新", "模型", "算力", "开源", "人工智能", "patent", "innovation", "semiconductor"]],
  ["国际安全", ["台海", "台湾", "威慑", "军事", "防卫", "安全", "霍尔木兹", "能源安全", "deterrence", "military", "taiwan"]],
  ["国际政治", ["政治", "主权", "外交", "中日", "叙事", "sovereignty", "policy"]],
  ["全球治理", ["全球", "WTO", "GATT", "治理", "能源", "气候", "global"]],
  ["文化与社会", ["语言", "文化", "社会", "叙事", "bias"]]
];

const blockedNewsDomains = [
  "apnews.com",
  "theguardian.com",
  "wsj.com",
  "reuters.com",
  "ft.com",
  "timesofindia.indiatimes.com",
  "tomshardware.com",
  "dw.com"
];

const literatureSourcePatterns = [
  /arxiv\.org/i,
  /doi\.org/i,
  /ssrn\.com/i,
  /jstor\.org/i,
  /springer\.com/i,
  /sciencedirect\.com/i,
  /tandfonline\.com/i,
  /cambridge\.org/i,
  /oxfordacademic\.com/i,
  /wiley\.com/i,
  /sagepub\.com/i,
  /policyexchange\.org\.uk/i,
  /iiss\.org/i,
  /csis\.org/i,
  /brookings\.edu/i,
  /rand\.org/i,
  /cfr\.org/i,
  /cset\.georgetown\.edu/i
];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.isFile() ? [fullPath] : [];
  });
}

function stripField(line) {
  return line.replace(/^[-*]\s*[^：:]+[：:]\s*/, "").trim();
}

function firstLink(value = "") {
  const markdown = value.match(/\[[^\]]*]\((https?:\/\/[^)]+)\)/);
  if (markdown) return markdown[1];
  const raw = value.match(/https?:\/\/[^\s)，,]+/);
  return raw ? raw[0] : "";
}

function arxivId(url = "") {
  return url.match(/arxiv\.org\/(?:abs|pdf)\/([0-9.]+)/)?.[1] || "";
}

function slug(value = "") {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function dateYear(value = "") {
  return Number(value.match(/\d{4}/)?.[0] || new Date().getFullYear());
}

function sourceName(venue = "", url = "") {
  const id = arxivId(url);
  if (id) return `arXiv:${id}`;
  if (/guardian/i.test(url)) return "The Guardian / The Asia Group";
  if (/wsj/i.test(url)) return "WSJ 书评";
  return venue || "本地简报";
}

function pdfUrl(url = "") {
  const id = arxivId(url);
  if (id) return `https://arxiv.org/pdf/${id}`;
  return /\.pdf(?:$|[?#])/i.test(url) ? url : undefined;
}

function itemPdfUrl(item) {
  return pdfUrl(item.pdfUrl || "") || pdfUrl(item.sourceUrl || "");
}

function localPdfUrl(item) {
  const url = itemPdfUrl(item);
  const key = cacheKey(item);
  if (!url || !key) return "";
  const pdfPath = path.join(pdfCacheDir, `${key}.pdf`);
  return fs.existsSync(pdfPath) ? `literature-cache/pdf/${key}.pdf` : "";
}

function sourceHost(url = "") {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function isNewsPage(url = "") {
  const host = sourceHost(url);
  return blockedNewsDomains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function isLiteratureItem(item) {
  const source = item.sourceUrl || "";
  if (item.databaseStatus && !/^可入库/.test(item.databaseStatus)) return false;
  if (!source || isNewsPage(source)) return false;
  if (!itemPdfUrl(item)) return false;
  if (literatureSourcePatterns.some((pattern) => pattern.test(source))) return true;
  const venue = item.venue || "";
  return /arXiv|期刊|论文|研究|报告|专著|working paper|journal|review|institute|policy/i.test(venue);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function cacheKey(item) {
  return arxivId(item.pdfUrl) || arxivId(item.sourceUrl) || slug(item.title);
}

function downloadFile(url, destination, redirects = 0) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    const request = client.get(url, {
      headers: {
        "User-Agent": "literature-database-sync/1.0"
      }
    }, (response) => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode || 0) && response.headers.location) {
        response.resume();
        if (redirects > 5) {
          reject(new Error(`Too many redirects for ${url}`));
          return;
        }
        const nextUrl = new URL(response.headers.location, url).toString();
        downloadFile(nextUrl, destination, redirects + 1).then(resolve, reject);
        return;
      }
      if ((response.statusCode || 0) >= 400) {
        response.resume();
        reject(new Error(`HTTP ${response.statusCode} for ${url}`));
        return;
      }
      const file = fs.createWriteStream(destination);
      response.pipe(file);
      file.on("finish", () => file.close(resolve));
      file.on("error", reject);
    });
    request.on("error", reject);
    request.setTimeout(30000, () => {
      request.destroy(new Error(`Timeout downloading ${url}`));
    });
  });
}

function extractPdfText(pdfPath) {
  const result = spawnSync(bundledPython, [pdfExtractorFile, pdfPath], {
    encoding: "utf8",
    maxBuffer: 80 * 1024 * 1024
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || `PDF extraction failed for ${pdfPath}`);
  }
  return result.stdout.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim();
}

function inferTags(item) {
  const text = `${item.title} ${item.venue} ${item.keywords} ${item.abstract}`.toLowerCase();
  const scored = categoryRules.map(([label, words], index) => {
    let score = words.filter((word) => text.includes(word.toLowerCase())).length;
    if (label === "科技竞争" && /(^|[^a-z])ai([^a-z]|$)/i.test(text)) score += 1;
    return { label, score, index };
  });
  const tags = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.label);
  if (!tags.includes("中美关系") && /中美|usa--china|u\.s\.-china|us-china|china/.test(text)) tags.splice(1, 0, "中美关系");
  return [...new Set(tags)].slice(0, 3);
}

function typeFromVenue(venue = "") {
  if (/专著|书评/.test(venue)) return "专家专著";
  if (/报告|Guardian|The Asia Group/i.test(venue)) return "专家报告";
  return "期刊论文";
}

function titlePair(item) {
  const source = item.sourceUrl || "";
  const id = arxivId(source);
  const canonical = id ? canonicalByArxiv.get(id) : null;
  if (canonical) return canonical;
  if (item.titleCn && item.titleEn) return { titleCn: item.titleCn, titleEn: item.titleEn };

  const rawTitle = item.title || "";
  const englishTitle = titleEnglishByChinese.get(rawTitle);
  if (englishTitle) return { titleCn: rawTitle, titleEn: englishTitle };

  const translated = titleTranslations.get(rawTitle);
  if (translated) return { titleCn: translated, titleEn: rawTitle };

  const hasCjk = /[\u4e00-\u9fff]/.test(rawTitle);
  return hasCjk
    ? { titleCn: rawTitle, titleEn: "English title pending" }
    : { titleCn: "中文题名待补", titleEn: rawTitle };
}

function richerText(a = "", b = "") {
  return String(a || "").length >= String(b || "").length ? a : b;
}

function mergeItems(previous, current) {
  return {
    ...previous,
    ...current,
    title: richerText(previous.title, current.title),
    author: richerText(previous.author, current.author),
    venue: richerText(previous.venue, current.venue),
    abstract: richerText(previous.abstract, current.abstract),
    motivation: richerText(previous.motivation, current.motivation),
    argument: richerText(previous.argument, current.argument),
    evidence: richerText(previous.evidence, current.evidence),
    citedSources: richerText(previous.citedSources, current.citedSources),
    conclusion: richerText(previous.conclusion, current.conclusion),
    why: richerText(previous.why, current.why),
    keywords: richerText(previous.keywords, current.keywords),
    archivePath: current.archivePath || previous.archivePath
  };
}

function normalizeTitle(value = "") {
  return String(value)
    .replace(/[’‘]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function meaningfulWords(value = "") {
  const stop = new Set(["the", "and", "with", "for", "from", "into", "that", "this", "their", "its", "are", "was", "were", "has", "have", "not", "but", "over"]);
  return normalizeTitle(value).split(/\s+/).filter((word) => word.length > 2 && !stop.has(word));
}

function pdfTitleMatchesBriefing(item, titles, fullText) {
  const id = arxivId(item.pdfUrl || "") || arxivId(item.sourceUrl || "");
  if (!id || !fullText) return true;
  const firstPageText = normalizeTitle(fullText.slice(0, 1400));
  const words = meaningfulWords(titles.titleEn || item.title);
  if (words.length < 2) return true;
  const matched = words.filter((word) => firstPageText.includes(word)).length;
  return matched / words.length >= 0.65;
}

function parseBriefing(file) {
  const text = fs.readFileSync(file, "utf8");
  const start = text.match(/^## (?:二、|2\.\s*)近半年学术\/专家文献\s*$/m);
  if (!start) return [];
  const afterStart = text.slice((start.index || 0) + start[0].length);
  const end = afterStart.search(/^## /m);
  const literature = end >= 0 ? afterStart.slice(0, end) : afterStart;
  const newCards = literature.split(/^### 文献卡片\s+\d+\s*$/m).slice(1);
  const legacyCards = literature.split(/^### \d+\.\s*(.+)$/m).slice(1);
  if (newCards.length) return newCards.map((card) => {
    const item = { archivePath: file };
    for (const line of card.split(/\r?\n/)) {
      if (line.startsWith("- 作者")) item.author = stripField(line);
      else if (line.startsWith("- 中文标题")) item.titleCn = stripField(line);
      else if (line.startsWith("- 英文标题")) item.titleEn = stripField(line);
      else if (line.startsWith("- 标题")) item.title = stripField(line);
      else if (line.startsWith("- 发布机构/期刊")) item.venue = stripField(line);
      else if (line.startsWith("- 发布日期")) item.date = stripField(line);
      else if (line.startsWith("- 来源链接或 DOI")) item.sourceUrl = firstLink(line);
      else if (line.startsWith("- PDF/全文链接")) item.pdfUrl = firstLink(line);
      else if (line.startsWith("- 数据库入库状态")) item.databaseStatus = stripField(line);
      else if (line.startsWith("- 摘要")) item.abstract = stripField(line);
      else if (line.startsWith("- 研究动机")) item.motivation = stripField(line);
      else if (line.startsWith("- 主要论点")) item.argument = stripField(line);
      else if (line.startsWith("- 主要论据")) item.evidence = stripField(line);
      else if (line.startsWith("- 引用/依托内容")) item.citedSources = stripField(line);
      else if (line.startsWith("- 结论")) item.conclusion = stripField(line);
      else if (line.startsWith("- 为什么能帮助")) item.why = stripField(line);
      else if (line.startsWith("- 关键词")) item.keywords = stripField(line);
    }
    if (!item.title) item.title = item.titleEn || item.titleCn || "";
    return item.title ? item : null;
  }).filter(Boolean);

  const parsed = [];
  for (let index = 0; index < legacyCards.length; index += 2) {
    const heading = legacyCards[index];
    const body = legacyCards[index + 1] || "";
    const [author = "", title = "", venue = "", date = ""] = heading.split("｜").map((part) => part.trim());
    const item = { archivePath: file, author, title, venue, date };
    for (const line of body.split(/\r?\n/)) {
      if (line.startsWith("- 来源")) item.sourceUrl = firstLink(line);
      else if (line.startsWith("- 摘要")) item.abstract = stripField(line);
      else if (line.startsWith("- 研究动机")) item.motivation = stripField(line);
      else if (line.startsWith("- 主要论点")) item.argument = stripField(line);
      else if (line.startsWith("- 主要论据")) item.evidence = stripField(line);
      else if (line.startsWith("- 引用/依托内容")) item.citedSources = stripField(line);
      else if (line.startsWith("- 结论")) item.conclusion = stripField(line);
      else if (line.startsWith("- 为什么能帮助")) item.why = stripField(line);
      else if (line.startsWith("- 关键词")) item.keywords = stripField(line);
    }
    if (item.title) parsed.push(item);
  }
  return parsed;
}

function objectId(item) {
  const sourceKey = arxivId(item.pdfUrl) || arxivId(item.sourceUrl) || slug(item.title);
  return `literature-${sourceKey}`;
}

const allFiles = walk(briefingRoot);
const textFiles = allFiles.filter((file) => file.endsWith(".txt"));

async function readFullText(item) {
  const id = arxivId(item.pdfUrl) || arxivId(item.sourceUrl);
  const titleSlug = slug(item.title);
  const match = textFiles.find((file) => {
    const base = path.basename(file).toLowerCase();
    return (id && base.includes(id)) || (titleSlug && base.includes(titleSlug));
  });
  if (match) return fs.readFileSync(match, "utf8").trim();

  const url = itemPdfUrl(item);
  const key = cacheKey(item);
  if (!url || !key) return "";

  ensureDir(pdfCacheDir);
  ensureDir(textCacheDir);
  const pdfPath = path.join(pdfCacheDir, `${key}.pdf`);
  const textPath = path.join(textCacheDir, `${key}.txt`);
  if (!refreshExtractedPdfText && fs.existsSync(textPath)) return fs.readFileSync(textPath, "utf8").trim();

  try {
    if (!fs.existsSync(pdfPath)) {
      await downloadFile(url, pdfPath);
    }
    const text = extractPdfText(pdfPath);
    if (text) fs.writeFileSync(textPath, text);
    return text;
  } catch (error) {
    console.warn(`PDF 全文抽取失败：${item.title} - ${error.message}`);
    return "";
  }
}

const latestByKey = new Map();
for (const file of allFiles.filter((item) => item.endsWith(".md"))) {
  for (const item of parseBriefing(file)) {
    if (!isLiteratureItem(item)) continue;
    const key = arxivId(item.pdfUrl) || arxivId(item.sourceUrl) || item.title.toLowerCase().replace(/\s+/g, " ").trim();
    const previous = latestByKey.get(key);
    if (!previous) latestByKey.set(key, item);
    else latestByKey.set(key, mergeItems(previous, item));
  }
}

const imported = (await Promise.all([...latestByKey.values()].map(async (item) => {
  const tags = inferTags(item);
  const source = item.sourceUrl || "";
  const arxivKey = arxivId(item.pdfUrl) || arxivId(source);
  const titles = titlePair(item);
  const fullText = await readFullText(item);
  if (!pdfTitleMatchesBriefing(item, titles, fullText)) {
    console.warn(`已跳过：PDF 标题与简报标题不匹配 - ${item.title} (${item.sourceUrl})`);
    return null;
  }
  const localPdf = localPdfUrl(item);
  return {
    id: objectId(item),
    titleCn: titles.titleCn,
    titleEn: titles.titleEn,
    originalLanguage: /[A-Za-z]/.test(item.title) ? "en" : "zh",
    author: canonicalAuthorsByArxiv.get(arxivKey) || item.author || "",
    venue: item.venue || "",
    date: item.date || "",
    year: dateYear(item.date),
    type: typeFromVenue(item.venue),
    tags: tags.length ? tags : ["中美关系"],
    category: tags[0] || "中美关系",
    sourceName: sourceName(item.venue, item.pdfUrl || source),
    sourceUrl: source,
    ...(itemPdfUrl(item) ? { pdfUrl: itemPdfUrl(item) } : {}),
    ...(localPdf ? { localPdfUrl: localPdf } : {}),
    archivePath: item.archivePath,
    abstract: item.abstract || "",
    motivation: item.motivation || "",
    argument: item.argument || "",
    evidence: item.evidence || "",
    citedSources: item.citedSources || "",
    conclusion: item.conclusion || "",
    why: item.why || "",
    fullText,
    content: `【归档原文】${item.abstract || item.argument || item.title}`
  };
}))).filter(Boolean);

const html = fs.readFileSync(databasePath, "utf8");
const importedBlockPattern = /const importedLiteraturePapers = [\s\S]*?\n\s*const papers =/;

if (!importedBlockPattern.test(html)) {
  throw new Error("没有找到数据库中的 importedLiteraturePapers 区块。");
}

const next = html.replace(
  importedBlockPattern,
  `const importedLiteraturePapers = ${JSON.stringify(imported, null, 6).replace(/\n/g, "\n    ")};\n\n    const papers =`
);

fs.writeFileSync(databasePath, next);
console.log(`已同步 ${imported.length} 条文献到 ${databasePath.pathname}`);
