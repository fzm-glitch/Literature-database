---
name: daily-briefing
description: Generate a concise Chinese daily evening briefing focused on important international news and related primary sources, academic literature, and expert materials on US-China relations, geopolitics, and Taiwan Strait issues from 1912 to the present, then save the exact final Markdown report to the Desktop 每日简报 archive path and sync eligible literature into the local database. Use when the user asks for 每日简报, 每日晚间重点简报, daily briefing, China-US-Taiwan news briefings, or recurring briefings that combine real-time news, historical/current sources, citations, local Markdown archiving, and deduplicated database updates.
---

# Daily Briefing

## Purpose

Produce a concise but substantive Chinese briefing for the current day. Cover only important international news from the last 24 hours, prioritizing China, the United States, and Taiwan. Add source/literature materials from 1912 onward that help interpret those developments, including primary sources and scholarship in any language.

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

4. Browse for related primary sources, academic literature, and expert materials.
   - Search from 1912-01-01, after the 1911 Revolution and the establishment of the Republic of China, through the report date.
   - Select materials connected to the day's news and to US-China relations, geopolitics, Taiwan Strait issues, cross-Strait relations, US Taiwan/China policy, Chinese Taiwan/US policy, semiconductors, export controls, Indo-Pacific security, deterrence, crisis management, sanctions, geoeconomics, alliance politics, or historical roots of these issues.
   - Include primary sources when relevant: treaties, communiques, laws, official statements, diplomatic cables, speeches, white papers, archival documents, party/state documents, court filings, sanctions/export-control rules, or original datasets.
   - Include scholarship or named-expert materials: journal articles, books/book chapters, working papers, preprints, university/research institute reports, think-tank reports, and expert policy papers.
   - Any language is acceptable. If the original language is not Chinese, provide a Chinese translation of the title and a Chinese summary/analysis. Preserve the original title and language metadata.
   - Every daily briefing must include five required, distinct source/literature cards:
     - exactly one primary source;
     - exactly one English-language academic/expert item;
     - exactly one Chinese-language academic/expert item;
     - exactly one pre-2000 item;
     - exactly one post-2000 item.
   - Do not let one material satisfy multiple required slots. Select five separate materials so each required category has its own card.
   - If a strongly relevant third-language item exists, it may be added as an optional sixth card, but it must not replace any of the five required cards.
   - Do not finalize a briefing as complete unless all five required non-duplicate materials are present. If exhaustive search cannot find one required category, state the missing category, search scope, and reason clearly instead of silently reducing the count.
   - Do not require the materials to be recent. Historical materials are preferred when they materially clarify today's news.
   - Select materials that are directly useful for interpreting the day's news, but diversify sources and periods. Do not rely on a single platform such as arXiv unless no other credible sources are available.
   - Chinese-language sources may include CSSCI/CNKI-indexed journals, university/research institute reports, official think-tank papers, named-expert policy papers, historical archives, or official document collections; English-language sources may include JSTOR/Project MUSE metadata, DOI landing pages, SSRN, NBER/CEPR working papers, university papers, peer-reviewed journals, think-tank reports, official archives, and government document repositories.
   - For database compatibility, every source/literature card must have a direct, stable source URL that identifies the exact document, paper, report, archival record, or official publication. Acceptable links include `arxiv.org/abs/<id>`, DOI landing pages, journal article pages, SSRN paper pages, institutional report pages, official archive records, government document pages, or direct PDF URLs.
   - Do not use a generic search page, homepage, topic hub, news article, press release, or bare organization URL as the literature source. Examples to avoid: `https://arxiv.org/`, Google Scholar search pages, CNKI search result pages, think-tank homepage pages, or news pages that only mention a paper.
   - Prefer items with accessible PDF or full-text pages. If a credible Chinese article has only a stable abstract/metadata page and no open PDF, it may be included in the briefing only when clearly valuable, but mark `数据库入库状态：暂不入库（无可访问 PDF/全文）`.
   - Before including an item, verify that the title on the source page or PDF matches the title in the card. If the source page/PDF title differs, use the source page/PDF title as the authoritative title and mention the daily-news relevance in the analysis fields.
   - Verify author names from the exact source page or the first page of the PDF. Do not write vague placeholders such as `作者栏列出多名研究者`, `作者以 PDF 为准`, or `本轮检索未完整展开作者列表`.
   - If there are many authors, list the first five authors followed by `等` only after confirming the names on the source page or PDF.
   - Do not invent literature, DOIs, datasets, policy documents, citations, or links.
   - Before finalizing cards, check previous daily briefing archives under `/Users/feizheming/Desktop/每日简报` and the local database file, when present, to avoid repeating materials that were already saved or uploaded. Deduplicate by DOI, arXiv ID, stable URL, title, and normalized Chinese/English title variants.
   - If all highly relevant materials have already been stored, choose the next-best non-duplicate materials and state that deduplication affected selection.
   - If fewer than the five required trustworthy non-duplicate materials can be found after exhaustive search, mark the briefing's source/literature section as incomplete and state exactly which required slot is missing.

