---
name: daily-briefing
description: Generate a concise Chinese daily evening briefing focused on important international news and related academic or expert literature, then save the exact final Markdown report to the Desktop 每日简报 archive path. Use when the user asks for 每日简报, 每日晚间重点简报, daily briefing, China-US-Taiwan news briefings, or recurring briefings that combine real-time news, recent scholarship, citations, and local Markdown archiving.
---

# Daily Briefing

## Purpose

Produce a concise but substantive Chinese briefing for the current day. Cover only important international news from the last 24 hours, prioritizing China, the United States, and Taiwan, and add recent academic or expert literature that helps interpret those developments.

## Required Workflow

1. Read automation memory first when an `Automation ID` or memory path is provided.
   - Use `$CODEX_HOME/automations/<automation_id>/memory.md`.
   - Create it only if it is missing and the directory is writable.
   - Use memory to avoid repeating recent judgments and to record the final archive path.

2. Confirm current date, time, and timezone.
   - Use the environment date/time when available.
   - If relative dates are involved, state exact dates in the report.

3. Browse for current news.
   - Real-time browsing is mandatory for this skill.
   - Scan the past 24 hours for important international news.
   - Prioritize China, the United States, Taiwan, US-China relations, Taiwan Strait developments, geopolitics, macroeconomics, financial markets, technology policy, public safety, and major social events.
   - Include 5-8 genuinely important items when available.
   - Include other major international events only when they affect US-China strategic competition, Indo-Pacific resource allocation, global supply chains, energy security, or financial markets.
   - Do not pad the briefing. If a topic has no meaningful new development, say so or omit it.
   - Prefer primary or high-reliability sources: official statements, AP, Reuters, Financial Times, Bloomberg, Nikkei Asia, major think tanks, or direct institutional releases. If a page does not expose a precise timestamp, say so.

4. Browse for recent academic or expert literature.
   - Search the last six months relative to the report date.
   - Use only credible, relevant materials written by scholars, researchers, or named experts: journal articles, working papers, preprints, university or research institute reports, and think tank reports.
   - Focus on US-China relations, Taiwan Strait dynamics, cross-Strait relations, US Taiwan/China policy, Chinese Taiwan/US policy, semiconductors, export controls, Indo-Pacific security, deterrence, crisis management, sanctions, and geoeconomics.
   - Select literature that is directly useful for interpreting the day's news, but diversify the literature sources. Do not rely on a single platform such as arXiv unless no other credible sources are available.
   - Include both English-language and Chinese-language literature when credible current materials exist. Chinese-language sources may include CSSCI/CNKI-indexed journals, university/research institute reports, official think-tank papers, or named-expert policy papers; English-language sources may include arXiv, SSRN, NBER/CEPR working papers, university papers, peer-reviewed journals, and think-tank reports.
   - For database compatibility, every literature card must have a direct, stable source URL that identifies the exact paper/report. Acceptable links include `arxiv.org/abs/<id>`, DOI landing pages, journal article pages, SSRN paper pages, institutional report pages, or direct PDF URLs.
   - Do not use a generic search page, homepage, topic hub, news article, press release, or bare organization URL as the literature source. Examples to avoid: `https://arxiv.org/`, Google Scholar search pages, CNKI search result pages, think-tank homepage pages, or news pages that only mention a paper.
   - Prefer items with accessible PDF or full-text pages. If a credible Chinese article has only a stable abstract/metadata page and no open PDF, it may be included in the briefing only when clearly valuable, but mark `数据库入库状态：暂不入库（无可访问 PDF/全文）`.
   - Before including an item, verify that the title on the source page or PDF matches the title in the card. If the source page/PDF title differs, use the source page/PDF title as the authoritative title and mention the daily-news relevance in the analysis fields.
   - Verify author names from the exact source page or the first page of the PDF. Do not write vague placeholders such as `作者栏列出多名研究者`, `作者以 PDF 为准`, or `本轮检索未完整展开作者列表`.
   - If there are many authors, list the first five authors followed by `等` only after confirming the names on the source page or PDF.
   - Do not invent literature, DOIs, datasets, policy documents, citations, or links.
   - If few credible new works exist, state the search scope and include only the trustworthy items.

