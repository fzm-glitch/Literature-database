import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { db, upsertLiterature } from "./server/db.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const databasePath = process.env.LITERATURE_DATABASE_HTML || path.join(scriptDir, "文献数据库前端.html");
const briefingRoot = process.env.DAILY_BRIEFING_ROOT || "/Users/feizheming/Desktop/每日简报";
const cacheRootDir = process.env.LITERATURE_CACHE_ROOT || path.join(scriptDir, "literature-cache");
const pdfCacheDir = path.join(cacheRootDir, "pdf");
const textCacheDir = path.join(cacheRootDir, "text");
const pdfExtractorFile = process.env.PDF_EXTRACTOR_PATH || path.join(scriptDir, "extract-pdf-text.py");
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

const canonicalSourceOverrides = [
  {
    match: ["台湾问题与新时代中国统一事业", "The Taiwan Question and China's Reunification in the New Era"],
    sourceUrl: "https://www.gov.cn/zhengce/2022-08/10/content_5704839.htm",
    pdfUrl: "https://www.gov.cn/zhengce/2022-08/10/content_5704839.htm",
    language: "中文",
    originalLanguage: "zh",
    sourceName: "中国政府网 / 新华社"
  }
];

const categoryRules = [
  ["经济贸易", ["贸易", "供应链", "关税", "油籽", "制裁", "出口管制", "经济", "supply chain", "trade", "tariff"]],
  ["科技竞争", ["芯片", "半导体", "创新", "模型", "算力", "开源", "人工智能", "patent", "innovation", "semiconductor"]],
  ["国际安全", ["台海", "台湾", "威慑", "军事", "防卫", "安全", "霍尔木兹", "能源安全", "deterrence", "military", "taiwan"]],
  ["国际政治", ["政治", "主权", "外交", "中日", "叙事", "sovereignty", "policy"]],
  ["全球治理", ["全球", "WTO", "GATT", "治理", "能源", "气候", "global"]],
  ["文化与社会", ["语言", "文化", "社会", "叙事", "bias"]]
];

const regionRules = [
  ["中国大陆", ["中国大陆", "中国", "china", "chinese", "prc", "beijing", "cnipa", "华为", "阿里"]],
  ["台湾/台海", ["台湾", "台海", "taiwan", "taiwan strait", "cross-strait"]],
  ["美国", ["美国", "美方", "u.s.", "us ", "usa", "united states", "america", "washington"]],
  ["日本", ["日本", "japan", "tokyo"]],
  ["韩国", ["韩国", "south korea", "korea", "seoul"]],
  ["东南亚", ["东南亚", "southeast asia", "asean", "philippines", "vietnam", "越南", "菲律宾"]],
  ["印太", ["印太", "indo-pacific", "pacific"]],
  ["全球", ["全球", "global", "worldwide", "international"]]
];