5. Write the briefing in Chinese Markdown with exactly these sections:
   - `# <main title>`
   - Generation time, news window, and literature window.
   - `## 一、重要国际新闻`
   - `## 二、关联文献与第一手材料`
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

## Source and Literature Card Format

For every source/literature item, use `### 材料卡片 N` and include:

- 作者
- 中文标题
- 英文标题
- 原文标题
- 原文语言
- 材料类型
- 类别标签
- 历史时期
- 地区
- 主题
- 文献类型
- 语言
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

Use `材料类型` values such as `第一手材料`, `学术论文`, `专著/章节`, `工作论文`, `智库报告`, `政策文件`, or `档案材料`. Use `类别标签` to show the one required slot the item satisfies: exactly one of `第一手材料`, `英文文献`, `中文文献`, `2000年前`, or `2000年后`. Use `第三国语言材料` only for an optional sixth card.

For database compatibility, also classify every source/literature card with these fields:

- `历史时期`: choose one concise period label, preferably one of `战后秩序与两岸分治（1945-1949）`, `冷战与中美台三角（1950-1978）`, `建交后秩序调整（1979-1994）`, `台海危机与全球化（1995-2008）`, `再平衡与海洋争端（2009-2016）`, `战略竞争与科技地缘政治（2017-至今）`, or `通史/跨时期`.
- `地区`: list one or more geographic scopes separated by `、`, such as `中国大陆`, `台湾/台海`, `美国`, `日本`, `韩国`, `东南亚`, `印太`, or `全球`.
- `主题`: list one to four research themes separated by `、`, such as `中美关系`, `台海关系`, `东亚安全`, `科技竞争`, `地缘经济`, `国际法与制度`, `全球治理`, or `文化与社会`.
- `文献类型`: use exactly `primary source` only for original, uninterpreted source materials: official laws, statutes, treaties, communiques, white papers, government statements, speeches, diplomatic cables, archival records, original maps/images/photos, original datasets, or other direct records produced by an actor/institution involved in the event. Use exactly `secondary source` for all scholarship, journal articles, working papers, books/chapters, think-tank reports, policy analysis, research reports, book reviews, documentary histories, and expert commentary, even when they quote or reproduce primary sources. When uncertain, classify as `secondary source`.
- `语言`: use the original document language in Chinese display form, such as `中文`, `英文`, `日文`, `韩文`, or another exact language. This field must match `原文语言` unless there is a clear reason to normalize it for database display.

For non-Chinese materials, `中文标题` must be a faithful Chinese translation. For Chinese materials, `中文标题` and `原文标题` may be identical. `英文标题` is required for every item: use the original English title for English materials, and provide a faithful English translation for Chinese or third-language materials. This keeps the literature database display bilingual while preserving the original document language.

For `引用/依托内容`, name verifiable materials the author relies on, such as papers, datasets, laws, policy files, official statements, news reports, institutional reports, or model/data sources. Provide links when available. If the full bibliography is inaccessible, write `完整参考文献不可访问` and list only verifiable relied-on materials.

For `作者`, use clean human-readable names verified from the exact paper/report page, archive record, official document, or PDF. For official primary sources without personal authors, use the issuing institution, such as `中华人民共和国外交部`, `U.S. Department of State`, or `United Nations`. The field must be suitable for direct display in the literature database.

For `数据库入库状态`, use exactly one of:

- `可入库` when the item has a stable exact source URL and accessible PDF/full text, and the source/PDF title has been checked.
- `暂不入库（无可访问 PDF/全文）` when the item is useful for the briefing but lacks accessible PDF/full text.
- `暂不入库（来源不稳定）` when the item is useful for the briefing but only has a database/search/result page link.

Prefer `可入库` items. A normal briefing should include only `可入库` source/literature cards unless there is a strong analytical reason to include one non-ingestable item.

## Deduplication Rules

Before selecting source/literature cards:

- Search existing Markdown archives under `/Users/feizheming/Desktop/每日简报`.
- Search the local database file `/Users/feizheming/Documents/简报/文献数据库前端.html` when it exists.
- Treat a material as duplicate if DOI, arXiv ID, stable URL, exact title, translated title, or highly similar normalized title already appears.
- Do not include duplicates unless the user explicitly asks for a repeated canonical document.
- Record any skipped duplicate or unavailable category briefly in the source status or memory update.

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
- The sync scans `/Users/feizheming/Desktop/每日简报`, extracts only the source/literature cards, deduplicates by DOI, arXiv ID, stable URL, or title, keeps source links and local archive paths, and rewrites the database import block.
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
