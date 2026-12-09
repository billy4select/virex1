#!/usr/bin/env node
/**
 * 網站文章知識查詢與全文閱讀工具（零外部依賴）
 *
 * 設計原則：
 *   - 原始 Markdown（src/content/blog/*.md）為文章內容唯一真實來源（Single Source of Truth）。
 *   - data/knowledge-index.json 與 data/article-graph.json 負責基本資料、分類與圖譜結構。
 *   - 不修改任何原始文章或既有設定檔；讀取全文與段落時絕不靜默截斷，並保留實際 1-based 行號。
 *
 * 支援子指令：
 *   search <query> [--limit N] [--category <name>] [--pillar <id>] [--json]
 *   read <slug> [--json]
 *   section <slug> <heading-query> [--json]
 *   batch-read <slug1,slug2,...> [--section <heading-query>] [--force] [--json]
 *   outline <slug> [--json]
 *   neighbors <slug> [--json]
 *   stats [--json]
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const BLOG_DIR = path.join(ROOT_DIR, 'src', 'content', 'blog');
const KNOWLEDGE_INDEX_FILE = path.join(ROOT_DIR, 'data', 'knowledge-index.json');
const ARTICLE_GRAPH_FILE = path.join(ROOT_DIR, 'data', 'article-graph.json');

const DEFAULT_SEARCH_LIMIT = 10;
const BATCH_READ_SOFT_CHAR_LIMIT = 120000;

// 繁體中文高頻虛詞／疑問詞停用表（僅過濾無實質檢索辨識度的語法詞，不誤殺領域名詞）
const ZH_STOPWORDS = new Set([
  '的', '了', '是', '在', '有', '和', '與', '及', '或', '也', '都', '就', '會', '要', '能',
  '嗎', '呢', '吧', '啊', '呀', '哦', '喔', '我', '你', '他', '她', '它', '這', '那', '個',
  '之', '於', '把', '被', '讓', '從', '到', '為', '以', '對', '很', '更', '最', '還', '但',
  '而', '卻', '又', '再', '才', '只', '不', '沒', '無', '非', '所', '其', '此', '該', '每',
  '各', '些', '著', '過', '給', '跟', '向', '往', '由', '因', '若', '如', '雖', '然', '即',
  '便', '並', '且', '則', '既', '已', '將', '可', '應', '須', '需', '想', '去', '來', '做',
  '用', '看', '說', '寫', '找', '問', '先', '後', '上', '下', '中', '裡', '內', '外',
  '如果', '因為', '所以', '什麼', '怎麼', '如何', '為什麼', '哪些', '哪個', '哪裡', '是否',
  '是不是', '會不會', '能不能', '有沒有', '要不要', '怎麼辦', '有哪些', '還是', '應該',
  '可以', '一個', '一種', '一下', '一些', '自己', '我們', '你們', '他們', '其實', '只是',
  '真的', '已經', '一直', '比較', '目前', '之後', '以前', '以後', '開始', '時候', '可能',
  '需要', '透過', '進行', '相關', '以及', '或者', '但是', '不過', '而且', '同時', '另外',
  '這個', '那個', '這些', '那些', '這裡', '那裡', '這樣', '那樣', '的話', '就是', '不是',
  '沒有', '不會', '不要', '不能', '無法', '必須', '應該要', '如何做', '怎麼做', '怎麼樣',
  '怎樣', '到底', '究竟', '應該先', '還是先', '比較好', '值得嗎', '有用嗎', '適合嗎',
]);

const EN_STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'to', 'of', 'in', 'on', 'at', 'by',
  'for', 'with', 'about', 'as', 'into', 'from', 'or', 'and', 'but', 'if', 'not', 'no', 'so',
  'it', 'its', 'this', 'that', 'can', 'will', 'do', 'does', 'did', 'how', 'what', 'why',
  'when', 'where', 'who', 'which', 'vs',
]);

const zhSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-Hant', { granularity: 'word' })
    : null;

// ---------------------------------------------------------------------------
// 1. 基礎資料載入與同步檢查
// ---------------------------------------------------------------------------

function loadJsonFile(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`找不到 ${label}（${path.relative(ROOT_DIR, filePath)}），請先執行 node tools/build-knowledge-index.mjs`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadKnowledgeBase() {
  const indexData = loadJsonFile(KNOWLEDGE_INDEX_FILE, '知識索引');
  const graphData = loadJsonFile(ARTICLE_GRAPH_FILE, '文章關聯圖');
  const articleMap = new Map(indexData.articles.map((a) => [a.slug, a]));
  const syncStatus = checkIndexSync(indexData);
  return { indexData, graphData, articleMap, syncStatus };
}

function checkIndexSync(indexData) {
  const diskFiles = fs.existsSync(BLOG_DIR)
    ? fs
        .readdirSync(BLOG_DIR)
        .filter((f) => /\.(md|mdx)$/.test(f))
        .sort()
    : [];

  const diskSlugToFile = new Map(
    diskFiles.map((f) => [f.replace(/\.(md|mdx)$/, ''), path.posix.join('src', 'content', 'blog', f)])
  );

  const indexedSlugs = new Set(indexData.articles.map((a) => a.slug));
  const missingOnDisk = [];
  const unindexedOnDisk = [];
  const draftOrScheduledOnDisk = [];

  for (const a of indexData.articles) {
    const absPath = path.join(ROOT_DIR, a.sourceFile);
    if (!fs.existsSync(absPath)) {
      missingOnDisk.push(a.slug);
    }
  }

  const nowMs = Date.now();
  for (const [slug, relFile] of diskSlugToFile.entries()) {
    if (indexedSlugs.has(slug)) continue;
    const raw = fs.readFileSync(path.join(ROOT_DIR, relFile), 'utf8');
    const fm = parseFrontmatterMinimal(raw);
    const pubMs = fm.publishedDate ? new Date(String(fm.publishedDate)).getTime() : NaN;
    if (fm.draft === true || (!Number.isNaN(pubMs) && pubMs > nowMs)) {
      draftOrScheduledOnDisk.push(slug);
    } else {
      unindexedOnDisk.push(slug);
    }
  }

  const inSync = missingOnDisk.length === 0 && unindexedOnDisk.length === 0;
  return {
    inSync,
    diskFileCount: diskFiles.length,
    indexedArticleCount: indexData.articles.length,
    missingOnDisk,
    unindexedOnDisk,
    draftOrScheduledOnDisk,
  };
}

function warnIfOutOfSync(syncStatus, jsonMode) {
  if (syncStatus.inSync || jsonMode) return;
  const parts = [];
  if (syncStatus.missingOnDisk.length) {
    parts.push(`索引中有 ${syncStatus.missingOnDisk.length} 篇在磁碟找不到：${syncStatus.missingOnDisk.join(', ')}`);
  }
  if (syncStatus.unindexedOnDisk.length) {
    parts.push(`磁碟上有 ${syncStatus.unindexedOnDisk.length} 篇已發布文章尚未進入索引：${syncStatus.unindexedOnDisk.join(', ')}`);
  }
  console.error(`⚠️  [同步警告] knowledge-index.json 與 src/content/blog/ 不一致：${parts.join('；')}。建議執行 node tools/build-knowledge-index.mjs 更新索引。`);
}

// ---------------------------------------------------------------------------
// 2. 原始 Markdown 解析（完整保留原文與 1-based 行號）
// ---------------------------------------------------------------------------

function parseFrontmatterMinimal(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return {};
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const k = kv[1];
    const v = kv[2].trim().replace(/^["']|["']$/g, '');
    if (k === 'draft') fm.draft = v === 'true';
    else if (k === 'publishedDate') fm.publishedDate = v;
  }
  return fm;
}

/**
 * 解析 frontmatter 中的 faq、sources、testNotes 原文文字（供全文搜尋使用，不修改原文）
 */
function extractFrontmatterSearchExtras(fmLines) {
  const faqItems = [];
  const sourceItems = [];
  const testNotesLines = [];

  let currentTopKey = null;
  let currentFaq = null;
  let currentSource = null;
  let inBlockTestNotes = false;
  let blockIndent = null;

  const cleanScalar = (s) => {
    const t = s.trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1).replace(/\\"/g, '"').replace(/''/g, "'");
    }
    return t;
  };

  for (let i = 0; i < fmLines.length; i++) {
    const line = fmLines[i];
    const lineNo = i + 2; // fmLines 從第 2 行開始（第 1 行是 ---）

    if (inBlockTestNotes) {
      if (line.trim() === '') {
        testNotesLines.push({ line: lineNo, text: '' });
        continue;
      }
      const indentMatch = line.match(/^(\s+)/);
      const indentLen = indentMatch ? indentMatch[1].length : 0;
      if (indentLen > 0 && (blockIndent === null || indentLen >= blockIndent)) {
        if (blockIndent === null) blockIndent = indentLen;
        testNotesLines.push({ line: lineNo, text: line.slice(blockIndent) });
        continue;
      }
      inBlockTestNotes = false;
      blockIndent = null;
    }

    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!/^\s+/.test(line)) {
      const top = line.match(/^([A-Za-z0-9_-]+)\s*:(.*)$/);
      if (!top) continue;
      currentTopKey = top[1];
      const rest = top[2].trim();
      if (currentTopKey === 'testNotes') {
        if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-') {
          inBlockTestNotes = true;
          blockIndent = null;
        } else if (rest) {
          testNotesLines.push({ line: lineNo, text: cleanScalar(rest) });
        }
      }
      continue;
    }

    if (currentTopKey === 'faq') {
      const qMatch = trimmed.match(/^-\s*q\s*:\s*(.*)$/) || trimmed.match(/^q\s*:\s*(.*)$/);
      const aMatch = trimmed.match(/^a\s*:\s*(.*)$/);
      if (qMatch) {
        currentFaq = { q: cleanScalar(qMatch[1]), a: '', startLine: lineNo, endLine: lineNo };
        faqItems.push(currentFaq);
      } else if (aMatch && currentFaq) {
        currentFaq.a = cleanScalar(aMatch[1]);
        currentFaq.endLine = lineNo;
      }
    } else if (currentTopKey === 'sources') {
      const lMatch = trimmed.match(/^-\s*label\s*:\s*(.*)$/) || trimmed.match(/^label\s*:\s*(.*)$/);
      const uMatch = trimmed.match(/^url\s*:\s*(.*)$/);
      if (lMatch) {
        currentSource = { label: cleanScalar(lMatch[1]), url: '', startLine: lineNo, endLine: lineNo };
        sourceItems.push(currentSource);
      } else if (uMatch && currentSource) {
        currentSource.url = cleanScalar(uMatch[1]);
        currentSource.endLine = lineNo;
      }
    }
  }

  return {
    faqItems,
    sourceItems,
    testNotes: testNotesLines.map((x) => x.text).join('\n').trim(),
    testNotesStartLine: testNotesLines.length ? testNotesLines[0].line : null,
    testNotesEndLine: testNotesLines.length ? testNotesLines[testNotesLines.length - 1].line : null,
  };
}

