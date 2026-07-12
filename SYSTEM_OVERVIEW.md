# 文献数据库系统说明

## 项目定位

每日简报和文献数据库是两个不同层次：

- 每日简报：生成当天新闻简报，并顺带发现可入库的文献和第一手材料。
- 文献数据库：长期建设为国际关系专业学生的交流、查阅和阅读平台。

因此，简报中的摘要、研究动机、主要论点、结论等分析内容不应作为数据库正文展示。数据库正文应来自 PDF 原文、官方原始文件或后续后端缓存。

## 当前结构

- `文献数据库前端.html`：静态前端原型。
- `server/`：本地 HTTP 服务和 SQLite 数据访问层。
- `scripts/migrate-html-data.mjs`：把 HTML 中的内置文献迁入 SQLite。
- `sync-daily-briefing-literature.mjs`：从每日简报归档同步材料。
- `extract-pdf-text.py`：PDF 全文抽取。
- `docs/daily-briefing-skill.md`：自动化 skill 规则副本。
- `assets/ink/`：水墨插画素材。
- `data/literature.db`：本地 SQLite 数据库，已被 `.gitignore` 忽略。
- `literature-cache/`：本地 PDF/文本缓存，已被 `.gitignore` 忽略。

## 本地服务

当前项目已经具备第一版本地后端：

- 启动：`npm run dev`
- 初始化种子数据：`npm run db:init`
- 默认地址：`http://127.0.0.1:8765/`
- 默认数据库：`data/literature.db`

PostgreSQL 和 MySQL 客户端在本机存在，但服务未运行。为了保证个人本地系统每天可自动启动，当前默认使用 Node 22 自带的 SQLite 能力，不依赖外部数据库守护进程。

前端会优先请求 `/api/literatures`。如果本地服务不可用，则回退到 HTML 内置静态数据。

## 入库数据结构

每条材料应至少包含：

- 中英文标题
- 作者或发布机构
- 来源机构/期刊
- 发布日期和年份
- 历史时期
- 地区
- 主题
- 文献类型：`primary source` 或 `secondary source`
- 语言
- sourceUrl：出处页
- pdfUrl：PDF 或全文下载页
- localPdfUrl：本地缓存 PDF，公开仓库版不内置该字段
- fullText：PDF 抽取文本，公开仓库版置空

## Primary / Secondary 分类

`primary source` 只包括原始、未解释的材料，例如：

- 官方法律、法规、法案
- 条约、公报、政府白皮书
- 官方声明、讲话、外交文件
- 档案材料
- 原始地图、图片、照片
- 原始数据集

以下均为 `secondary source`：

- 学术论文、期刊论文、工作论文
- 智库报告、研究报告、政策分析
- 专著、章节、书评
- 文献史、专家评论

原则：不确定时归为 `secondary source`。

## 阅读器逻辑

前端点击词条后：

1. 优先打开 `localPdfUrl` 的本地 PDF。
2. arXiv 可通过 PDF 链接直接嵌入。
3. 没有本地缓存的官方、智库或出版机构远程 PDF 不强行 iframe 嵌入，避免黑框或拒绝访问。
4. 未缓存条目显示提示，并保留“链接”按钮用于核验原文。

要做到每条材料都像文献一样完美打开，后端需要负责 PDF 下载、格式识别、缓存、转换和权限处理。

## 路径配置

同步脚本默认：

- 每日简报：`/Users/feizheming/Desktop/每日简报`
- 数据库 HTML：脚本同目录下的 `文献数据库前端.html`
- 缓存目录：脚本同目录下的 `literature-cache/`

可用环境变量覆盖：

- `DAILY_BRIEFING_ROOT`
- `LITERATURE_DATABASE_HTML`
- `LITERATURE_CACHE_ROOT`
- `PDF_EXTRACTOR_PATH`

## 后端改造建议

1. 已完成第一步：将当前内置文献迁入 SQLite，并提供文献列表、详情、收藏和浏览历史 API。
2. 下一步：将 `sync-daily-briefing-literature.mjs` 改为直接写 SQLite，而不是改写 HTML。
3. 增加 PDF 缓存服务，统一下载、转存、转换和校验。
4. 增加文本抽取服务，为 GPT 问答提供全文上下文。
5. 对拒绝 iframe 的远程来源，后端下载后由本平台提供 PDF 预览。
6. 保留原始 sourceUrl，用于学生核验材料出处。
