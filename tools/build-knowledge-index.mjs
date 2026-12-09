#!/usr/bin/env node
/**
 * 網站知識索引與文章關聯圖產生器（零外部依賴）
 *
 * 讀取目前 Repository 的已發布文章（src/content/blog/*.{md,mdx}）與既有設定檔：
 *   - src/config/site.ts
 *   - src/lib/themes.ts
 *   - src/lib/topic-curation.ts
 *   - src/lib/content-matrix.ts
 *
 * 產出兩份供後續 AI 工具讀取的結構化資料（不放在 public/，不對外公開部署）：
 *   1. data/knowledge-index.json — 已發布文章結構化索引（保留 sourceFile 追溯原文）
 *   2. data/article-graph.json   — 文章關聯圖（明確區分「實際內部連結」與「分類／中繼資料推導關聯」）
 *
 * 用法：
 *   node tools/build-knowledge-index.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { performance } from 'node:perf_hooks';

const startTime = performance.now();

const ROOT_DIR = process.cwd();
const BLOG_DIR = path.join(ROOT_DIR, 'src', 'content', 'blog');
const SITE_CONFIG_FILE = path.join(ROOT_DIR, 'src', 'config', 'site.ts');
const THEMES_FILE = path.join(ROOT_DIR, 'src', 'lib', 'themes.ts');
const TOPIC_CURATION_FILE = path.join(ROOT_DIR, 'src', 'lib', 'topic-curation.ts');
const CONTENT_MATRIX_FILE = path.join(ROOT_DIR, 'src', 'lib', 'content-matrix.ts');

const OUT_DIR = path.join(ROOT_DIR, 'data');
const KNOWLEDGE_INDEX_FILE = path.join(OUT_DIR, 'knowledge-index.json');
const ARTICLE_GRAPH_FILE = path.join(OUT_DIR, 'article-graph.json');

const SITE_ORIGIN_RE = /^https?:\/\/(?:www\.)?billy4select\.com(?=\/|$|\?|#)/i;

// ---------------------------------------------------------------------------
// 1. 既有 TypeScript 設定檔擷取（唯讀、零外部依賴）
// ---------------------------------------------------------------------------

/**
 * 從 TS 檔案中擷取指定 `export const <name>... = <literal>;` 的字面值並於隔離沙箱求值。
 */
function extractExportedLiteral(filePath, exportName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const declRe = new RegExp(
    `export\\s+const\\s+${exportName}\\b[^=]*=\\s*([\\[{'"\`])`
  );
  const match = declRe.exec(src);
  if (!match) {
    throw new Error(`找不到 ${exportName} 於 ${path.relative(ROOT_DIR, filePath)}`);
  }

  const openChar = match[1];
  const literalStart = match.index + match[0].length - 1;

  // 純字串字面值
  if (openChar === "'" || openChar === '"' || openChar === '`') {
    let i = literalStart + 1;
    while (i < src.length) {
      if (src[i] === '\\') {
        i += 2;
        continue;
      }
      if (src[i] === openChar) {
        const expr = src.slice(literalStart, i + 1);
        return vm.runInNewContext(`(${expr})`, Object.create(null), { timeout: 1000 });
      }
      i++;
    }
    throw new Error(`字串字面值未閉合：${exportName}`);
  }

  // 物件或陣列字面值：正確略過字串與註解計算括號深度
  const closeChar = openChar === '{' ? '}' : ']';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = literalStart; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') i++;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') i++;
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') i++;
      else if (ch === '`') inTemplate = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        const expr = src.slice(literalStart, i + 1);
        return vm.runInNewContext(`(${expr})`, Object.create(null), { timeout: 1000 });
      }
    }
  }

  throw new Error(`物件／陣列字面值未閉合：${exportName}`);
}

// ---------------------------------------------------------------------------
// 2. YAML Frontmatter 解析器（零外部依賴，支援本站全部既有欄位）
// ---------------------------------------------------------------------------

function parseScalar(raw) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === '~') return null;

  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n')
      .replace(/\\\\/g, '\\');
  }

  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }

  // 去除未加引號值的行尾註解
  const commentIdx = trimmed.search(/\s+#/);
  const cleaned = commentIdx === -1 ? trimmed : trimmed.slice(0, commentIdx).trim();

  if (cleaned === 'true') return true;
  if (cleaned === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(cleaned)) return Number(cleaned);
  return cleaned;
}