function cleanHeadingText(raw) {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}

function parseArticleMarkdown(articleMeta) {
  const absPath = path.join(ROOT_DIR, articleMeta.sourceFile);
  if (!fs.existsSync(absPath)) {
    throw new Error(`找不到文章原始檔：${articleMeta.sourceFile}`);
  }

  const raw = fs.readFileSync(absPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const totalLines = lines.length;
  const totalChars = raw.length;

  // 定位 frontmatter 行範圍（1-based）
  let fmStartLine = null;
  let fmEndLine = null;
  if (lines[0] && lines[0].trim() === '---') {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '---') {
        fmStartLine = 1;
        fmEndLine = i + 1;
        break;
      }
    }
  }

  const fmLines = fmStartLine && fmEndLine ? lines.slice(1, fmEndLine - 1) : [];
  const fmExtras = extractFrontmatterSearchExtras(fmLines);
  const bodyStartLine = fmEndLine ? fmEndLine + 1 : 1;

  // 掃描正文 H2 / H3（略過 fenced code block）
  const headings = [];
  let inFence = false;
  let fenceChar = null;
  let fenceLen = 0;

  for (let i = bodyStartLine - 1; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen) {
        inFence = false;
        fenceChar = null;
        fenceLen = 0;
      }
      continue;
    }
    if (inFence) continue;

    const hMatch = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (hMatch) {
      const cleanedHeading = cleanHeadingText(hMatch[2]);
      if (!cleanedHeading) continue;
      headings.push({
        index: headings.length + 1,
        level: hMatch[1].length,
        rawHeading: hMatch[2].trim(),
        heading: cleanedHeading,
        startLine: i + 1,
        endLine: totalLines, // 稍後計算（H2 含子 H3，H3 至下一個 H2/H3）
        ownEndLine: totalLines, // 不重疊葉節點結束行（供搜尋片段精準定位）
      });
    }
  }

  // 計算每個標題的 endLine 與 ownEndLine
  for (let i = 0; i < headings.length; i++) {
    const cur = headings[i];
    // ownEndLine：下一個任意 H2/H3 的前一行
    if (i + 1 < headings.length) {
      cur.ownEndLine = headings[i + 1].startLine - 1;
    } else {
      cur.ownEndLine = totalLines;
    }

    // endLine：若為 H2，包含其所有子 H3，直到下一個 H2（或 EOF）；若為 H3，直到下一個 H2 或 H3（或 EOF）
    let end = totalLines;
    for (let j = i + 1; j < headings.length; j++) {
      if (headings[j].level <= cur.level) {
        end = headings[j].startLine - 1;
        break;
      }
    }
    // 去除尾端純空白行（保留有效內容行號）
    while (end > cur.startLine && lines[end - 1].trim() === '') {
      end--;
    }
    cur.endLine = end;

    let ownEnd = cur.ownEndLine;
    while (ownEnd > cur.startLine && lines[ownEnd - 1].trim() === '') {
      ownEnd--;
    }
    cur.ownEndLine = ownEnd;

    const sectionText = lines.slice(cur.startLine - 1, cur.endLine).join('\n');
    cur.charCount = sectionText.length;
    cur.lineCount = cur.endLine - cur.startLine + 1;
  }

  // 建立不重疊的葉段落（含導言）供全文搜尋精準歸屬段落與行號
  const leafSections = [];
  const firstHeadingLine = headings.length ? headings[0].startLine : totalLines + 1;
  if (firstHeadingLine > bodyStartLine) {
    let introStart = bodyStartLine;
    while (introStart < firstHeadingLine && lines[introStart - 1].trim() === '') introStart++;
    let introEnd = firstHeadingLine - 1;
    while (introEnd >= introStart && lines[introEnd - 1].trim() === '') introEnd--;
    if (introStart <= introEnd) {
      const introLines = lines.slice(introStart - 1, introEnd);
      leafSections.push({
        id: 'intro',
        level: 0,
        heading: '（正文開頭／導言）',
        startLine: introStart,
        endLine: introEnd,
        text: introLines.join('\n'),
        lines: introLines,
      });
    }
  }

  for (const h of headings) {
    const secLines = lines.slice(h.startLine - 1, h.ownEndLine);
    leafSections.push({
      id: `section-${h.index}`,
      index: h.index,
      level: h.level,
      heading: `${'#'.repeat(h.level)} ${h.heading}`,
      plainHeading: h.heading,
      startLine: h.startLine,
      endLine: h.ownEndLine,
      fullEndLine: h.endLine,
      text: secLines.join('\n'),
      lines: secLines,
    });
  }

  return {
    meta: articleMeta,
    raw,
    lines,
    totalLines,
    totalChars,
    fmStartLine,
    fmEndLine,
    bodyStartLine,
    fmExtras,
    headings,
    leafSections,
  };
}

// ---------------------------------------------------------------------------
// 3. 繁體中文＋英文輕量分詞與全文 BM25 檢索
// ---------------------------------------------------------------------------

function normalizeForSearch(text) {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase();
}

const CJK_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/;
const CJK_RUN_RE = /[\u3400-\u9fff\uf900-\ufaff]+/g;
const ASCII_TOKEN_RE = /[a-z0-9][a-z0-9.+#_-]*/g;

function isAllStopChars(word) {
  return word.length >= 2 && [...word].every((ch) => ZH_STOPWORDS.has(ch));
}

/**
 * 將文字切為檢索詞元（node 內建 Intl.Segmenter + CJK 2-gram + ASCII 詞元）
 * 不做過度同義詞擴張；僅保留對檢索有辨識度的詞元。
 */
function tokenize(text, { isQuery = false } = {}) {
  const norm = normalizeForSearch(text);
  const tokens = [];

  // 1. ASCII / 數字詞元（如 threads, seo, ga4, gsc, mvp, 35, ai, google）
  for (const m of norm.matchAll(ASCII_TOKEN_RE)) {
    const tok = m[0].replace(/^[._-]+|[._-]+$/g, '');
    if (!tok) continue;
    if (tok.length === 1 && !/^\d$/.test(tok)) continue;
    if (EN_STOPWORDS.has(tok)) continue;
    tokens.push(tok);
  }

  // 2. CJK 詞元（Intl.Segmenter）
  const wordTokens = [];
  if (zhSegmenter) {
    for (const seg of zhSegmenter.segment(norm)) {
      if (!seg.isWordLike) continue;
      const w = seg.segment.trim();
      if (!w || !CJK_CHAR_RE.test(w)) continue;
      if (ZH_STOPWORDS.has(w) || isAllStopChars(w)) continue;
      if (w.length >= 2) {
        wordTokens.push(w);
      }
    }
  }
  for (const w of wordTokens) {
    tokens.push(w);
  }

  // 3. CJK 2-gram（彌補 Intl.Segmenter 將「變現」「限流」「自媒體」「懲罰」拆成單字的情況）
  for (const m of norm.matchAll(CJK_RUN_RE)) {
    const run = m[0];
    if (run.length < 2) continue;
    for (let i = 0; i < run.length - 1; i++) {
      const bg = run.slice(i, i + 2);
      if (ZH_STOPWORDS.has(bg) || isAllStopChars(bg)) continue;
      tokens.push(bg);
    }
  }

  // 若查詢全部都是極短詞且上述都沒產出，退回保留單字（避免空查詢）
  if (isQuery && tokens.length === 0) {
    for (const m of norm.matchAll(CJK_RUN_RE)) {
      for (const ch of m[0]) {
        if (!ZH_STOPWORDS.has(ch)) tokens.push(ch);
      }
    }
  }

  return tokens;
}

/**
 * 查詢端提取不重複的檢索詞元：
 *   - 保留英數詞元與 Intl.Segmenter 多字詞
 *   - 僅針對「被拆成單字的非停用字」與鄰近字組合 2-gram（如 變+現→變現、限+流→限流、懲+罰→懲罰、自+媒體→自媒），
 *     以及 3 字以上詞內部 2-gram（如 演算法→演算/算法），避免跨詞邊界產生無意義假詞（如 公司+機密→司機）。
 */
function extractQueryTerms(query) {
  const norm = normalizeForSearch(query);
  const termMap = new Map(); // term -> { weight, kind }

  // 1. ASCII / 數字詞元
  for (const m of norm.matchAll(ASCII_TOKEN_RE)) {
    const tok = m[0].replace(/^[._-]+|[._-]+$/g, '');
    if (!tok || (tok.length === 1 && !/^\d$/.test(tok)) || EN_STOPWORDS.has(tok)) continue;
    if (/^\d$/.test(tok)) continue;
    termMap.set(tok, { weight: 1.35, kind: 'ascii' });
  }

  // 2. 以 Intl.Segmenter 取得詞段序列，精準產生詞元與必要 2-gram
  if (zhSegmenter) {
    const segs = [...zhSegmenter.segment(norm)].filter((s) => s.isWordLike);
    for (let i = 0; i < segs.length; i++) {
      const w = segs[i].segment.trim();
      if (!w || !CJK_CHAR_RE.test(w)) continue;
      if (ZH_STOPWORDS.has(w) || isAllStopChars(w)) continue;

      if (w.length >= 2) {
        termMap.set(w, { weight: w.length >= 3 ? 1.35 : 1.2, kind: 'word' });
        // 3 字以上詞拆內部 2-gram（例如 演算法 → 演算、算法）
        if (w.length >= 3) {
          for (let k = 0; k < w.length - 1; k++) {
            const bg = w.slice(k, k + 2);
            if (!ZH_STOPWORDS.has(bg) && !termMap.has(bg)) {
              termMap.set(bg, { weight: 0.8, kind: 'bigram' });
            }
          }
        }
      } else {
        // 單一中文字：檢查是否緊鄰下一個中文字詞（中間無空白／標點），組出被拆散的雙字詞（如 變+現、限+流、懲+罰、自+媒體）
        const curEnd = segs[i].index + segs[i].segment.length;
        const next = segs[i + 1];
        if (next && next.index === curEnd && CJK_CHAR_RE.test(next.segment)) {
          const nextFirst = next.segment[0];
          const bg = w + nextFirst;
          if (!ZH_STOPWORDS.has(bg) && !(ZH_STOPWORDS.has(w) && ZH_STOPWORDS.has(nextFirst))) {
            if (!termMap.has(bg)) {
              termMap.set(bg, { weight: 1.05, kind: 'bigram' });
            }
          }
        }
        // 也檢查前一個單字（若前一個為停用字但可與本字組成有效雙字詞，如 不+離職 → 不離）
        const prev = segs[i - 1];
        if (prev && prev.index + prev.segment.length === segs[i].index && CJK_CHAR_RE.test(prev.segment)) {
          const prevLast = prev.segment[prev.segment.length - 1];
          const bg = prevLast + w;
          if (
            prev.segment.length === 1 &&
            !ZH_STOPWORDS.has(bg) &&
            !(ZH_STOPWORDS.has(prevLast) && ZH_STOPWORDS.has(w)) &&
            !termMap.has(bg)
          ) {
            termMap.set(bg, { weight: 0.9, kind: 'bigram' });
          }
        }
      }
    }
  } else {
    // 無 Intl.Segmenter 環境備援：連續中文 2-gram
    for (const m of norm.matchAll(CJK_RUN_RE)) {
      const run = m[0];
      for (let i = 0; i < run.length - 1; i++) {
        const bg = run.slice(i, i + 2);
        if (!ZH_STOPWORDS.has(bg) && !termMap.has(bg)) {
          termMap.set(bg, { weight: 0.9, kind: 'bigram' });
        }
      }
    }
  }

  // 退回保底
  if (termMap.size === 0) {
    for (const tok of tokenize(query, { isQuery: true })) {
      if (!termMap.has(tok)) termMap.set(tok, { weight: 1.0, kind: 'fallback' });
    }
  }

  return [...termMap.entries()].map(([term, info]) => ({ term, ...info }));
}

function countTermFreqs(tokens) {
  const tf = new Map();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }
  return tf;
}

