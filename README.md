# Literature Database

这是一个本地文献数据库原型，用于管理每日简报沉淀下来的学术文献、PDF 原文、水墨风格文献卡片和后续 GPT 阅读分析入口。

## 主要内容

- `文献数据库前端.html`：可直接打开的单页前端。
- `SYSTEM_OVERVIEW.md`：系统说明、入库规则和后端改造建议。
- `sync-daily-briefing-literature.mjs`：从本地每日简报归档同步文献。
- `extract-pdf-text.py`：PDF 全文抽取脚本。
- `assets/ink/`：水墨建筑插画素材。
- `literature-cache/`：当前已校验文献的 PDF 与文本缓存。

## 当前状态

当前只允许真实文献进入数据库，不录入新闻页面。同步脚本会校验 PDF 可访问性，并检查 PDF 标题和简报标题是否匹配。

## 快速使用

直接打开：

```text
文献数据库前端.html
```

同步每日简报文献：

```bash
node sync-daily-briefing-literature.mjs
```

详细规则见 `SYSTEM_OVERVIEW.md`。