function parseInlineArray(raw) {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (inDouble) {
      if (ch === '\\' && i + 1 < inner.length) {
        current += ch + inner[++i];
      } else {
        if (ch === '"') inDouble = false;
        current += ch;
      }
    } else if (inSingle) {
      if (ch === "'" && inner[i + 1] === "'") {
        current += "''";
        i++;
      } else {
        if (ch === "'") inSingle = false;
        current += ch;
      }
    } else {
      if (ch === '"') {
        inDouble = true;
        current += ch;
      } else if (ch === "'") {
        inSingle = true;
        current += ch;
      } else if (ch === ',') {
        const val = parseScalar(current);
        if (val !== null && val !== '') items.push(String(val));
        current = '';
      } else {
        current += ch;
      }
    }
  }
  if (current.trim()) {
    const val = parseScalar(current);
    if (val !== null && val !== '') items.push(String(val));
  }
  return items;
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return { data: {}, body: content, nestedCounts: {} };
  }

  const rawYaml = match[1];
  const body = content.slice(match[0].length);
  const lines = rawYaml.split(/\r?\n/);

  const data = {};
  const nestedCounts = { sources: 0, faq: 0, steps: 0 };

  let currentTopKey = null;
  let currentBlockKey = null;
  let blockIndent = null;
  let blockLines = [];

  function flushBlock() {
    if (currentBlockKey !== null) {
      data[currentBlockKey] = blockLines.join('\n').trim();
      currentBlockKey = null;
      blockIndent = null;
      blockLines = [];
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (currentBlockKey !== null) {
      if (line.trim() === '') {
        blockLines.push('');
        continue;
      }
      const indentMatch = line.match(/^(\s+)/);
      const indentLen = indentMatch ? indentMatch[1].length : 0;
      if (indentLen > 0 && (blockIndent === null || indentLen >= blockIndent)) {
        if (blockIndent === null) blockIndent = indentLen;
        blockLines.push(line.slice(blockIndent));
        continue;
      }
      flushBlock();
    }

    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    // 縮排行（清單項目或物件欄位）
    if (/^\s+/.test(line)) {
      if (currentTopKey === 'tags' || currentTopKey === 'crossPillars') {
        const listMatch = trimmed.match(/^-\s*(.*)$/);
        if (listMatch) {
          const val = parseScalar(listMatch[1]);
          if (val !== null && val !== '') {
            if (!Array.isArray(data[currentTopKey])) data[currentTopKey] = [];
            data[currentTopKey].push(String(val));
          }
        }
      } else if (
        (currentTopKey === 'sources' || currentTopKey === 'faq' || currentTopKey === 'steps') &&
        /^-\s+/.test(trimmed)
      ) {
        nestedCounts[currentTopKey]++;
      }
      continue;
    }

    const topMatch = line.match(/^([A-Za-z0-9_-]+)\s*:(.*)$/);
    if (!topMatch) continue;

    const key = topMatch[1];
    const rest = topMatch[2].trim();
    currentTopKey = key;

    if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-') {
      currentBlockKey = key;
      blockIndent = null;
      blockLines = [];
      continue;
    }

    if (rest === '') {
      if (key === 'tags' || key === 'crossPillars') {
        data[key] = [];
      }
      continue;
    }

    if (rest.startsWith('[') && rest.endsWith(']')) {
      data[key] = parseInlineArray(rest);
      continue;
    }

    data[key] = parseScalar(rest);
  }

  flushBlock();

  return { data, body, nestedCounts };
}

function normalizeDateYmd(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  const isoMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(s);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// 3. Markdown 正文解析（標題大綱、摘錄備援與站內連結）
// ---------------------------------------------------------------------------

function stripCodeBlocks(markdown) {
  return markdown.replace(/^(```|~~~)[\s\S]*?^\1[ \t]*$/gm, '');
}

function extractHeadings(body) {
  const cleaned = stripCodeBlocks(body);
  const headings = [];
  for (const line of cleaned.split(/\r?\n/)) {
    const m = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (m) {
      const text = m[2]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_`~]/g, '')
        .trim();
      if (text) headings.push(`${m[1]} ${text}`);
    }
  }
  return headings;
}

/**
 * 僅在文章缺少 frontmatter description 時作為清楚區分的開頭摘錄（不編造摘要）
 */