5. Write the briefing in Chinese Markdown with exactly these sections:
   - `# <main title>`
   - Generation time, news window, and literature window.
   - `## 一、重要国际新闻`
   - `## 二、近半年学术/专家文献`
   - `## 三、本地归档`

## News Item Format

For every news item, include:

- 标题
- 时间
- 标签
- 摘要
- 为什么值得关注
- 来源
- 关键词

Use short, analytical summaries. Make clear when the exact hour is unavailable or when an item is included as context rather than a fresh development.

## Literature Card Format

For every literature item, use `### 文献卡片 N` and include:

- 作者
- 中文标题
- 英文标题
- 发布机构/期刊
- 发布日期
- 来源链接或 DOI
- PDF/全文链接
- 数据库入库状态
- 摘要
- 研究动机
- 主要论点
- 主要论据
- 引用/依托内容
- 结论
- 为什么能帮助理解今天的中美台新闻
- 关键词

For `引用/依托内容`, name verifiable materials the author relies on, such as papers, datasets, laws, policy files, official statements, news reports, institutional reports, or model/data sources. Provide links when available. If the full bibliography is inaccessible, write `完整参考文献不可访问` and list only verifiable relied-on materials.

For `作者`, use clean human-readable names verified from the exact paper/report page or PDF. The field must be suitable for direct display in the literature database.

For `数据库入库状态`, use exactly one of:

- `可入库` when the item has a stable exact source URL and accessible PDF/full text, and the source/PDF title has been checked.
- `暂不入库（无可访问 PDF/全文）` when the item is useful for the briefing but lacks accessible PDF/full text.
- `暂不入库（来源不稳定）` when the item is useful for the briefing but only has a database/search/result page link.

Prefer `可入库` items. A normal briefing should include only `可入库` literature unless there is a strong analytical reason to include one non-ingestable item.

## Local Archive

Save the exact final report as a Markdown file. The required archive path is:

`/Users/feizheming/Desktop/每日简报/YYYY/MM/YYYY-MM-DD_HHMM_大标题.md`

Rules:

- Use the report date and local time.
- Create the year/month directory if permitted.
- Use a short Chinese `大标题` that reflects the core topic and is suitable for a filename, such as `中美台晚间简报`, `台海与半导体简报`, or `中美科技政策简报`.
- If the target filename already exists, append `-2`, `-3`, etc. Do not overwrite.
- Add YAML frontmatter at the top:
  - `date`
  - `generated_at`
  - `timezone`
  - `main_title`
  - `news_window`
  - `literature_window`
  - `source_status`
- After writing, verify the file exists at the target path with a filesystem check.
- Only after verification, write the archive path in `## 三、本地归档`.
- If writing to the desktop path fails because of permissions or any other cause, do not save to another location. State the failure clearly and request the needed desktop write permission.
- Do not save daily briefing archives under `/Users/feizheming/Desktop/文献管理`; that folder is reserved for other literature-management work.

## Literature Database Sync

After the Markdown archive is saved and verified, also update the local literature database when the workspace file exists:

- Database HTML: `/Users/feizheming/Documents/简报/文献数据库前端.html`
- Sync command: run `node sync-daily-briefing-literature.mjs` from `/Users/feizheming/Documents/简报`
- The sync scans `/Users/feizheming/Desktop/每日简报`, extracts only the academic/expert literature cards, deduplicates by arXiv ID or title, keeps source links and local archive paths, and rewrites the database import block.
- Do not import news items into the database.
- If the sync command fails, report the failure after the briefing archive path instead of silently skipping it.

## Memory Update

Before final response, update automation memory when an automation memory path is provided. Record:

- Run time and timezone.
- Main theme.
- News source status and any timestamp limitations.
- Literature selected or the search scope if no credible literature was found.
- Archive status and verified path, or the exact failure reason.

## Exclusions

Do not check unread email. Do not organize tomorrow's tasks. Do not output a tomorrow priority list. If browsing is unavailable, state that real-time verification is impossible and do not present stale information as latest news.