function bm25TermScore(tf, docLen, avgDocLen, idf, k1 = 1.2, b = 0.75) {
  if (!tf || !docLen) return 0;
  const denom = tf + k1 * (1 - b + b * (docLen / (avgDocLen || 1)));
  return idf * ((tf * (k1 + 1)) / denom);
}

function findBestSnippetInLines(lines, startLine, queryTerms, idfMap) {
  let bestIdx = 0;
  let bestScore = -1;
  let bestMatched = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const normLine = normalizeForSearch(line);
    let score = 0;
    const matched = [];
    for (const qt of queryTerms) {
      if (normLine.includes(qt.term)) {
        score += qt.weight * (idfMap.get(qt.term) || 0.5);
        matched.push(qt.term);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
      bestMatched = matched;
    }
  }

  // 取最佳命中行及其上下各 1 行非空脈絡（不超過 3 行，保留原始行號）
  const from = Math.max(0, bestIdx - 1);
  const to = Math.min(lines.length - 1, bestIdx + 1);
  const snippetLines = [];
  for (let i = from; i <= to; i++) {
    const text = lines[i];
    if (i !== bestIdx && !text.trim()) continue;
    snippetLines.push({ line: startLine + i, text });
  }

  return {
    bestLine: startLine + bestIdx,
    snippetLines,
    matchedTerms: bestMatched,
    score: bestScore,
  };
}

function countSubstringOccurrences(normText, needle) {
  if (!normText || !needle) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = normText.indexOf(needle, pos)) !== -1) {
    count++;
    pos += needle.length;
  }
  return count;
}

const SEARCH_RESULT_NOTE =
  '搜尋結果僅為候選文章，不代表文章已完整回答問題；請使用 read 或 section 閱讀完整原文。';