const themeRules = [
  ["中美关系", ["中美", "美中", "us-china", "u.s.-china", "usa-china", "china-us", "sino-us"]],
  ["台海关系", ["台海", "台湾", "cross-strait", "taiwan strait", "taiwan"]],
  ["东亚安全", ["东亚", "印太", "军事", "威慑", "安全", "east asia", "indo-pacific", "deterrence", "security", "military"]],
  ["科技竞争", ["科技", "芯片", "半导体", "人工智能", "ai", "innovation", "semiconductor", "patent", "science"]],
  ["地缘经济", ["贸易", "关税", "供应链", "制裁", "出口管制", "trade", "tariff", "supply chain", "export control", "sanction"]],
  ["国际法与制度", ["wto", "gatt", "国际法", "制度", "law", "legal", "institution"]],
  ["全球治理", ["全球治理", "气候", "能源", "多边", "global governance", "climate", "energy", "multilateral"]],
  ["文化与社会", ["文化", "社会", "舆论", "身份", "语言", "culture", "society", "identity", "bias"]]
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

const primarySourcePatterns = [
  /congress\.gov/i,
  /gov\.cn/i,
  /state\.gov/i,
  /whitehouse\.gov/i,
  /archives\.gov/i,
  /un\.org/i,
  /unoda\.org/i,
  /treaties\.un\.org/i,
  /digitallibrary\.un\.org/i,
  /law\.cornell\.edu/i
];

const secondarySourcePatterns = [
  /arxiv\.org/i,
  /doi\.org/i,
  /ssrn\.com/i,
  /jstor\.org/i,
  /rand\.org/i,
  /iiss\.org/i,
  /csis\.org/i,
  /brookings\.edu/i,
  /cfr\.org/i,
  /cset\.georgetown\.edu/i
];

const primarySourceTextPattern = /第一手材料|原始材料|官方文件|政府文件|政策文件|档案材料|法律|法规|法案|条约|白皮书|公报|公告|声明|讲话|地图|照片|图片|图像|原始数据|primary source|official document|government document|statute|law|act|treaty|white paper|communique|communiqué|speech|statement|archive|archival|map|photograph|photo|image|dataset/i;
const secondarySourceTextPattern = /学术论文|期刊论文|工作论文|研究报告|智库报告|政策分析|专著|章节|书评|文献史|academic|article|journal|working paper|research report|think tank|policy paper|analysis|monograph|chapter|book review|documentary history/i;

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

function citationCount(value = "") {
  if (/未知|暂无|不可访问|未提供|n\/a/i.test(String(value))) return 0;
  return Number(String(value).match(/\d+/)?.[0] || 0);
}

function splitList(value = "") {
  return String(value)
    .split(/[、,，;；/]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function keywordMatches(text, words) {
  const normalized = text.toLowerCase();
  return words.some((word) => normalized.includes(word.toLowerCase()));
}

function inferListByRules(item, explicitValue, rules, fallback) {
  const explicit = splitList(explicitValue);
  if (explicit.length) return [...new Set(explicit)];
  const text = `${item.title} ${item.titleCn || ""} ${item.titleEn || ""} ${item.venue} ${item.keywords} ${item.abstract} ${item.motivation} ${item.argument} ${item.why}`;
  const matched = rules
    .filter(([, words]) => keywordMatches(text, words))
    .map(([label]) => label);
  return [...new Set(matched.length ? matched : [fallback])];
}

function inferHistoricalPeriod(item) {
  if (item.historicalPeriod) return item.historicalPeriod;
  const text = `${item.title} ${item.abstract} ${item.motivation} ${item.argument} ${item.why}`;
  if (/1945|1946|1947|1948|1949|战后|postwar/i.test(text)) return "战后秩序与两岸分治（1945-1949）";
  if (/冷战|朝鲜战争|1950|1960|1970|cold war|korean war/i.test(text)) return "冷战与中美台三角（1950-1978）";
  if (/建交|改革开放|1979|1980|1990|normalization|reform/i.test(text)) return "建交后秩序调整（1979-1994）";
  if (/台海危机|1995|1996|入世|wto accession|cross-strait crisis/i.test(text)) return "台海危机与全球化（1995-2008）";
  if (/奥巴马|pivot|再平衡|南海|2010|2011|2012|2013|2014|2015|rebalance/i.test(text)) return "再平衡与海洋争端（2009-2016）";
  if (/贸易战|出口管制|芯片|半导体|人工智能|关税|2017|2018|2019|2020|2021|2022|2023|2024|2025|2026|trade war|export control|semiconductor|artificial intelligence|tariff/i.test(text)) return "战略竞争与科技地缘政治（2017-至今）";
  return "通史/跨时期";
}

function inferSourceType(item) {
  const source = `${item.sourceUrl || ""} ${item.pdfUrl || ""}`;
  const text = `${item.sourceType || ""} ${item.type || ""} ${item.materialType || ""} ${item.categoryLabels || ""} ${item.venue || ""} ${item.title || ""} ${item.titleCn || ""} ${item.titleEn || ""} ${item.abstract || ""}`;
  if (secondarySourcePatterns.some((pattern) => pattern.test(source))) return "secondary source";
  if (secondarySourceTextPattern.test(text)) return "secondary source";
  if (primarySourcePatterns.some((pattern) => pattern.test(source)) && primarySourceTextPattern.test(text)) {
    return "primary source";
  }
  if (primarySourceTextPattern.test(text) && !secondarySourceTextPattern.test(text)) return "primary source";
  return "secondary source";
}

function inferLanguage(item, titleEn, titleCn) {
  const explicit = String(item.language || "").trim();
  if (explicit) return explicit;
  const text = `${item.title || ""} ${titleEn || ""} ${titleCn || ""}`;
  return /[\u4e00-\u9fff]/.test(item.title || "") && !/[A-Za-z]{4,}/.test(item.title || "") ? "中文" : "英文";
}

function normalizeLanguage(language = "", fallbackText = "") {
  const value = String(language || "").trim();
  if (/中文|汉语|chinese|zh/i.test(value)) return "中文";
  if (/英文|英语|english|en/i.test(value)) return "英文";
  return value || (/[\u4e00-\u9fff]/.test(fallbackText) ? "中文" : "英文");
}

function languageCode(language = "", fallbackText = "") {
  if (/中文|chinese|zh/i.test(language)) return "zh";
  if (/英文|英语|english|en/i.test(language)) return "en";
  return /[\u4e00-\u9fff]/.test(fallbackText) ? "zh" : "en";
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
  return pdfUrl(item.pdfUrl || "") || pdfUrl(item.sourceUrl || "") || firstLink(item.pdfUrl || "");
}

function canonicalSourceOverride(item, titles) {
  const values = [
    item.title,
    item.sourceTitle,
    titles.titleCn,
    titles.titleEn
  ].filter(Boolean).map((value) => value.toLowerCase());
  return canonicalSourceOverrides.find((override) =>
    override.match.some((needle) => values.includes(needle.toLowerCase()))
  ) || null;
}

function isPdfFile(filePath) {
  try {
    const handle = fs.openSync(filePath, "r");
    const buffer = Buffer.alloc(4);
    fs.readSync(handle, buffer, 0, 4, 0);
    fs.closeSync(handle);
    return buffer.toString("utf8") === "%PDF";
  } catch {
    return false;
  }
}

function localPdfUrl(item) {
  const url = itemPdfUrl(item);
  const key = cacheKey(item);
  if (!url || !key) return "";
  const pdfPath = path.join(pdfCacheDir, `${key}.pdf`);
  return fs.existsSync(pdfPath) && isPdfFile(pdfPath) ? `literature-cache/pdf/${key}.pdf` : "";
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
  const sourceType = inferSourceType(item);
  const isPrimarySource = sourceType === "primary source";
  if (!itemPdfUrl(item) && !isPrimarySource) return false;
  if (isPrimarySource && primarySourcePatterns.some((pattern) => pattern.test(source))) return true;
  if (literatureSourcePatterns.some((pattern) => pattern.test(source))) return true;
  const venue = item.venue || "";
  if (isPrimarySource) return /国会|法律|法规|条约|白皮书|档案|政府|官方|Congress|Statutes|Treaty|Archives|Official|Government|United Nations/i.test(venue);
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
  return cleanExtractedText(result.stdout);
}

function cleanExtractedText(text = "") {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, "$1$2")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function inferTags(item) {
  const text = `${item.title} ${item.venue} ${item.keywords} ${item.abstract}`.toLowerCase();
  const explicitThemes = splitList(item.themes || "");
  const categoryLabels = splitList(item.categoryLabels || "");
  const scored = categoryRules.map(([label, words], index) => {
    let score = words.filter((word) => text.includes(word.toLowerCase())).length;
    if (label === "科技竞争" && /(^|[^a-z])ai([^a-z]|$)/i.test(text)) score += 1;
    return { label, score, index };
  });
  const inferred = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.label);
  const tags = [...explicitThemes, ...inferred, ...categoryLabels];
  if (!tags.includes("中美关系") && /中美|usa--china|u\.s\.-china|us-china|china/.test(text)) tags.splice(1, 0, "中美关系");
  return [...new Set(tags)].slice(0, 4);
}

function typeFromVenue(venue = "") {
  if (/专著|书评/.test(venue)) return "专家专著";
  if (/报告|Guardian|The Asia Group/i.test(venue)) return "专家报告";
  return "期刊论文";
}

function displayType(item) {
  if (item.materialType) return item.materialType;
  return typeFromVenue(item.venue);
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
    historicalPeriod: current.historicalPeriod || previous.historicalPeriod,
    regions: current.regions || previous.regions,
    themes: current.themes || previous.themes,
    categoryLabels: current.categoryLabels || previous.categoryLabels,
    sourceType: current.sourceType || previous.sourceType,
    language: current.language || previous.language,
    materialType: current.materialType || previous.materialType,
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
  const start = text.match(/^## (?:二、|2\.\s*)(?:近半年学术\/专家文献|关联文献与第一手材料)\s*$/m);
  if (!start) return [];
  const afterStart = text.slice((start.index || 0) + start[0].length);
  const end = afterStart.search(/^## /m);
  const literature = end >= 0 ? afterStart.slice(0, end) : afterStart;
  const newCards = literature.split(/^### (?:文献|材料)卡片\s+\d+\s*$/m).slice(1);
  const legacyCards = literature.split(/^### \d+\.\s*(.+)$/m).slice(1);
  if (newCards.length) return newCards.map((card) => {
    const item = { archivePath: file };
    for (const line of card.split(/\r?\n/)) {
      if (line.startsWith("- 作者")) item.author = stripField(line);
      else if (line.startsWith("- 中文标题")) item.titleCn = stripField(line);
      else if (line.startsWith("- 英文标题")) item.titleEn = stripField(line);
      else if (line.startsWith("- 原文标题")) {
        item.originalTitle = stripField(line);
        if (!item.titleEn) item.titleEn = item.originalTitle;
      }
      else if (line.startsWith("- 原文语言")) item.language = stripField(line);
      else if (line.startsWith("- 材料类型")) item.materialType = stripField(line);
      else if (line.startsWith("- 类别标签")) item.categoryLabels = splitList(stripField(line));
      else if (line.startsWith("- 标题")) item.title = stripField(line);
      else if (line.startsWith("- 发布机构/期刊")) item.venue = stripField(line);
      else if (line.startsWith("- 发布日期")) item.date = stripField(line);
      else if (line.startsWith("- 来源链接或 DOI")) item.sourceUrl = firstLink(line);
      else if (line.startsWith("- PDF/全文链接")) item.pdfUrl = firstLink(line);
      else if (line.startsWith("- 数据库入库状态")) item.databaseStatus = stripField(line);
      else if (line.startsWith("- 引用次数")) item.citations = citationCount(stripField(line));
      else if (line.startsWith("- 历史时期")) item.historicalPeriod = stripField(line);
      else if (line.startsWith("- 地区")) item.regions = splitList(stripField(line));
      else if (line.startsWith("- 主题")) item.themes = splitList(stripField(line));
      else if (line.startsWith("- 文献类型")) item.sourceType = stripField(line);
      else if (line.startsWith("- 语言")) item.language = stripField(line);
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
      else if (line.startsWith("- 引用次数")) item.citations = citationCount(stripField(line));
      else if (line.startsWith("- 历史时期")) item.historicalPeriod = stripField(line);
      else if (line.startsWith("- 地区")) item.regions = splitList(stripField(line));
      else if (line.startsWith("- 主题")) item.themes = splitList(stripField(line));
      else if (line.startsWith("- 文献类型")) item.sourceType = stripField(line);
      else if (line.startsWith("- 语言")) item.language = stripField(line);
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
    if (!isPdfFile(pdfPath)) {
      fs.unlinkSync(pdfPath);
      throw new Error(`Downloaded file is not a PDF for ${url}`);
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
  const titles = titlePair(item);
  const override = canonicalSourceOverride(item, titles);
  const normalizedItem = override ? {
    ...item,
    sourceUrl: override.sourceUrl || item.sourceUrl,
    pdfUrl: override.pdfUrl || item.pdfUrl,
    language: override.language || item.language
  } : item;
  const source = normalizedItem.sourceUrl || "";
  const arxivKey = arxivId(normalizedItem.pdfUrl) || arxivId(source);
  const language = normalizeLanguage(override?.language || inferLanguage(normalizedItem, titles.titleEn, titles.titleCn), normalizedItem.title || titles.titleEn || titles.titleCn);
  const regions = inferListByRules(item, item.regions, regionRules, "全球");
  const themes = inferListByRules(item, item.themes, themeRules, "中美关系").slice(0, 4);
  normalizedItem.themes = themes;
  const fullText = await readFullText(normalizedItem);
  if (!pdfTitleMatchesBriefing(normalizedItem, titles, fullText)) {
    console.warn(`已跳过：PDF 标题与简报标题不匹配 - ${normalizedItem.title} (${normalizedItem.sourceUrl})`);
    return null;
  }
  const localPdf = localPdfUrl(normalizedItem);
  return {
    id: objectId(normalizedItem),
    titleCn: titles.titleCn,
    titleEn: titles.titleEn,
    originalLanguage: override?.originalLanguage || languageCode(language, normalizedItem.title || titles.titleEn || titles.titleCn),
    author: canonicalAuthorsByArxiv.get(arxivKey) || item.author || "",
    venue: item.venue || "",
    date: item.date || "",
    year: dateYear(item.date),
    type: displayType(normalizedItem),
    sourceType: inferSourceType(normalizedItem),
    language,
    historicalPeriod: inferHistoricalPeriod(normalizedItem),
    regions,
    themes,
    citations: Number(item.citations || 0),
    tags: tags.length ? tags : ["中美关系"],
    category: tags[0] || "中美关系",
    sourceName: override?.sourceName || sourceName(item.venue, normalizedItem.pdfUrl || source),
    sourceUrl: source,
    ...(itemPdfUrl(normalizedItem) ? { pdfUrl: itemPdfUrl(normalizedItem) } : {}),
    ...(localPdf ? { localPdfUrl: localPdf } : {}),
    archivePath: item.archivePath,
    abstract: "",
    motivation: "",
    argument: "",
    evidence: "",
    citedSources: "",
    conclusion: "",
    why: "",
    fullText,
    content: ""
  };
}))).filter(Boolean);

db.exec("BEGIN");
try {
  for (const item of imported) upsertLiterature(item);
  db.prepare(`
    INSERT INTO import_jobs (source, imported_count, status, message, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(briefingRoot, imported.length, "ok", "Imported from daily briefing sync", Date.now());
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

const html = fs.readFileSync(databasePath, "utf8");
const importedBlockPattern = /(?:const|let) importedLiteraturePapers = [\s\S]*?\n\s*(?:const|let) papers =/;

if (!importedBlockPattern.test(html)) {
  throw new Error("没有找到数据库中的 importedLiteraturePapers 区块。");
}

const next = html.replace(
  importedBlockPattern,
  `let importedLiteraturePapers = ${JSON.stringify(imported, null, 6).replace(/\n/g, "\n    ")};\n\n    let papers =`
);

fs.writeFileSync(databasePath, next);
console.log(`已同步 ${imported.length} 条文献到 SQLite，并更新 ${databasePath}`);