function extractFallbackExcerpt(body, maxLen = 160) {
  const cleaned = stripCodeBlocks(body)
    .replace(/^#{1,6}\s+.*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_`>~]/g, '');

  const paragraphs = cleaned
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 20);

  if (!paragraphs.length) return null;
  const first = paragraphs[0];
  return first.length > maxLen ? `${first.slice(0, maxLen).trim()}…` : first;
}

function normalizeInternalPath(rawUrl) {
  const trimmed = rawUrl.trim().replace(/^<|>$/g, '');
  if (!trimmed || /^(?:mailto:|tel:|javascript:|data:|#)/i.test(trimmed)) return null;

  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    if (!SITE_ORIGIN_RE.test(trimmed)) return null;
    pathname = trimmed.replace(SITE_ORIGIN_RE, '') || '/';
  } else if (!trimmed.startsWith('/')) {
    return null;
  }

  // 忽略靜態資源
  const withoutHashQuery = pathname.split(/[?#]/)[0];
  if (
    /\.(?:png|jpe?g|webp|gif|svg|ico|avif|css|js|json|xml|txt|pdf|mp4|webm)$/i.test(
      withoutHashQuery
    )
  ) {
    return null;
  }

  return withoutHashQuery || '/';
}

function extractInternalLinks(body) {
  const cleaned = stripCodeBlocks(body);
  const rawLinks = [];

  // 1. Markdown 連結（排除圖片 ![alt](url)）
  const mdLinkRe = /(?<!!)\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
  for (const m of cleaned.matchAll(mdLinkRe)) {
    const anchor = m[1].replace(/[*_`~]/g, '').trim();
    const href = m[2];
    const pathOnly = normalizeInternalPath(href);
    if (pathOnly) {
      rawLinks.push({ rawHref: href, path: pathOnly, anchor });
    }
  }

  // 2. HTML <a href="...">...</a>
  const htmlLinkRe = /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of cleaned.matchAll(htmlLinkRe)) {
    const href = m[1];
    const anchor = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const pathOnly = normalizeInternalPath(href);
    if (pathOnly) {
      rawLinks.push({ rawHref: href, path: pathOnly, anchor });
    }
  }

  return rawLinks;
}

// ---------------------------------------------------------------------------
// 4. 子主題歸屬（重用 src/lib/themes.ts 的 postIds 與關鍵字備援邏輯）
// ---------------------------------------------------------------------------

function buildSubtopicAssignments(publishedArticles, blogThemes) {
  const assignmentBySlug = new Map();

  for (const theme of blogThemes) {
    const primaryArticles = publishedArticles.filter((a) => a.category === theme.name);
    const bySlug = new Map(primaryArticles.map((a) => [a.slug, a]));
    const assigned = new Set();

    for (const subtopic of theme.subtopics) {
      for (const id of subtopic.postIds || []) {
        const matched = bySlug.get(id);
        if (matched && !assigned.has(matched.slug)) {
          assignmentBySlug.set(matched.slug, {
            categorySlug: theme.slug,
            subtopic: { slug: subtopic.slug, name: subtopic.name },
          });
          assigned.add(matched.slug);
        }
      }
    }

    // 尚未列入 postIds 的新文章：依 themes.ts 相同的 keywords 備援規則歸入
    for (const article of primaryArticles) {
      if (assigned.has(article.slug)) continue;
      const haystack = [article.slug, article.title || '', ...(article.tags || [])]
        .join(' ')
        .toLowerCase();
      const matchedSub =
        theme.subtopics.find((sub) =>
          (sub.keywords || []).some((kw) => haystack.includes(kw.toLowerCase()))
        ) ?? theme.subtopics[0];

      assignmentBySlug.set(article.slug, {
        categorySlug: theme.slug,
        subtopic: matchedSub ? { slug: matchedSub.slug, name: matchedSub.name } : null,
      });
      assigned.add(article.slug);
    }
  }

  return assignmentBySlug;
}

// ---------------------------------------------------------------------------
// 5. 主流程
// ---------------------------------------------------------------------------

function main() {
  const siteUrl = String(extractExportedLiteral(SITE_CONFIG_FILE, 'url')).replace(/\/$/, '');
  const blogThemes = extractExportedLiteral(THEMES_FILE, 'blogThemes');
  const themeLearningPaths = extractExportedLiteral(THEMES_FILE, 'themeLearningPaths');
  const articleOutcomes = extractExportedLiteral(TOPIC_CURATION_FILE, 'articleOutcomes');
  const matrixPillars = extractExportedLiteral(CONTENT_MATRIX_FILE, 'MATRIX_PILLARS');

  const files = fs
    .readdirSync(BLOG_DIR)
    .filter((f) => /\.(md|mdx)$/.test(f))
    .sort();

  const nowMs = Date.now();
  let skippedDraftCount = 0;
  let skippedScheduledCount = 0;

  const rawPublished = [];

  for (const filename of files) {
    const slug = filename.replace(/\.(md|mdx)$/, '');
    const fullPath = path.join(BLOG_DIR, filename);
    const sourceFile = path.posix.join('src', 'content', 'blog', filename);
    const content = fs.readFileSync(fullPath, 'utf8');
    const { data, body, nestedCounts } = parseFrontmatter(content);

    // 與 src/lib/blog.ts 的 getPublishedPosts() 一致：排除草稿與未來排程文章
    if (data.draft === true) {
      skippedDraftCount++;
      continue;
    }
    const pubDateMs = data.publishedDate ? new Date(String(data.publishedDate)).getTime() : NaN;
    if (!Number.isNaN(pubDateMs) && pubDateMs > nowMs) {
      skippedScheduledCount++;
      continue;
    }

    const description =
      typeof data.description === 'string' && data.description.trim()
        ? data.description.trim()
        : null;
    const excerpt = description ? null : extractFallbackExcerpt(body);

    const rawTags = Array.isArray(data.tags) ? data.tags.map((t) => String(t).trim()).filter(Boolean) : [];
    const rawCrossPillars = Array.isArray(data.crossPillars)
      ? data.crossPillars.map((p) => String(p).trim()).filter(Boolean)
      : [];

    rawPublished.push({
      slug,
      title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : null,
      url: `${siteUrl}/blog/${slug}/`,
      path: `/blog/${slug}/`,
      sourceFile,
      category: typeof data.category === 'string' && data.category.trim() ? data.category.trim() : null,
      pillar: typeof data.pillar === 'string' && data.pillar.trim() ? data.pillar.trim() : null,
      crossPillars: rawCrossPillars,
      matrixRole:
        typeof data.matrixRole === 'string' && data.matrixRole.trim() ? data.matrixRole.trim() : null,
      articleOutcome:
        typeof articleOutcomes[slug] === 'string' && articleOutcomes[slug].trim()
          ? articleOutcomes[slug].trim()
          : null,
      tags: rawTags,
      description,
      excerpt,
      publishedDate: normalizeDateYmd(data.publishedDate),
      updatedDate: normalizeDateYmd(data.updatedDate),
      author: typeof data.author === 'string' && data.author.trim() ? data.author.trim() : null,
      series: typeof data.series === 'string' && data.series.trim() ? data.series.trim() : null,
      seriesOrder: typeof data.seriesOrder === 'number' ? data.seriesOrder : null,
      featured: data.featured === true,
      boost: data.boost === true,
      testedAt:
        typeof data.testedAt === 'string' && data.testedAt.trim() ? data.testedAt.trim() : null,
      sourcesCount: nestedCounts.sources,
      faqCount: nestedCounts.faq,
      headings: extractHeadings(body),
      _rawLinks: extractInternalLinks(body),
    });
  }

  // 依發布日期新到舊排序（同日期依 slug 排序），確保輸出完全確定
  rawPublished.sort((a, b) => {
    const da = a.publishedDate || '';
    const db = b.publishedDate || '';
    if (da !== db) return db.localeCompare(da);
    return a.slug.localeCompare(b.slug);
  });

  const publishedSlugSet = new Set(rawPublished.map((a) => a.slug));
  const subtopicAssignments = buildSubtopicAssignments(rawPublished, blogThemes);

  // 整理站內連結並建立圖譜邊
  const explicitArticleLinks = [];
  const unresolvedArticleLinks = [];
  const explicitTopicLinks = [];
  const inDegreeMap = new Map(rawPublished.map((a) => [a.slug, 0]));
  const outDegreeMap = new Map(rawPublished.map((a) => [a.slug, 0]));

  const articles = rawPublished.map((item) => {
    const themeInfo = subtopicAssignments.get(item.slug) ?? {
      categorySlug: null,
      subtopic: null,
    };

    const articleLinkMap = new Map();
    const topicLinkMap = new Map();
    const otherPathsSet = new Set();

    for (const link of item._rawLinks) {
      const normalizedPath = link.path.endsWith('/') ? link.path : `${link.path}/`;

      // 文章頁連結 /blog/<slug>/（排除 /blog/ 列表、/blog/tag/...、/blog/page/...、/blog/category/...）
      const blogMatch = normalizedPath.match(/^\/blog\/([^/]+)\/$/);
      if (
        blogMatch &&
        !['tag', 'page', 'category'].includes(blogMatch[1])
      ) {
        const targetSlug = blogMatch[1];
        if (targetSlug === item.slug) continue; // 略過自連

        const exists = publishedSlugSet.has(targetSlug);
        const existing = articleLinkMap.get(targetSlug) ?? {
          slug: targetSlug,
          path: `/blog/${targetSlug}/`,
          url: `${siteUrl}/blog/${targetSlug}/`,
          exists,
          count: 0,
          anchorTexts: [],
          rawHrefs: [],
        };
        existing.count++;
        if (link.anchor && !existing.anchorTexts.includes(link.anchor)) {
          existing.anchorTexts.push(link.anchor);
        }
        if (!existing.rawHrefs.includes(link.rawHref)) {
          existing.rawHrefs.push(link.rawHref);
        }
        articleLinkMap.set(targetSlug, existing);
        continue;
      }

      // 主題頁連結 /topics/<slug>/
      const topicMatch = normalizedPath.match(/^\/topics\/([^/]+)\/$/);
      if (topicMatch) {
        const topicSlug = topicMatch[1];
        const existing = topicLinkMap.get(topicSlug) ?? {
          slug: topicSlug,
          path: `/topics/${topicSlug}/`,
          count: 0,
          anchorTexts: [],
        };
        existing.count++;
        if (link.anchor && !existing.anchorTexts.includes(link.anchor)) {
          existing.anchorTexts.push(link.anchor);
        }
        topicLinkMap.set(topicSlug, existing);
        continue;
      }

      otherPathsSet.add(normalizedPath);
    }

    const articleLinksSorted = [...articleLinkMap.values()].sort((a, b) =>
      a.slug.localeCompare(b.slug)
    );
    const topicLinksSorted = [...topicLinkMap.values()].sort((a, b) =>
      a.slug.localeCompare(b.slug)
    );
    const otherSitePaths = [...otherPathsSet].sort();

    for (const al of articleLinksSorted) {
      if (al.exists) {
        explicitArticleLinks.push({
          from: item.slug,
          to: al.slug,
          count: al.count,
          anchorTexts: al.anchorTexts,
        });
        outDegreeMap.set(item.slug, (outDegreeMap.get(item.slug) || 0) + 1);
        inDegreeMap.set(al.slug, (inDegreeMap.get(al.slug) || 0) + 1);
      } else {
        unresolvedArticleLinks.push({
          from: item.slug,
          targetSlug: al.slug,
          rawHrefs: al.rawHrefs,
          anchorTexts: al.anchorTexts,
        });
      }
    }

    for (const tl of topicLinksSorted) {
      explicitTopicLinks.push({
        from: item.slug,
        topicSlug: tl.slug,
        path: tl.path,
        count: tl.count,
      });
    }

    return {
      slug: item.slug,
      title: item.title,
      url: item.url,
      path: item.path,
      sourceFile: item.sourceFile,
      category: item.category,
      categorySlug: themeInfo.categorySlug,
      subtopic: themeInfo.subtopic,
      pillar: item.pillar,
      crossPillars: item.crossPillars,
      matrixRole: item.matrixRole,
      articleOutcome: item.articleOutcome,
      tags: item.tags,
      description: item.description,
      excerpt: item.excerpt,
      publishedDate: item.publishedDate,
      updatedDate: item.updatedDate,
      author: item.author,
      series: item.series,
      seriesOrder: item.seriesOrder,
      featured: item.featured,
      boost: item.boost,
      testedAt: item.testedAt,
      sourcesCount: item.sourcesCount,
      faqCount: item.faqCount,
      headings: item.headings,
      internalLinks: {
        articles: articleLinksSorted.map(({ rawHrefs, ...rest }) => rest),
        topics: topicLinksSorted,
        otherSitePaths,
      },
    };
  });

  // 統計與缺漏欄位盤點
  const byCategory = {};
  const byPillar = {};
  const byMatrixRole = {};
  const missingFields = {
    title: [],
    description: [],
    publishedDate: [],
    author: [],
    category: [],
    subtopic: [],
    pillar: [],
    matrixRole: [],
    articleOutcome: [],
    tags: [],
  };

  for (const a of articles) {
    if (a.category) byCategory[a.category] = (byCategory[a.category] || 0) + 1;
    if (a.pillar) byPillar[a.pillar] = (byPillar[a.pillar] || 0) + 1;
    if (a.matrixRole) byMatrixRole[a.matrixRole] = (byMatrixRole[a.matrixRole] || 0) + 1;

    if (!a.title) missingFields.title.push(a.slug);
    if (!a.description) missingFields.description.push(a.slug);
    if (!a.publishedDate) missingFields.publishedDate.push(a.slug);
    if (!a.author) missingFields.author.push(a.slug);
    if (!a.category) missingFields.category.push(a.slug);
    if (!a.subtopic) missingFields.subtopic.push(a.slug);
    if (!a.pillar) missingFields.pillar.push(a.slug);
    if (!a.matrixRole) missingFields.matrixRole.push(a.slug);
    if (!a.articleOutcome) missingFields.articleOutcome.push(a.slug);
    if (!a.tags.length) missingFields.tags.push(a.slug);
  }

  const generatedAt = new Date().toISOString();

  // -------------------------------------------------------------------------
  // 產物 1：data/knowledge-index.json
  // -------------------------------------------------------------------------
  const knowledgeIndex = {
    schemaVersion: '1.0.0',
    generatedAt,
    siteUrl,
    sources: {
      blogDir: 'src/content/blog',
      siteConfig: 'src/config/site.ts',
      themesConfig: 'src/lib/themes.ts',
      topicCurationConfig: 'src/lib/topic-curation.ts',
      contentMatrixConfig: 'src/lib/content-matrix.ts',
    },
    stats: {
      totalFilesScanned: files.length,
      publishedArticleCount: articles.length,
      skippedDraftCount,
      skippedScheduledCount,
      byCategory,
      byPillar,
      byMatrixRole,
      explicitArticleLinkEdges: explicitArticleLinks.length,
      unresolvedArticleLinkCount: unresolvedArticleLinks.length,
      missingFields,
    },
    articles,
  };

  // -------------------------------------------------------------------------
  // 產物 2：data/article-graph.json
  // -------------------------------------------------------------------------
  const nodes = articles.map((a) => ({
    slug: a.slug,
    title: a.title,
    path: a.path,
    sourceFile: a.sourceFile,
    category: a.category,
    categorySlug: a.categorySlug,
    subtopicSlug: a.subtopic?.slug ?? null,
    pillar: a.pillar,
    crossPillars: a.crossPillars,
    matrixRole: a.matrixRole,
    series: a.series,
    seriesOrder: a.seriesOrder,
    inDegree: inDegreeMap.get(a.slug) ?? 0,
    outDegree: outDegreeMap.get(a.slug) ?? 0,
  }));

  // 推導關聯 A：依 Pillar 與 CrossPillars
  const derivedByPillar = {};
  for (const [pillarId, meta] of Object.entries(matrixPillars)) {
    derivedByPillar[pillarId] = {
      name: meta.name,
      hubHref: meta.hubHref,
      primaryArticles: articles.filter((a) => a.pillar === pillarId).map((a) => a.slug),
      crossReferencedBy: articles
        .filter((a) => a.crossPillars.includes(pillarId))
        .map((a) => a.slug),
    };
  }

  // 推導關聯 B：依公開分類與子主題
  const derivedByCategory = {};
  for (const theme of blogThemes) {
    const subtopicsMap = {};
    for (const sub of theme.subtopics) {
      subtopicsMap[sub.slug] = {
        name: sub.name,
        articles: articles
          .filter((a) => a.categorySlug === theme.slug && a.subtopic?.slug === sub.slug)
          .map((a) => a.slug),
      };
    }
    derivedByCategory[theme.slug] = {
      name: theme.name,
      articles: articles.filter((a) => a.categorySlug === theme.slug).map((a) => a.slug),
      subtopics: subtopicsMap,
    };
  }

  // 推導關聯 C：依文章系列（frontmatter series / seriesOrder）
  const derivedBySeries = {};
  for (const a of articles) {
    if (!a.series) continue;
    if (!derivedBySeries[a.series]) derivedBySeries[a.series] = [];
    derivedBySeries[a.series].push({ slug: a.slug, seriesOrder: a.seriesOrder });
  }
  for (const seriesName of Object.keys(derivedBySeries)) {
    derivedBySeries[seriesName].sort(
      (x, y) => (x.seriesOrder ?? 999) - (y.seriesOrder ?? 999) || x.slug.localeCompare(y.slug)
    );
  }

  // 推導關聯 D：依 themes.ts 學習路線
  const derivedByLearningPath = [];
  for (const [themeSlug, paths] of Object.entries(themeLearningPaths)) {
    for (const lp of paths) {
      derivedByLearningPath.push({
        themeSlug,
        pathId: lp.id,
        label: lp.label,
        title: lp.title,
        steps: (lp.steps || []).map((s) => s.slug),
      });
    }
  }

  // 推導關聯 E：共同標籤（僅保留共同標籤 >= 2 個的配對，避免噪音）
  const sharedTags = [];
  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    if (!a.tags.length) continue;
    const setA = new Set(a.tags);
    for (let j = i + 1; j < articles.length; j++) {
      const b = articles[j];
      if (!b.tags.length) continue;
      const overlap = b.tags.filter((t) => setA.has(t));
      if (overlap.length >= 2) {
        sharedTags.push({
          a: a.slug,
          b: b.slug,
          sharedTags: overlap,
          count: overlap.length,
        });
      }
    }
  }
  sharedTags.sort((x, y) => y.count - x.count || x.a.localeCompare(y.a) || x.b.localeCompare(y.b));

  const zeroInboundArticles = nodes.filter((n) => n.inDegree === 0).map((n) => n.slug);
  const zeroOutboundArticleLinks = nodes.filter((n) => n.outDegree === 0).map((n) => n.slug);

  const articleGraph = {
    schemaVersion: '1.0.0',
    generatedAt,
    note: 'explicitRelations 為文章內文實際存在的超連結；derivedRelations 為依分類、子主題、Pillar、系列、學習路線與共同標籤推導出的關聯，兩者明確分離。',
    stats: {
      nodeCount: nodes.length,
      explicitArticleLinkEdgeCount: explicitArticleLinks.length,
      explicitArticleLinkOccurrenceCount: explicitArticleLinks.reduce((sum, e) => sum + e.count, 0),
      explicitTopicLinkEdgeCount: explicitTopicLinks.length,
      unresolvedArticleLinkCount: unresolvedArticleLinks.length,
      zeroInboundArticlesCount: zeroInboundArticles.length,
      zeroOutboundArticleLinksCount: zeroOutboundArticleLinks.length,
      sharedTagPairsCount: sharedTags.length,
    },
    nodes,
    explicitRelations: {
      articleLinks: explicitArticleLinks,
      unresolvedArticleLinks,
      topicLinks: explicitTopicLinks,
    },
    derivedRelations: {
      byPillar: derivedByPillar,
      byCategory: derivedByCategory,
      bySeries: derivedBySeries,
      byLearningPath: derivedByLearningPath,
      sharedTags,
    },
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(KNOWLEDGE_INDEX_FILE, `${JSON.stringify(knowledgeIndex, null, 2)}\n`, 'utf8');
  fs.writeFileSync(ARTICLE_GRAPH_FILE, `${JSON.stringify(articleGraph, null, 2)}\n`, 'utf8');

  const elapsedMs = (performance.now() - startTime).toFixed(1);
  console.log(`✅ 知識索引建置完成（耗時 ${elapsedMs} ms）`);
  console.log(
    `   已發布文章：${articles.length} 篇（掃描 ${files.length} 檔，略過草稿 ${skippedDraftCount}、排程 ${skippedScheduledCount}）`
  );
  console.log(
    `   實際文章內鏈：${explicitArticleLinks.length} 條唯一有向邊（共 ${articleGraph.stats.explicitArticleLinkOccurrenceCount} 次出現），失效／未對應：${unresolvedArticleLinks.length} 條`
  );
  console.log(
    `   主題頁內鏈：${explicitTopicLinks.length} 條唯一邊；零入站文章：${zeroInboundArticles.length} 篇；零出站文章內鏈：${zeroOutboundArticleLinks.length} 篇`
  );
  console.log(
    `   輸出檔案：data/knowledge-index.json (${(fs.statSync(KNOWLEDGE_INDEX_FILE).size / 1024).toFixed(1)} KB), data/article-graph.json (${(fs.statSync(ARTICLE_GRAPH_FILE).size / 1024).toFixed(1)} KB)`
  );
}

main();
