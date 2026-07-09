# Literature Database

这是一个面向国际关系专业学生的文献数据库原型。每日简报 skill 只负责发现和供给材料；数据库用于长期沉淀文献、primary source、PDF 原文缓存和后续 GPT 阅读问答入口。

## 主要文件

- `文献数据库前端.html`：单页前端，包含检索、分类、收藏、引用、PDF 阅读器和补充材料上传入口。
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

直接打开 HTML，或在项目目录启动本地静态服务：

```bash
python3 -m http.server 8765
```

然后访问：

`http://127.0.0.1:8765/文献数据库前端.html`

## 同步

```bash
node sync-daily-briefing-literature.mjs
```