function runSearch(kb, query, options = {}) {
  const { limit = DEFAULT_SEARCH_LIMIT, category = null, pillar = null } = options;
  const queryTerms = extractQueryTerms(query);
  const singleCharTerms = queryTerms.filter((qt) => qt.term.length === 1);

  // 載入所有文章原始 Markdown 並建立各欄位詞頻；若個別索引文章磁碟缺檔，略過並記錄，避免整支崩潰
  const docs = [];
  const skippedMissingFiles = [];
  let expectedArticleCount = 0;

  for (const meta of kb.indexData.articles) {
    if (category && meta.category !== category && meta.categorySlug !== category) continue;
    if (pillar && meta.pillar !== pillar) continue;
    expectedArticleCount++;

    const absPath = path.join(ROOT_DIR, meta.sourceFile);
    if (!fs.existsSync(absPath)) {
      skippedMissingFiles.push({ slug: meta.slug, sourceFile: meta.sourceFile });
      continue;
    }

    const parsed = parseArticleMarkdown(meta);
    const titleRaw = meta.title || '';
    const descTagsRaw = [meta.description || '', ...(meta.tags || [])].join(' ');
    const headingsRaw = parsed.headings.map((h) => h.heading).join(' ');
    const faqText = parsed.fmExtras.faqItems.map((f) => `${f.q} ${f.a}`).join('\n');
    const sourcesText = parsed.fmExtras.sourceItems.map((s) => `${s.label} ${s.url}`).join('\n');
    const extrasRaw = [faqText, sourcesText, parsed.fmExtras.testNotes || ''].join('\n');
    const bodyRaw = parsed.lines.slice(parsed.bodyStartLine - 1).join('\n');

    const titleTokens = tokenize(titleRaw);
    const descTagsTokens = tokenize(descTagsRaw);
    const headingsTokens = tokenize(headingsRaw);
    const extrasTokens = tokenize(extrasRaw);
    const bodyTokens = tokenize(bodyRaw);

    const fields = {
      title: { tf: countTermFreqs(titleTokens), len: titleTokens.length },
      descTags: { tf: countTermFreqs(descTagsTokens), len: descTagsTokens.length },
      headings: { tf: countTermFreqs(headingsTokens), len: headingsTokens.length },
      extras: { tf: countTermFreqs(extrasTokens), len: extrasTokens.length },
      body: { tf: countTermFreqs(bodyTokens), len: bodyTokens.length },
    };

    const allDocTerms = new Set([
      ...titleTokens,
      ...descTagsTokens,
      ...headingsTokens,
      ...extrasTokens,
      ...bodyTokens,
    ]);

    // M1：單一中文字查詢（fallback）直接對各欄位原文計次，不膨脹一般多字查詢的詞表
    if (singleCharTerms.length > 0) {
      const normFields = {
        title: normalizeForSearch(titleRaw),
        descTags: normalizeForSearch(descTagsRaw),
        headings: normalizeForSearch(headingsRaw),
        extras: normalizeForSearch(extrasRaw),
        body: normalizeForSearch(bodyRaw),
      };
      for (const qt of singleCharTerms) {
        for (const [fname, normStr] of Object.entries(normFields)) {
          const cnt = countSubstringOccurrences(normStr, qt.term);
          if (cnt > 0) {
            fields[fname].tf.set(qt.term, cnt);
            if (fields[fname].len === 0) fields[fname].len = normStr.length;
            allDocTerms.add(qt.term);
          }
        }
      }
    }

    docs.push({ meta, parsed, fields, allDocTerms });
  }

  const N = docs.length;
  const incompleteData = skippedMissingFiles.length > 0 || !kb.syncStatus.inSync;
  const searchCoverage = {
    expectedArticleCount,
    searchedArticleCount: N,
    skippedArticleCount: skippedMissingFiles.length,
    skippedMissingFiles,
    unindexedOnDiskCount: kb.syncStatus.unindexedOnDisk.length,
    unindexedOnDisk: kb.syncStatus.unindexedOnDisk,
    incompleteData,
  };

  if (N === 0 || queryTerms.length === 0) {
    return {
      ok: true,
      query,
      queryTerms: queryTerms.map((q) => q.term),
      activeQueryTerms: [],
      unmatchedQueryTerms: queryTerms.map((q) => q.term),
      corpusTermHitRatio: 0,
      lowConfidence: true,
      totalMatched: 0,
      limit,
      searchCoverage,
      note: SEARCH_RESULT_NOTE,
      results: [],
    };
  }

  // 計算各欄位平均長度與全語料 DF / IDF
  const avgLen = { title: 0, descTags: 0, headings: 0, extras: 0, body: 0 };
  for (const d of docs) {
    for (const f of Object.keys(avgLen)) avgLen[f] += d.fields[f].len;
  }
  for (const f of Object.keys(avgLen)) avgLen[f] = avgLen[f] / N || 1;

  const dfMap = new Map();
  const idfMap = new Map();
  for (const qt of queryTerms) {
    let df = 0;
    for (const d of docs) {
      if (d.allDocTerms.has(qt.term)) df++;
    }
    dfMap.set(qt.term, df);
    const idf = df > 0 ? Math.log(1 + (N - df + 0.5) / (df + 0.5)) : 0;
    idfMap.set(qt.term, idf);
  }

  const FIELD_WEIGHTS = {
    title: 4.5,
    headings: 3.0,
    descTags: 2.5,
    extras: 2.2,
    body: 1.0,
  };

  const activeQueryTerms = queryTerms.filter((qt) => (dfMap.get(qt.term) || 0) > 0);
  const unmatchedQueryTerms = queryTerms
    .filter((qt) => (dfMap.get(qt.term) || 0) === 0)
    .map((qt) => qt.term);

  // 計算核心查詢詞（ascii / word）的全語料命中比例，用來辨識站外主題並避免假高覆蓋率
  const coreTerms = queryTerms.filter((qt) => qt.kind === 'ascii' || qt.kind === 'word');
  const coreHitCount = coreTerms.filter((qt) => (dfMap.get(qt.term) || 0) > 0).length;
  const corpusTermHitRatio =
    coreTerms.length > 0
      ? coreHitCount / coreTerms.length
      : activeQueryTerms.length / queryTerms.length;

  if (activeQueryTerms.length === 0) {
    return {
      ok: true,
      query,
      queryTerms: queryTerms.map((q) => q.term),
      activeQueryTerms: [],
      unmatchedQueryTerms,
      corpusTermHitRatio: 0,
      lowConfidence: true,
      totalMatched: 0,
      limit,
      searchCoverage,
      note: SEARCH_RESULT_NOTE,
      results: [],
    };
  }

  // 分母計入全部查詢詞（未出現於語料的詞以固定高權重 IDF 估計），避免站外查詢僅中 1 個泛詞就顯示 100% 覆蓋率
  const maxIdf = Math.log(1 + (N + 0.5) / 0.5);
  const totalQueryWeight = queryTerms.reduce(
    (s, qt) => s + qt.weight * ((idfMap.get(qt.term) || 0) > 0 ? idfMap.get(qt.term) : maxIdf),
    0
  );

  // 工具：對任意區塊文字計分（同時支援一般詞元與單一中文字 fallback）
  const scoreBlockText = (rawText) => {
    const blockTf = countTermFreqs(tokenize(rawText));
    const normBlock = singleCharTerms.length > 0 ? normalizeForSearch(rawText) : '';
    let score = 0;
    const matched = [];
    for (const qt of activeQueryTerms) {
      const tf =
        qt.term.length === 1
          ? countSubstringOccurrences(normBlock, qt.term)
          : blockTf.get(qt.term) || 0;
      if (tf > 0) {
        score += qt.weight * (idfMap.get(qt.term) || 0) * (1 + Math.log(1 + tf));
        matched.push(qt.term);
      }
    }
    return { score, matched };
  };

  const scored = [];
  for (const d of docs) {
    let rawScore = 0;
    let matchedWeightSum = 0;
    const matchedTerms = [];
    const matchedFields = new Set();

    for (const qt of activeQueryTerms) {
      const idf = idfMap.get(qt.term) || 0;
      if (idf <= 0) continue;

      let termScore = 0;
      for (const [fieldName, weight] of Object.entries(FIELD_WEIGHTS)) {
        const tf = d.fields[fieldName].tf.get(qt.term) || 0;
        if (tf > 0) {
          termScore +=
            weight * bm25TermScore(tf, d.fields[fieldName].len, avgLen[fieldName], idf);
          matchedFields.add(fieldName);
        }
      }

      if (termScore > 0) {
        rawScore += termScore * qt.weight;
        matchedWeightSum += qt.weight * idf;
        matchedTerms.push(qt.term);
      }
    }

    if (matchedTerms.length === 0) continue;

    const coverageRatio = totalQueryWeight > 0 ? matchedWeightSum / totalQueryWeight : 0;
    const finalScore = rawScore * (0.45 + 0.55 * coverageRatio);

    if (activeQueryTerms.length >= 4 && coverageRatio < 0.06 && matchedTerms.length <= 1) {
      continue;
    }

    // 找出文章內最相關的 1–2 個段落（壓低「延伸閱讀」「參考資料」清單權重，優先呈現正文段落）
    const candidateSections = [];

    for (const sec of d.parsed.leafSections) {
      const { score: secScore, matched: secMatched } = scoreBlockText(sec.text);
      if (secScore > 0) {
        const isFooterLinkSection = /延伸閱讀|參考資料|相關文章/.test(sec.heading);
        const adjustedSecScore = isFooterLinkSection ? secScore * 0.25 : secScore;
        const snippet = findBestSnippetInLines(sec.lines, sec.startLine, activeQueryTerms, idfMap);
        candidateSections.push({
          heading: sec.heading,
          lineRange: `L${sec.startLine}-L${sec.endLine}`,
          startLine: sec.startLine,
          endLine: sec.endLine,
          bestLine: snippet.bestLine,
          score: adjustedSecScore,
          matchedTerms: secMatched,
          snippetLines: snippet.snippetLines,
        });
      }
    }

    // 檢查 frontmatter FAQ、sources（W2）與 testNotes 是否為最佳命中處
    for (const faq of d.parsed.fmExtras.faqItems) {
      const { score: fScore, matched: fMatched } = scoreBlockText(`${faq.q} ${faq.a}`);
      if (fScore > 0) {
        const faqRawLines = d.parsed.lines.slice(faq.startLine - 1, faq.endLine);
        candidateSections.push({
          heading: `Frontmatter FAQ：${faq.q}`,
          lineRange: `L${faq.startLine}-L${faq.endLine}`,
          startLine: faq.startLine,
          endLine: faq.endLine,
          bestLine: faq.startLine,
          score: fScore * 0.95,
          matchedTerms: fMatched,
          snippetLines: faqRawLines.map((text, idx) => ({ line: faq.startLine + idx, text })),
        });
      }
    }

    for (const src of d.parsed.fmExtras.sourceItems) {
      const { score: sScore, matched: sMatched } = scoreBlockText(`${src.label} ${src.url}`);
      if (sScore > 0) {
        const srcRawLines = d.parsed.lines.slice(src.startLine - 1, src.endLine);
        candidateSections.push({
          heading: `Frontmatter sources：${src.label || src.url}`,
          lineRange: `L${src.startLine}-L${src.endLine}`,
          startLine: src.startLine,
          endLine: src.endLine,
          bestLine: src.startLine,
          score: sScore * 0.9,
          matchedTerms: sMatched,
          snippetLines: srcRawLines.map((text, idx) => ({ line: src.startLine + idx, text })),
        });
      }
    }

    if (d.parsed.fmExtras.testNotes) {
      const { score: tnScore, matched: tnMatched } = scoreBlockText(d.parsed.fmExtras.testNotes);
      if (tnScore > 0 && d.parsed.fmExtras.testNotesStartLine) {
        const sLine = d.parsed.fmExtras.testNotesStartLine;
        const eLine = d.parsed.fmExtras.testNotesEndLine;
        candidateSections.push({
          heading: 'Frontmatter testNotes',
          lineRange: `L${sLine}-L${eLine}`,
          startLine: sLine,
          endLine: eLine,
          bestLine: sLine,
          score: tnScore * 0.85,
          matchedTerms: tnMatched,
          snippetLines: d.parsed.lines
            .slice(sLine - 1, eLine)
            .map((text, idx) => ({ line: sLine + idx, text })),
        });
      }
    }

    candidateSections.sort((a, b) => b.score - a.score || a.startLine - b.startLine);
    const topSections = candidateSections.slice(0, 2);
    const primarySection = topSections[0] || {
      heading: '（Frontmatter／標題）',
      lineRange: `L1-L${d.parsed.fmEndLine || 1}`,
      startLine: 1,
      endLine: d.parsed.fmEndLine || 1,
      bestLine: 2,
      snippetLines: [{ line: 2, text: d.parsed.lines[1] || '' }],
    };

    scored.push({
      slug: d.meta.slug,
      title: d.meta.title,
      url: d.meta.url,
      sourceFile: d.meta.sourceFile,
      category: d.meta.category,
      subtopic: d.meta.subtopic?.name || null,
      pillar: d.meta.pillar,
      publishedDate: d.meta.publishedDate,
      updatedDate: d.meta.updatedDate,
      score: Number(finalScore.toFixed(2)),
      coverageRatio: Number(coverageRatio.toFixed(3)),
      matchedFields: [...matchedFields],
      matchedTerms,
      heading: primarySection.heading,
      lineRange: primarySection.lineRange,
      topSections: topSections.map((s) => ({
        heading: s.heading,
        lineRange: s.lineRange,
        bestLine: s.bestLine,
        matchedTerms: s.matchedTerms,
        snippet: s.snippetLines,
      })),
    });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.coverageRatio - a.coverageRatio ||
      (b.publishedDate || '').localeCompare(a.publishedDate || '') ||
      a.slug.localeCompare(b.slug)
  );

  // W1：依 T1–T10 實證分布校準的雙重低信心度判斷：
  //   - 核心詞語料命中率 < 0.4（如 T9 僅 22%）
  //   - 或核心詞語料命中率 < 0.7 且前 5 筆最高覆蓋率 < 0.25（如 T10 命中率 56%、最高覆蓋 15%；T1–T8 命中率皆 >= 89% 且最高覆蓋皆 >= 41%）
  const topSlice = scored.slice(0, Math.min(5, scored.length));
  const maxTopCoverageRatio = topSlice.reduce((mx, r) => Math.max(mx, r.coverageRatio), 0);
  const lowConfidence =
    scored.length === 0 ||
    corpusTermHitRatio < 0.4 ||
    (corpusTermHitRatio < 0.7 && maxTopCoverageRatio < 0.25);

  return {
    ok: true,
    query,
    queryTerms: queryTerms.map((q) => q.term),
    activeQueryTerms: activeQueryTerms.map((q) => q.term),
    unmatchedQueryTerms,
    corpusTermHitRatio: Number(corpusTermHitRatio.toFixed(3)),
    lowConfidence,
    totalMatched: scored.length,
    limit,
    searchCoverage,
    note: SEARCH_RESULT_NOTE,
    results: scored.slice(0, limit),
  };
}

// ---------------------------------------------------------------------------
// 4. 各子指令實作
// ---------------------------------------------------------------------------

function formatLineNumbered(lines, startLine = 1) {
  const maxLineNo = startLine + lines.length - 1;
  const width = Math.max(3, String(maxLineNo).length);
  return lines
    .map((text, idx) => `${String(startLine + idx).padStart(width, ' ')} | ${text}`)
    .join('\n');
}

