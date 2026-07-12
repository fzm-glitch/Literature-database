import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  addHistory,
  getLiterature,
  listFavorites,
  listHistory,
  listLiteratures,
  setFavorite,
  dbPath
} from "./db.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 8765);

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".pdf", "application/pdf"],
  [".txt", "text/plain; charset=utf-8"]
]);

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function safeFilePath(urlPath) {
  const decoded = decodeURIComponent(urlPath === "/" ? "/文献数据库前端.html" : urlPath);
  const resolved = path.resolve(rootDir, `.${decoded}`);
  return resolved.startsWith(rootDir) ? resolved : "";
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    sendJson(res, 200, { ok: true, database: dbPath });
    return true;
  }

  if (req.method === "GET" && url.pathname === "/api/literatures") {
    sendJson(res, 200, { items: listLiteratures(), favoriteIds: listFavorites(), historyIds: listHistory() });
    return true;
  }

  const literatureMatch = url.pathname.match(/^\/api\/literatures\/([^/]+)$/);
  if (req.method === "GET" && literatureMatch) {
    const item = getLiterature(decodeURIComponent(literatureMatch[1]));
    sendJson(res, item ? 200 : 404, item ? { item } : { error: "Literature not found" });
    return true;
  }

  const favoriteMatch = url.pathname.match(/^\/api\/favorites\/([^/]+)$/);
  if (favoriteMatch && (req.method === "PUT" || req.method === "DELETE")) {
    const id = decodeURIComponent(favoriteMatch[1]);
    setFavorite(id, req.method === "PUT");
    sendJson(res, 200, { favoriteIds: listFavorites() });
    return true;
  }

  if (req.method === "POST" && url.pathname === "/api/history") {
    const body = await readJson(req);
    if (!body.id) {
      sendJson(res, 400, { error: "Missing literature id" });
      return true;
    }
    addHistory(String(body.id));
    sendJson(res, 200, { historyIds: listHistory() });
    return true;
  }

  if (req.method === "GET" && url.pathname === "/api/history") {
    sendJson(res, 200, { historyIds: listHistory() });
    return true;
  }

  return false;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    if (url.pathname.startsWith("/api/")) {
      if (!(await handleApi(req, res, url))) sendJson(res, 404, { error: "Not found" });
      return;
    }

    const filePath = safeFilePath(url.pathname);
    if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": contentTypes.get(ext) || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Literature database running at http://127.0.0.1:${port}/`);
  console.log(`SQLite database: ${dbPath}`);
});
