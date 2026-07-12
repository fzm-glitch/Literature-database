# Literature Database

这是一个面向国际关系专业学生的文献数据库原型。每日简报 skill 只负责发现和供给材料；数据库用于长期沉淀文献、primary source、PDF 原文缓存和后续 GPT 阅读问答入口。

## 主要文件

- `文献数据库前端.html`：单页前端，包含检索、分类、收藏、引用、PDF 阅读器和补充材料上传入口。
- `server/`：本地 HTTP API 和 SQLite 数据访问层。
- `scripts/migrate-html-data.mjs`：把当前 HTML 内置文献迁入 SQLite。
- `sync-daily-briefing-literature.mjs`：从每日简报归档中抽取可入库材料，更新前端内置数据。
- `extract-pdf-text.py`：PDF 原文文本抽取脚本。
- `docs/daily-briefing-skill.md`：当前每日简报 skill 规则副本。
- `assets/ink/`：水墨建筑插画素材。

## 数据原则

- 新闻简报的摘要、研究动机、主要论点、结论等分析文字不进入数据库。
- 数据库只保留文献/材料元数据、分类、原文链接、PDF 缓存路径和 PDF 抽取全文。
- `primary source` 只用于官方法律、条约、白皮书、讲话、档案、原始地图/图片/数据等原始材料。
- 学术论文、工作论文、智库报告、研究报告、政策分析、文献史和专家评论均为 `secondary source`。

## 默认路径

同步脚本默认读取：

`/Users/feizheming/Desktop/每日简报`

默认更新当前项目里的：

`文献数据库前端.html`

默认缓存目录：

`literature-cache/`

`literature-cache/` 已加入 `.gitignore`，不要把本地 PDF 缓存和全文缓存推到 GitHub。

## 可配置环境变量

换机器或接后端时，可以用环境变量覆盖默认路径：

`DAILY_BRIEFING_ROOT`：每日简报 Markdown 归档目录。

`LITERATURE_DATABASE_HTML`：需要更新的 HTML 数据库文件。

`LITERATURE_CACHE_ROOT`：PDF 和全文缓存目录。

`PDF_EXTRACTOR_PATH`：PDF 文本抽取脚本路径。

示例：

```bash
DAILY_BRIEFING_ROOT=/path/to/briefings \
LITERATURE_DATABASE_HTML=/path/to/文献数据库前端.html \
LITERATURE_CACHE_ROOT=/path/to/cache \
node sync-daily-briefing-literature.mjs
```

## 本地运行

推荐启动本地服务。它会提供前端页面、API 和 SQLite 数据库：

```bash
npm run db:init
npm run dev
```

然后访问：

`http://127.0.0.1:8765/`

SQLite 默认数据库位置：

`data/literature.db`

`data/` 已加入 `.gitignore`，不要把本地数据库、收藏历史和后续上传文件推到 GitHub。

也可以直接打开 HTML，或在项目目录启动静态服务作为降级预览：

```bash
python3 -m http.server 8765
```

然后访问：

`http://127.0.0.1:8765/文献数据库前端.html`

直接打开 HTML 或普通静态服务时，页面会回退到内置静态数据；收藏和历史只保存在浏览器本地。

## 当前本地 API

- `GET /api/health`：检查本地服务和数据库路径。
- `GET /api/literatures`：读取文献列表，同时返回收藏和浏览历史 ID。
- `GET /api/literatures/:id`：读取单条文献详情。
- `PUT /api/favorites/:id`：收藏文献。
- `DELETE /api/favorites/:id`：取消收藏。
- `GET /api/history`：读取浏览历史。
- `POST /api/history`：记录浏览历史。

## 同步

```bash
node sync-daily-briefing-literature.mjs
```

同步脚本现在会把每日简报解析结果写入 SQLite，并继续兼容旧流程，更新 HTML 的 `importedLiteraturePapers` 作为静态降级数据。