function suggestCloseSlugs(articleMap, inputSlug) {
  const target = inputSlug.toLowerCase();
  const slugs = [...articleMap.keys()];
  const partial = slugs.filter((s) => s.includes(target) || target.includes(s));
  if (partial.length) return partial.slice(0, 5);
  const parts = target.split(/[-_]/).filter((p) => p.length >= 2);
  if (!parts.length) return [];
  return slugs
    .map((s) => ({ s, hits: parts.filter((p) => s.includes(p)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 5)
    .map((x) => x.s);
}

function resolveArticleOrFail(kb, slug) {
  const meta = kb.articleMap.get(slug);
  if (!meta) {
    const suggestions = suggestCloseSlugs(kb.articleMap, slug);
    const hint = suggestions.length ? `\n相近的 slug：${suggestions.join(', ')}` : '';
    throw new Error(`找不到文章 slug：「${slug}」${hint}`);
  }
  return parseArticleMarkdown(meta);
}

function matchHeadings(headings, query) {
  const qNorm = normalizeForSearch(query).trim();
  if (!qNorm) return [];

  // 1. 支援明確段落編號（例如 "#3" 或純數字 "3"）
  const idxMatch = qNorm.match(/^#?(\d+)$/);
  if (idxMatch) {
    const num = Number(idxMatch[1]);
    const exactByIdx = headings.find((h) => h.index === num);
    if (exactByIdx) return [exactByIdx];
  }

  // 2. 完全相符（不分大小寫）
  const exact = headings.filter(
    (h) => normalizeForSearch(h.heading) === qNorm || normalizeForSearch(h.rawHeading) === qNorm
  );
  if (exact.length === 1) return exact;

  // 3. 子字串部分匹配
  const substr = headings.filter(
    (h) =>
      normalizeForSearch(h.heading).includes(qNorm) ||
      normalizeForSearch(h.rawHeading).includes(qNorm)
  );
  if (substr.length > 0) return substr;

  // 4. 查詢詞元全命中備援（處理例如「推薦排序」比對「推薦演算法…排序訊號」或「排序看哪些訊號」）
  const qTerms = extractQueryTerms(query).filter((t) => t.kind !== 'bigram' || t.weight >= 0.8);
  if (qTerms.length >= 2) {
    const tokenHits = headings
      .map((h) => {
        const hNorm = normalizeForSearch(h.heading);
        const hits = qTerms.filter((t) => hNorm.includes(t.term)).length;
        return { h, hits, ratio: hits / qTerms.length };
      })
      .filter((x) => x.hits >= 2 || x.ratio >= 0.5)
      .sort((a, b) => b.ratio - a.ratio || b.hits - a.hits || a.h.index - b.h.index);

    if (tokenHits.length > 0) {
      const topRatio = tokenHits[0].ratio;
      return tokenHits.filter((x) => x.ratio === topRatio).map((x) => x.h);
    }
  }

  return [];
}

function cmdSearch(kb, args, flags) {
  const query = args.join(' ').trim();
  if (!query) {
    throw new Error('請提供搜尋查詢詞，例如：node tools/query-knowledge.mjs search "Threads 沒流量"');
  }

  let limit = DEFAULT_SEARCH_LIMIT;
  if (flags.limit !== undefined) {
    const rawLimit = String(flags.limit).trim();
    if (!/^\d+$/.test(rawLimit) || Number(rawLimit) < 1) {
      throw new Error(`參數 --limit 必須為大於 0 的正整數，目前收到：「${flags.limit}」`);
    }
    limit = Number(rawLimit);
  }

  const output = runSearch(kb, query, {
    limit,
    category: flags.category || null,
    pillar: flags.pillar || null,
  });

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, syncStatus: kb.syncStatus, ...output }, null, 2));
    return;
  }

  const cov = output.searchCoverage;
  console.log(`🔍 全文搜尋：「${output.query}」`);
  console.log(`   查詢詞元：${output.queryTerms.join(' / ')}`);
  console.log(
    `   搜尋範圍：實際搜尋 ${cov.searchedArticleCount} / 預期 ${cov.expectedArticleCount} 篇${cov.skippedArticleCount > 0 ? `（略過缺檔 ${cov.skippedArticleCount} 篇）` : ''}`
  );
  if (cov.incompleteData) {
    const reasons = [];
    if (cov.skippedArticleCount > 0) {
      reasons.push(
        `略過磁碟缺檔 ${cov.skippedArticleCount} 篇（${cov.skippedMissingFiles.map((f) => f.slug).join(', ')}）`
      );
    }
    if (cov.unindexedOnDiskCount > 0) {
      reasons.push(
        `磁碟尚有 ${cov.unindexedOnDiskCount} 篇未建索引（${cov.unindexedOnDisk.join(', ')}）`
      );
    }
    console.log(`   ⚠️  [資料不完整警告] 本次非完整全站搜尋：${reasons.join('；')}。`);
  }
  console.log(`   命中文章：共 ${output.totalMatched} 篇（顯示前 ${output.results.length} 篇）`);
  if (output.lowConfidence) {
    console.log(
      `   ⚠️  [低信心度提示] 核心查詢詞僅 ${(output.corpusTermHitRatio * 100).toFixed(0)}% 出現在全站語料中（未出現詞：${output.unmatchedQueryTerms.slice(0, 10).join('、') || '無'}）；以下可能僅為局部泛詞匹配，網站未必涵蓋此主題。`
    );
  }
  console.log(`   ⚠️  ${output.note}\n`);

  if (output.results.length === 0) {
    console.log('（未找到符合的候選文章。請注意：搜尋未命中不等於網站確定沒有相關內容，可嘗試拆換詞彙或用 outline / stats 瀏覽分類。）');
    return;
  }

  output.results.forEach((r, idx) => {
    const dateStr = r.updatedDate && r.updatedDate !== r.publishedDate
      ? `${r.publishedDate}（更新 ${r.updatedDate}）`
      : r.publishedDate;
    console.log(`${idx + 1}. [${r.slug}] ${r.title}`);
    console.log(`   分類：${r.category}${r.subtopic ? ` / ${r.subtopic}` : ''} ｜ Pillar：${r.pillar} ｜ 日期：${dateStr}`);
    console.log(`   網址：${r.url} ｜ 相關分數：${r.score}（詞覆蓋 ${(r.coverageRatio * 100).toFixed(0)}%，命中欄位：${r.matchedFields.join(', ')}）`);
    for (const sec of r.topSections) {
      console.log(`   段落：${sec.heading}（${sec.lineRange}）`);
      for (const sl of sec.snippet) {
        const clipped = sl.text.length > 180 ? `${sl.text.slice(0, 180)}…` : sl.text;
        console.log(`     L${sl.line}: ${clipped}`);
      }
    }
    console.log('');
  });
}

function cmdRead(kb, args, flags) {
  const slug = args[0];
  if (!slug) {
    throw new Error('請提供文章 slug，例如：node tools/query-knowledge.mjs read threads-algorithm-guide');
  }
  const parsed = resolveArticleOrFail(kb, slug);
  const m = parsed.meta;

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          syncStatus: kb.syncStatus,
          metadata: {
            slug: m.slug,
            title: m.title,
            category: m.category,
            subtopic: m.subtopic,
            pillar: m.pillar,
            crossPillars: m.crossPillars,
            matrixRole: m.matrixRole,
            publishedDate: m.publishedDate,
            updatedDate: m.updatedDate,
            url: m.url,
            sourceFile: m.sourceFile,
          },
          totalLines: parsed.totalLines,
          totalChars: parsed.totalChars,
          rawMarkdown: parsed.raw,
          lines: parsed.lines.map((text, idx) => ({ line: idx + 1, text })),
        },
        null,
        2
      )
    );
    return;
  }

  console.log(`========================================================================`);
  console.log(`文章：${m.title}`);
  console.log(`Slug：${m.slug}`);
  console.log(`分類：${m.category}${m.subtopic ? ` / ${m.subtopic.name}` : ''} ｜ Pillar：${m.pillar}（${m.matrixRole}）`);
  console.log(`日期：發布 ${m.publishedDate}${m.updatedDate ? ` ｜ 更新 ${m.updatedDate}` : ''}`);
  console.log(`網址：${m.url}`);
  console.log(`來源：${m.sourceFile}（共 ${parsed.totalLines} 行，${parsed.totalChars} 字元，完整未截斷）`);
  console.log(`========================================================================\n`);
  console.log(formatLineNumbered(parsed.lines, 1));
}

function cmdSection(kb, args, flags) {
  const slug = args[0];
  const headingQuery = args.slice(1).join(' ').trim();
  if (!slug || !headingQuery) {
    throw new Error('請提供文章 slug 與標題關鍵字，例如：node tools/query-knowledge.mjs section seo-on-page "實務分工"');
  }

  const parsed = resolveArticleOrFail(kb, slug);
  const m = parsed.meta;
  const matches = matchHeadings(parsed.headings, headingQuery);

  if (matches.length === 0) {
    if (flags.json) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            found: false,
            ambiguous: false,
            slug: m.slug,
            query: headingQuery,
            availableHeadings: parsed.headings.map((h) => ({
              index: h.index,
              level: h.level,
              heading: h.heading,
              lineRange: `L${h.startLine}-L${h.endLine}`,
              charCount: h.charCount,
            })),
          },
          null,
          2
        )
      );
      process.exitCode = 1;
      return;
    }
    console.error(`❌ 在「${m.slug}」找不到符合「${headingQuery}」的 H2/H3 標題。\n`);
    console.error(`可用標題清單：`);
    for (const h of parsed.headings) {
      const indent = h.level === 3 ? '  ' : '';
      console.error(`  #${h.index} ${indent}${'#'.repeat(h.level)} ${h.heading}（L${h.startLine}-L${h.endLine}，${h.charCount} 字元）`);
    }
    process.exitCode = 1;
    return;
  }

  if (matches.length > 1) {
    if (flags.json) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            found: false,
            ambiguous: true,
            slug: m.slug,
            query: headingQuery,
            message: '有多個標題符合，請指定更精確的標題文字或段落編號（如 #3）。',
            matches: matches.map((h) => ({
              index: h.index,
              level: h.level,
              heading: h.heading,
              lineRange: `L${h.startLine}-L${h.endLine}`,
              charCount: h.charCount,
            })),
          },
          null,
          2
        )
      );
      process.exitCode = 2;
      return;
    }
    console.error(`⚠️  在「${m.slug}」找到 ${matches.length} 個符合「${headingQuery}」的標題，請指定更精確的標題或段落編號（如 #${matches[0].index}）：\n`);
    for (const h of matches) {
      const indent = h.level === 3 ? '  ' : '';
      console.error(`  #${h.index} ${indent}${'#'.repeat(h.level)} ${h.heading}（L${h.startLine}-L${h.endLine}，${h.charCount} 字元）`);
    }
    process.exitCode = 2;
    return;
  }

  const h = matches[0];
  const secLines = parsed.lines.slice(h.startLine - 1, h.endLine);

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          found: true,
          ambiguous: false,
          metadata: {
            slug: m.slug,
            title: m.title,
            category: m.category,
            pillar: m.pillar,
            publishedDate: m.publishedDate,
            updatedDate: m.updatedDate,
            url: m.url,
            sourceFile: m.sourceFile,
          },
          section: {
            index: h.index,
            level: h.level,
            heading: h.heading,
            startLine: h.startLine,
            endLine: h.endLine,
            lineRange: `L${h.startLine}-L${h.endLine}`,
            charCount: h.charCount,
            rawMarkdown: secLines.join('\n'),
            lines: secLines.map((text, idx) => ({ line: h.startLine + idx, text })),
          },
        },
        null,
        2
      )
    );
    return;
  }

  console.log(`========================================================================`);
  console.log(`文章：${m.title}（${m.slug}）`);
  console.log(`段落：#${h.index} ${'#'.repeat(h.level)} ${h.heading}`);
  console.log(`範圍：L${h.startLine}-L${h.endLine}（共 ${secLines.length} 行，${h.charCount} 字元，完整未截斷）`);
  console.log(`分類：${m.category} ｜ Pillar：${m.pillar} ｜ 日期：${m.publishedDate}${m.updatedDate ? `（更新 ${m.updatedDate}）` : ''}`);
  console.log(`網址：${m.url}`);
  console.log(`========================================================================\n`);
  console.log(formatLineNumbered(secLines, h.startLine));
}

function cmdBatchRead(kb, args, flags) {
  // 支援逗號分隔或空白分隔多個 slug
  const slugs = args
    .flatMap((a) => a.split(','))
    .map((s) => s.trim())
    .filter(Boolean);

  if (slugs.length === 0) {
    throw new Error('請提供至少一個 slug，例如：node tools/query-knowledge.mjs batch-read slug1,slug2');
  }

  // 先驗證全部 slug，避免半途失敗或靜默忽略
  const uniqueSlugs = [...new Set(slugs)];
  const missing = uniqueSlugs.filter((s) => !kb.articleMap.has(s));
  if (missing.length > 0) {
    const hints = missing
      .map((s) => {
        const sug = suggestCloseSlugs(kb.articleMap, s);
        return sug.length ? `${s}（相近：${sug.join(', ')}）` : s;
      })
      .join('；');
    throw new Error(`批次讀取中止，以下 slug 不存在：${hints}`);
  }

  const sectionQuery = flags.section ? String(flags.section).trim() : null;
  const items = [];
  let totalChars = 0;
  let totalLines = 0;

  for (const slug of uniqueSlugs) {
    const parsed = resolveArticleOrFail(kb, slug);
    if (!sectionQuery) {
      totalChars += parsed.totalChars;
      totalLines += parsed.totalLines;
      items.push({ mode: 'full', parsed });
    } else {
      const matches = matchHeadings(parsed.headings, sectionQuery);
      if (matches.length === 1) {
        const h = matches[0];
        const secLines = parsed.lines.slice(h.startLine - 1, h.endLine);
        totalChars += h.charCount;
        totalLines += secLines.length;
        items.push({ mode: 'section', parsed, heading: h, secLines });
      } else {
        items.push({ mode: 'section-unresolved', parsed, matches });
      }
    }
  }

  // 輸出過大保護：絕不靜默截斷，改為明確回報統計與分批建議（除非明確加上 --force）
  if (totalChars > BATCH_READ_SOFT_CHAR_LIMIT && !flags.force) {
    const suggestedBatchSize = Math.max(
      1,
      Math.floor(BATCH_READ_SOFT_CHAR_LIMIT / (totalChars / uniqueSlugs.length))
    );
    const suggestedBatches = [];
    for (let i = 0; i < uniqueSlugs.length; i += suggestedBatchSize) {
      suggestedBatches.push(uniqueSlugs.slice(i, i + suggestedBatchSize));
    }

    if (flags.json) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            truncated: false,
            requiresSplitOrForce: true,
            softCharLimit: BATCH_READ_SOFT_CHAR_LIMIT,
            articleCount: uniqueSlugs.length,
            totalLines,
            totalChars,
            articles: items.map((it) => ({
              slug: it.parsed.meta.slug,
              title: it.parsed.meta.title,
              chars: it.mode === 'section' ? it.heading.charCount : it.parsed.totalChars,
              lines: it.mode === 'section' ? it.secLines.length : it.parsed.totalLines,
            })),
            suggestedBatches,
            hint: '預估輸出超過單次建議上限，為避免靜默截斷未直接輸出全文。請依 suggestedBatches 分批讀取，或加上 --force 強制完整輸出。',
          },
          null,
          2
        )
      );
      process.exitCode = 2;
      return;
    }

    console.error(`⚠️  本次批次讀取預估輸出過大，已停止直接輸出（絕不靜默截斷）：`);
    console.error(`   文章數：${uniqueSlugs.length} 篇 ｜ 總行數：${totalLines} 行 ｜ 總字元數：${totalChars.toLocaleString()} 字元（單次建議上限 ${BATCH_READ_SOFT_CHAR_LIMIT.toLocaleString()} 字元）\n`);
    console.error(`各篇字元數：`);
    for (const it of items) {
      const c = it.mode === 'section' ? it.heading.charCount : it.parsed.totalChars;
      console.error(`  - ${it.parsed.meta.slug}：${c.toLocaleString()} 字元（${it.parsed.meta.title}）`);
    }
    console.error(`\n建議拆成 ${suggestedBatches.length} 批讀取：`);
    suggestedBatches.forEach((b, idx) => {
      console.error(`  第 ${idx + 1} 批：node tools/query-knowledge.mjs batch-read ${b.join(',')}${sectionQuery ? ` --section "${sectionQuery}"` : ''}`);
    });
    console.error(`\n若確定要一次完整輸出（不截斷），請加上 --force 參數。`);
    process.exitCode = 2;
    return;
  }

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          syncStatus: kb.syncStatus,
          articleCount: uniqueSlugs.length,
          sectionQuery,
          totalLines,
          totalChars,
          truncated: false,
          articles: items.map((it) => {
            const m = it.parsed.meta;
            const baseMeta = {
              slug: m.slug,
              title: m.title,
              category: m.category,
              pillar: m.pillar,
              publishedDate: m.publishedDate,
              updatedDate: m.updatedDate,
              url: m.url,
              sourceFile: m.sourceFile,
            };
            if (it.mode === 'full') {
              return {
                mode: 'full',
                metadata: baseMeta,
                totalLines: it.parsed.totalLines,
                totalChars: it.parsed.totalChars,
                rawMarkdown: it.parsed.raw,
                lines: it.parsed.lines.map((text, idx) => ({ line: idx + 1, text })),
              };
            }
            if (it.mode === 'section') {
              return {
                mode: 'section',
                metadata: baseMeta,
                section: {
                  index: it.heading.index,
                  level: it.heading.level,
                  heading: it.heading.heading,
                  lineRange: `L${it.heading.startLine}-L${it.heading.endLine}`,
                  charCount: it.heading.charCount,
                  rawMarkdown: it.secLines.join('\n'),
                  lines: it.secLines.map((text, idx) => ({ line: it.heading.startLine + idx, text })),
                },
              };
            }
            return {
              mode: 'section-unresolved',
              metadata: baseMeta,
              matchCount: it.matches.length,
              matches: it.matches.map((h) => ({
                index: h.index,
                heading: h.heading,
                lineRange: `L${h.startLine}-L${h.endLine}`,
              })),
            };
          }),
        },
        null,
        2
      )
    );
    return;
  }

  console.log(`📚 批次讀取：共 ${uniqueSlugs.length} 篇 ｜ 總計 ${totalLines} 行、${totalChars.toLocaleString()} 字元（完整未截斷）${sectionQuery ? ` ｜ 指定段落：「${sectionQuery}」` : ''}\n`);

  items.forEach((it, idx) => {
    const m = it.parsed.meta;
    console.log(`########################################################################`);
    console.log(`[${idx + 1}/${uniqueSlugs.length}] ${m.title}`);
    console.log(`Slug：${m.slug} ｜ 分類：${m.category} ｜ Pillar：${m.pillar}`);
    console.log(`日期：發布 ${m.publishedDate}${m.updatedDate ? ` ｜ 更新 ${m.updatedDate}` : ''} ｜ 網址：${m.url}`);
    console.log(`來源：${m.sourceFile}`);
    console.log(`########################################################################\n`);

    if (it.mode === 'full') {
      console.log(formatLineNumbered(it.parsed.lines, 1));
    } else if (it.mode === 'section') {
      console.log(`段落：#${it.heading.index} ${'#'.repeat(it.heading.level)} ${it.heading.heading}（L${it.heading.startLine}-L${it.heading.endLine}，${it.heading.charCount} 字元）\n`);
      console.log(formatLineNumbered(it.secLines, it.heading.startLine));
    } else if (it.matches.length === 0) {
      console.log(`（此篇無符合「${sectionQuery}」的 H2/H3 標題）`);
    } else {
      console.log(`（此篇有 ${it.matches.length} 個標題符合「${sectionQuery}」，為避免猜測未自動擇一：${it.matches.map((h) => `#${h.index} ${h.heading} [L${h.startLine}-L${h.endLine}]`).join('；')}）`);
    }
    console.log('\n');
  });
}

function cmdOutline(kb, args, flags) {
  const slug = args[0];
  if (!slug) {
    throw new Error('請提供文章 slug，例如：node tools/query-knowledge.mjs outline threads-algorithm-guide');
  }
  const parsed = resolveArticleOrFail(kb, slug);
  const m = parsed.meta;

  const introSec = parsed.leafSections.find((s) => s.id === 'intro');
  const outlineData = {
    metadata: {
      slug: m.slug,
      title: m.title,
      category: m.category,
      subtopic: m.subtopic,
      pillar: m.pillar,
      publishedDate: m.publishedDate,
      updatedDate: m.updatedDate,
      url: m.url,
      sourceFile: m.sourceFile,
    },
    totalLines: parsed.totalLines,
    totalChars: parsed.totalChars,
    frontmatter: parsed.fmStartLine
      ? {
          lineRange: `L${parsed.fmStartLine}-L${parsed.fmEndLine}`,
          faqCount: parsed.fmExtras.faqItems.length,
          sourcesCount: parsed.fmExtras.sourceItems.length,
          hasTestNotes: Boolean(parsed.fmExtras.testNotes),
        }
      : null,
    intro: introSec
      ? {
          lineRange: `L${introSec.startLine}-L${introSec.endLine}`,
          charCount: introSec.text.length,
        }
      : null,
    headings: parsed.headings.map((h) => ({
      index: h.index,
      level: h.level,
      heading: h.heading,
      startLine: h.startLine,
      endLine: h.endLine,
      lineRange: `L${h.startLine}-L${h.endLine}`,
      charCount: h.charCount,
      lineCount: h.lineCount,
    })),
  };

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, syncStatus: kb.syncStatus, ...outlineData }, null, 2));
    return;
  }

  console.log(`📑 文章目錄：${m.title}`);
  console.log(`   Slug：${m.slug} ｜ 分類：${m.category}${m.subtopic ? ` / ${m.subtopic.name}` : ''} ｜ Pillar：${m.pillar}`);
  console.log(`   日期：發布 ${m.publishedDate}${m.updatedDate ? ` ｜ 更新 ${m.updatedDate}` : ''} ｜ 網址：${m.url}`);
  console.log(`   來源：${m.sourceFile}（共 ${parsed.totalLines} 行，${parsed.totalChars.toLocaleString()} 字元）`);
  if (outlineData.frontmatter) {
    console.log(
      `   Frontmatter：${outlineData.frontmatter.lineRange}（FAQ ${outlineData.frontmatter.faqCount} 題、來源 ${outlineData.frontmatter.sourcesCount} 筆、testNotes：${outlineData.frontmatter.hasTestNotes ? '有' : '無'}）`
    );
  }
  if (outlineData.intro) {
    console.log(`   導言／開頭：${outlineData.intro.lineRange}（${outlineData.intro.charCount} 字元）`);
  }
  console.log('');

  for (const h of outlineData.headings) {
    const indent = h.level === 3 ? '    ' : '';
    const prefix = '#'.repeat(h.level);
    console.log(`  #${String(h.index).padStart(2, ' ')} ${indent}${prefix} ${h.heading}  [${h.lineRange} | ${h.charCount} 字元]`);
  }
}

function cmdNeighbors(kb, args, flags) {
  const slug = args[0];
  if (!slug) {
    throw new Error('請提供文章 slug，例如：node tools/query-knowledge.mjs neighbors threads-algorithm-guide');
  }
  const meta = kb.articleMap.get(slug);
  if (!meta) {
    const suggestions = suggestCloseSlugs(kb.articleMap, slug);
    const hint = suggestions.length ? `\n相近的 slug：${suggestions.join(', ')}` : '';
    throw new Error(`找不到文章 slug：「${slug}」${hint}`);
  }

  const graph = kb.graphData;
  const enrichSlug = (s) => {
    const a = kb.articleMap.get(s);
    return a
      ? { slug: a.slug, title: a.title, category: a.category, pillar: a.pillar, publishedDate: a.publishedDate, url: a.url }
      : { slug: s, title: null };
  };

  // A. 實際文章內鏈（explicitRelations：出站＋入站雙向）
  const outbound = graph.explicitRelations.articleLinks
    .filter((e) => e.from === slug)
    .map((e) => ({ ...enrichSlug(e.to), count: e.count, anchorTexts: e.anchorTexts }));

  const inbound = graph.explicitRelations.articleLinks
    .filter((e) => e.to === slug)
    .map((e) => ({ ...enrichSlug(e.from), count: e.count, anchorTexts: e.anchorTexts }));

  const topicLinks = graph.explicitRelations.topicLinks
    .filter((e) => e.from === slug)
    .map((e) => ({ topicSlug: e.topicSlug, path: e.path, count: e.count }));

  // B. 系統推導關聯（derivedRelations）
  const sameSeries =
    meta.series && graph.derivedRelations.bySeries[meta.series]
      ? graph.derivedRelations.bySeries[meta.series]
          .filter((x) => x.slug !== slug)
          .map((x) => ({ ...enrichSlug(x.slug), seriesOrder: x.seriesOrder }))
      : [];

  const learningPaths = graph.derivedRelations.byLearningPath
    .filter((lp) => lp.steps.includes(slug))
    .map((lp) => ({
      pathId: lp.pathId,
      title: lp.title,
      otherSteps: lp.steps.filter((s) => s !== slug).map(enrichSlug),
    }));

  const subtopicSlug = meta.subtopic?.slug || null;
  const sameSubtopic =
    meta.categorySlug &&
    subtopicSlug &&
    graph.derivedRelations.byCategory[meta.categorySlug]?.subtopics?.[subtopicSlug]
      ? graph.derivedRelations.byCategory[meta.categorySlug].subtopics[subtopicSlug].articles
          .filter((s) => s !== slug)
          .map(enrichSlug)
      : [];

  const samePillar =
    meta.pillar && graph.derivedRelations.byPillar[meta.pillar]
      ? graph.derivedRelations.byPillar[meta.pillar].primaryArticles
          .filter((s) => s !== slug)
          .map(enrichSlug)
      : [];

  const crossPillarLinks = (meta.crossPillars || []).map((cp) => ({
    pillar: cp,
    pillarName: graph.derivedRelations.byPillar[cp]?.name || cp,
    primaryArticleCount: graph.derivedRelations.byPillar[cp]?.primaryArticles?.length || 0,
  }));

  const sharedTags = graph.derivedRelations.sharedTags
    .filter((p) => p.a === slug || p.b === slug)
    .map((p) => ({
      ...enrichSlug(p.a === slug ? p.b : p.a),
      sharedTags: p.sharedTags,
      count: p.count,
    }));

  const payload = {
    article: enrichSlug(slug),
    note: 'explicitRelations 為文章內文實際存在的超連結；derivedRelations 為依分類、子主題、Pillar、系列、學習路線與共同標籤推導出的系統關聯，兩者不可混為一談。',
    explicitRelations: {
      outboundCount: outbound.length,
      inboundCount: inbound.length,
      outbound,
      inbound,
      topicLinks,
    },
    derivedRelations: {
      series: meta.series ? { name: meta.series, order: meta.seriesOrder, others: sameSeries } : null,
      learningPaths,
      sameSubtopic: {
        category: meta.category,
        subtopic: meta.subtopic?.name || null,
        articles: sameSubtopic,
      },
      samePillar: {
        pillar: meta.pillar,
        pillarName: graph.derivedRelations.byPillar[meta.pillar]?.name || meta.pillar,
        articles: samePillar,
      },
      crossPillars: crossPillarLinks,
      sharedTags,
    },
  };

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, syncStatus: kb.syncStatus, ...payload }, null, 2));
    return;
  }

  console.log(`🔗 文章關聯查詢：${meta.title}（${meta.slug}）`);
  console.log(`   分類：${meta.category}${meta.subtopic ? ` / ${meta.subtopic.name}` : ''} ｜ Pillar：${meta.pillar}`);
  console.log(`   ⚠️  以下明確區分「實際文章內鏈」與「系統推導關聯」。\n`);

  console.log(`── [A] 實際文章內鏈（explicitRelations，作者實際建立的超連結） ──`);
  console.log(`  出站連結（本文 → 他文，共 ${outbound.length} 篇）：`);
  if (outbound.length === 0) console.log('    （無）');
  for (const e of outbound) {
    console.log(`    → [${e.slug}] ${e.title}（${e.category}，出現 ${e.count} 次）`);
  }

  console.log(`  入站連結（他文 → 本文，共 ${inbound.length} 篇）：`);
  if (inbound.length === 0) {
    console.log('    （目前 0 篇站內文章連入本文；仍可透過下方系統推導關聯找到相關文章）');
  }
  for (const e of inbound) {
    console.log(`    ← [${e.slug}] ${e.title}（${e.category}，出現 ${e.count} 次）`);
  }

  if (topicLinks.length > 0) {
    console.log(`  主題頁內鏈：${topicLinks.map((t) => `${t.path} (${t.count})`).join(', ')}`);
  }

  console.log(`\n── [B] 系統推導關聯（derivedRelations，非作者內文實際連結） ──`);
  if (sameSeries.length > 0) {
    console.log(`  同系列「${meta.series}」（共 ${sameSeries.length} 篇其他文章）：`);
    for (const a of sameSeries) console.log(`    - [${a.slug}] (#${a.seriesOrder ?? '?'}) ${a.title}`);
  }
  if (learningPaths.length > 0) {
    for (const lp of learningPaths) {
      console.log(`  同學習路線「${lp.title}」：${lp.otherSteps.map((s) => s.slug).join(', ')}`);
    }
  }
  console.log(`  同子主題「${meta.subtopic?.name || '無'}」（共 ${sameSubtopic.length} 篇其他文章）：`);
  for (const a of sameSubtopic) console.log(`    - [${a.slug}] ${a.title}`);

  console.log(`  同 Pillar「${meta.pillar}」（共 ${samePillar.length} 篇其他文章）：`);
  for (const a of samePillar) console.log(`    - [${a.slug}] ${a.title}（${a.category}）`);

  if (crossPillarLinks.length > 0) {
    console.log(`  crossPillars 延伸群：${crossPillarLinks.map((c) => `${c.pillar}（${c.pillarName}，${c.primaryArticleCount} 篇）`).join('、')}`);
  }

  console.log(`  共同標籤（≥ 2 個共同標籤，共 ${sharedTags.length} 篇）：`);
  if (sharedTags.length === 0) {
    console.log(meta.tags.length === 0 ? '    （本文無 tags，無法依共同標籤推導）' : '    （無 ≥ 2 個共同標籤之文章）');
  }
  for (const a of sharedTags) {
    console.log(`    - [${a.slug}] ${a.title}（共同標籤：${a.sharedTags.join('、')}）`);
  }
}

function cmdStats(kb, _args, flags) {
  const articles = kb.indexData.articles;
  const graph = kb.graphData;

  let totalBytes = 0;
  let totalChars = 0;
  let totalLines = 0;
  const tagCounts = new Map();

  for (const a of articles) {
    const absPath = path.join(ROOT_DIR, a.sourceFile);
    if (fs.existsSync(absPath)) {
      const raw = fs.readFileSync(absPath, 'utf8');
      totalBytes += Buffer.byteLength(raw, 'utf8');
      totalChars += raw.length;
      totalLines += raw.split(/\r?\n/).length;
    }
    for (const t of a.tags || []) {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }
  }

  const dates = articles.map((a) => a.publishedDate).filter(Boolean).sort();
  const updatedCount = articles.filter((a) => Boolean(a.updatedDate)).length;
  const topTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 15)
    .map(([tag, count]) => ({ tag, count }));

  const seriesSummary = Object.entries(graph.derivedRelations.bySeries).map(([name, list]) => ({
    name,
    count: list.length,
    slugs: list.map((x) => x.slug),
  }));

  const zeroInbound = graph.nodes.filter((n) => n.inDegree === 0).map((n) => n.slug);

  const payload = {
    publishedArticleCount: articles.length,
    syncStatus: kb.syncStatus,
    corpusSize: {
      totalKB: Number((totalBytes / 1024).toFixed(1)),
      totalChars,
      avgCharsPerArticle: articles.length ? Math.round(totalChars / articles.length) : 0,
      totalLines,
    },
    dateRange: {
      earliest: dates[0] || null,
      latest: dates[dates.length - 1] || null,
      articlesWithUpdatedDate: updatedCount,
    },
    byCategory: kb.indexData.stats.byCategory,
    byPillar: kb.indexData.stats.byPillar,
    byMatrixRole: kb.indexData.stats.byMatrixRole,
    series: seriesSummary,
    tags: {
      uniqueTagCount: tagCounts.size,
      articlesWithoutTagsCount: kb.indexData.stats.missingFields.tags.length,
      topTags,
    },
    graph: {
      explicitArticleLinkEdges: graph.stats.explicitArticleLinkEdgeCount,
      explicitArticleLinkOccurrences: graph.stats.explicitArticleLinkOccurrenceCount,
      explicitTopicLinkEdges: graph.stats.explicitTopicLinkEdgeCount,
      unresolvedArticleLinks: graph.stats.unresolvedArticleLinkCount,
      zeroInboundArticles: zeroInbound,
      sharedTagPairsCount: graph.stats.sharedTagPairsCount,
    },
  };

  if (flags.json) {
    console.log(JSON.stringify({ ok: true, ...payload }, null, 2));
    return;
  }

  console.log(`📊 全站文章知識庫統計（billy4select.com）\n`);
  console.log(`  已發布文章總數：${payload.publishedArticleCount} 篇`);
  console.log(`  磁碟同步狀態  ：${payload.syncStatus.inSync ? '✅ 完全同步' : '⚠️ 不同步'}（src/content/blog 共 ${payload.syncStatus.diskFileCount} 檔）`);
  if (!payload.syncStatus.inSync) {
    if (payload.syncStatus.missingOnDisk.length) {
      console.log(`    - 索引有但磁碟缺漏：${payload.syncStatus.missingOnDisk.join(', ')}`);
    }
    if (payload.syncStatus.unindexedOnDisk.length) {
      console.log(`    - 磁碟新增未建索引：${payload.syncStatus.unindexedOnDisk.join(', ')}`);
    }
  }
  console.log(`  原始語料規模  ：${payload.corpusSize.totalKB} KB ｜ ${payload.corpusSize.totalChars.toLocaleString()} 字元（平均 ${payload.corpusSize.avgCharsPerArticle.toLocaleString()} 字元／篇）｜ ${payload.corpusSize.totalLines.toLocaleString()} 行`);
  console.log(`  發布日期範圍  ：${payload.dateRange.earliest} ～ ${payload.dateRange.latest}（${payload.dateRange.articlesWithUpdatedDate} 篇有 updatedDate）\n`);

  console.log(`  四大公開分類分布：`);
  for (const [k, v] of Object.entries(payload.byCategory)) console.log(`    - ${k}：${v} 篇`);

  console.log(`\n  五大內部 Pillar 分布：`);
  for (const [k, v] of Object.entries(payload.byPillar)) console.log(`    - ${k}：${v} 篇`);

  console.log(`\n  文章角色（matrixRole）：${Object.entries(payload.byMatrixRole).map(([k, v]) => `${k} ${v}`).join(' ｜ ')}`);

  console.log(`\n  系列文章分布（共 ${seriesSummary.length} 個系列）：`);
  for (const s of seriesSummary) console.log(`    - ${s.name}：${s.count} 篇`);

  console.log(`\n  標籤統計：共 ${payload.tags.uniqueTagCount} 個不重複標籤；無標籤文章 ${payload.tags.articlesWithoutTagsCount} 篇`);
  console.log(`    常用標籤前 10：${topTags.slice(0, 10).map((t) => `${t.tag}(${t.count})`).join('、')}`);

  console.log(`\n  文章關聯圖譜：`);
  console.log(`    - 實際文章內鏈：${payload.graph.explicitArticleLinkEdges} 條唯一邊（${payload.graph.explicitArticleLinkOccurrences} 次出現），失效連結 ${payload.graph.unresolvedArticleLinks} 條`);
  console.log(`    - 零入站文章：${zeroInbound.length} 篇${zeroInbound.length ? `（${zeroInbound.join(', ')}）` : ''}`);
  console.log(`    - 共同標籤配對（≥2）：${payload.graph.sharedTagPairsCount} 組`);
}

// ---------------------------------------------------------------------------
// 5. CLI 參數解析與主入口
// ---------------------------------------------------------------------------

function parseCliArgs(argv) {
  const command = argv[0] || 'help';
  const positional = [];
  const flags = {};

  for (let i = 1; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--json') {
      flags.json = true;
    } else if (token === '--force') {
      flags.force = true;
    } else if (token === '--limit' || token === '--category' || token === '--pillar' || token === '--section') {
      const val = argv[i + 1];
      if (val === undefined || val.startsWith('--')) {
        throw new Error(`參數 ${token} 缺少值`);
      }
      flags[token.slice(2)] = val;
      i++;
    } else if (token.startsWith('--limit=')) {
      flags.limit = token.slice('--limit='.length);
    } else if (token.startsWith('--category=')) {
      flags.category = token.slice('--category='.length);
    } else if (token.startsWith('--pillar=')) {
      flags.pillar = token.slice('--pillar='.length);
    } else if (token.startsWith('--section=')) {
      flags.section = token.slice('--section='.length);
    } else if (token === '-h' || token === '--help') {
      return { command: 'help', positional: [], flags: {} };
    } else if (token.startsWith('--')) {
      throw new Error(
        `未知參數：「${token}」。支援的選項：--limit <N>、--category <name>、--pillar <id>、--section <query>、--force、--json`
      );
    } else {
      positional.push(token);
    }
  }

  return { command, positional, flags };
}

function printHelp() {
  console.log(`用法：node tools/query-knowledge.mjs <command> [args] [options]

指令：
  search <query> [--limit N] [--category <name>] [--pillar <id>] [--json]
      全文搜尋 76 篇文章（含標題、摘要、標籤、H2/H3、正文、FAQ、sources、testNotes）
  read <slug> [--json]
      完整讀取單篇原始 Markdown（保留 frontmatter、格式與 1-based 原文行號，不截斷）
  section <slug> <heading-query> [--json]
      依 H2/H3 標題（完整或部分匹配，或 #編號）讀取完整段落與原文行號
  batch-read <slug1,slug2,...> [--section <heading-query>] [--force] [--json]
      批次讀取多篇完整文章或指定段落（過大時提示分批，絕不靜默截斷）
  outline <slug> [--json]
      顯示文章 H2/H3 目錄、原始行號與段落字元數
  neighbors <slug> [--json]
      查詢文章關聯（明確區分實際入站／出站內鏈與系統推導關聯）
  stats [--json]
      顯示全站文章統計、分類／Pillar／系列分布與索引同步狀態`);
}

function main() {
  const rawArgv = process.argv.slice(2);
  const wantJson = rawArgv.includes('--json');

  try {
    const { command, positional, flags } = parseCliArgs(rawArgv);
    if (command === 'help') {
      printHelp();
      return;
    }

    const kb = loadKnowledgeBase();
    warnIfOutOfSync(kb.syncStatus, Boolean(flags.json));

    switch (command) {
      case 'search':
        cmdSearch(kb, positional, flags);
        break;
      case 'read':
        cmdRead(kb, positional, flags);
        break;
      case 'section':
        cmdSection(kb, positional, flags);
        break;
      case 'batch-read':
        cmdBatchRead(kb, positional, flags);
        break;
      case 'outline':
        cmdOutline(kb, positional, flags);
        break;
      case 'neighbors':
        cmdNeighbors(kb, positional, flags);
        break;
      case 'stats':
        cmdStats(kb, positional, flags);
        break;
      default:
        if (wantJson) {
          console.log(JSON.stringify({ ok: false, error: `未知指令：「${command}」` }, null, 2));
        } else {
          console.error(`❌ 未知指令：「${command}」\n`);
          printHelp();
        }
        process.exitCode = 1;
    }
  } catch (err) {
    if (wantJson) {
      console.log(JSON.stringify({ ok: false, error: err.message }, null, 2));
    } else {
      console.error(`❌ ${err.message}`);
    }
    process.exitCode = 1;
  }
}

main();
