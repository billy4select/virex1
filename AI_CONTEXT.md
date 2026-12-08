# AI 專案工作上下文（virex1）

> **跨對話交接守則**：
> 1. **每次新對話動工前（Git 同步與閱讀順序）**：
>    - 動工前先執行 `git fetch origin`，取得最新遠端資訊。
>    - 確認目前分支、本地與 `origin/main` 的差異，以及工作目錄是否有未提交修改。
>    - 依照實際 Git 狀態決定是否需要同步；同步前必須保護未提交修改，不得覆蓋使用者尚未提交的工作。
>    - 禁止使用 `git reset --hard` 或 `git checkout --` 覆蓋未提交修改。
>    - 完成狀態確認後，**優先閱讀本檔**掌握網站定位、正式架構、內容現況、技術規則與待辦；若涉及前端畫面、版面或元件修改，須同步完整閱讀根目錄 `DESIGN.md`。
> 2. **何時需要更新 `AI_CONTEXT.md`**：
>    - 只有當修改影響以下事項時，才需要同步更新 `AI_CONTEXT.md`：網站定位與作者角色、網站架構與主要入口、文章數量／分類及內容現況、技術架構與開發規則、待辦事項及決策狀態、重要專案里程碑。
>    - 一般文章內容、圖片、文案、連結或局部修正，不需要因此更新 `AI_CONTEXT.md`。

- **最後更新**：2026-12-08（PR #113 已恢復較寬首頁定位；並完成全站文案第二輪適配校正、預設 OG 圖更新與 76 篇文章統計同步）
- **專案倉庫**：`billy4select/virex1`
- **正式網站**：`https://www.billy4select.com`
- **品牌與主要作者**：比利陳｜行銷裡的路人甲（定義於 `src/config/site.ts`、`src/config/entity.ts`）
- **技術棧**：Astro 5 + Tailwind CSS v4 + Cloudflare Pages（Wrangler）+ Pagefind 全文檢索 + Satori OG 圖產生器
- **文章編輯與 SEO 權威規範**：根目錄 `AGENTS.md` 第 4 節（全站唯一文章編輯與 SEO 優化原則；修訂任何文章前必讀，嚴禁以 AI 一般 SEO 寫作習慣覆寫作者原意）
- **設計規範書**：根目錄 `DESIGN.md`（風格 B：俐落工具書／現代知識庫＋Emil Kowalski 設計工程原則；前端修改前必讀）
- **文章 SVG 配圖規範**：`docs/image-generation-guide.md`（全站唯一文章配圖 SVG 技術、視覺、命名與檢查規範；新增或製作文章配圖前必讀，另附最小結構起手範本 `docs/templates/article-svg-template.svg`）

---

## 1. 網站核心定位與作者角色

### 網站存在的目的

網站希望讓職場人看見工作之外的其他可能性。

- **核心方向**：**不被工作限制的人生選擇權。**
- 優先希望幫助讀者**增加生活選擇**，也包含**增加工作選擇的能力**。
- 這不代表鼓勵每個人離職、創業或經營副業，而是讓人看見目前工作之外，還有不同的生活與發展方式。

### 作者角色

- 比利是一個**會持續探索工作與生活其他可能性的人**。
- 分享自己接觸、使用、學習與觀察的工具、方法和知識，希望幫助讀者找到自己的下一種選擇。
- 網站**不以塑造單一領域專家的形象**為主要目標；AI、行銷、SEO、個人品牌、商業思考、學習與職涯，都是持續探索與分享的領域。

### 定位演進與舊口號處理

- **「第三種選擇」**：可保留為網站理念的歷史表述，但**不再當成首頁或每篇文章都必須使用的固定口號**。
- **已停用口號**：已將「累積帶得走的能力」「閱讀整理、個人輸出與 AI 協作」與曾短暫採用的「用 AI 整理思緒、用定位放大價值，讓你的專業被更多人看見」自全站主要入口、FAQ、Footer、`site.ts`、`llms.txt` 與預設 OG 圖移除；未來撰文與改版請勿再將上述狹窄口號寫成全站定位。

---

## 2. 讀者進站體驗與 SEO／內容策略

### 讀者進站與理想閱讀體驗

讀者通常是搜尋具體問題進站（例如 AI 工具、SEO、個人品牌、Threads、工作能力或職涯發展），因此**每篇文章首先要解決讀者當下的問題**。

網站長期希望建立的理想閱讀關係（屬長期方向，不代表每位讀者都必須走過相同路徑）：

1. 因為搜尋某個問題而找到網站。
2. 從文章中得到實際幫助。
3. 發現網站還有其他值得探索的內容。
4. 逐漸理解不同領域之間的關係。
5. 開始看見工作之外的其他可能性。
6. 因為認同比利持續探索的方式，而願意繼續追蹤。

### SEO 原則與各頁面分工

SEO 仍然是重要的流量入口。每個主題都需要清楚的搜尋意圖、完整的內容、適當的內部連結與主題深度。各頁面職責明確區分如下：

- **單篇文章**：解決讀者眼前的具體問題。
- **分類頁（`/topics/<slug>/`）**：整理同一領域的內容、子主題分組與閱讀入口。
- **知識地圖（`/topics/`）**：讓讀者理解網站有哪些領域與子主題可以探索。
- **延伸閱讀**：在內容確實相關時，帶領讀者接觸其他文章。
- **首頁（`/`）**：讓讀者理解網站方向、作者角色與主要內容。
- **關於我（`/about/`）**：讓讀者認識比利的背景、經驗、著作與持續探索的方向。
- **這裡開始（`/start-here/`）**：協助第一次進站的讀者理解網站怎麼逛並開始閱讀。

### 文章編輯與 SEO 優化原則（權威規範引用）

- **唯一權威來源**：所有文章（`src/content/blog/*.md`）的編輯、修訂與 SEO 優化一律以根目錄 **[`AGENTS.md`](./AGENTS.md) 第 4 節**為唯一權威規範，本檔不另行重複維護細則。
- **核心底線**：修改文章前必先理解原文並區分文章類型（搜尋需求型／觀察與思考型／知識整理型），採局部修改優先、不得編造未提供之經驗或數據、不得為了迎合固定模板或 AI 的一般 SEO 寫作習慣而覆寫作者原意。

### 跨領域邊界與品牌規範

- **主題深度與連結邊界**：保留四大分類的多領域探索，**不要為了 SEO 看起來更集中而縮減成單一領域**；但也**不要因為有共同理念就把所有文章勉強串在一起或強制互相連結**。
- **品牌統一**：全站統一稱呼為 **「比利陳｜行銷裡的路人甲」**。
- **電子報連結**：一律使用 **Substack**（`https://billy4select.substack.com/`），**禁止使用已停用的 `kit.com`**。
- **付費工具標示**：**NARRATIVE ENGINE**（`/narrative-engine/`）為付費工具，不可標示為免費（已於第二階段自全站 Footer 移出，僅保留原網址）。

---

## 3. 正式網站架構與內容現況（第二階段已上線）

> 第一階段「首頁定位與全站敘述統一」（PR #83）、第二階段「網站架構與內容入口優化」（PR #84）、第三階段「`AI_CONTEXT.md` 核心定位整合」（PR #85）與第四階段「電子書推薦、文章底部導覽與舊定位殘留清理」（PR #86）均已合併至 `main` 並正式上線。

### 內容現況快照

- **文章總數**：**76 篇**（`src/content/blog/*.md`，全數 `draft: false`）。
- **文章矩陣與索引**：`76/76` 篇具備 `pillar` 與 `matrixRole`；`src/lib/topic-curation.ts` 涵蓋 `76/76` 篇 `articleOutcomes`；`src/lib/content-matrix.ts` 提供五大內容群中繼資料（`MATRIX_PILLARS`）；全站零入站孤島歸零。
- **視覺與 OG 圖**：現行 76 篇文章中，已有 **75 篇**具備文章專屬 OG 圖（`threads-algorithm-guide` 尚未生成專屬 OG 圖，文章數與專屬 OG 圖數不強制一致）；`public/og/` 目錄實際共有 **97 張** PNG（含 22 張先前下架／整併文章遺留圖檔）；非文章頁共用 `public/og-default.png`（1200×630，對齊現行品牌與定位）。
- **實測證據欄位**：`20/76` 篇具備 `testedAt`（其餘 56 篇為書籍導讀、觀念型、AI 工作團隊系列或已移除未核實日期之文章，無需為補齊欄位而虛構測試日期）。

### 四大公開分類與五大內部內容群（分類權威）

- **四大公開分類**由 `src/lib/themes.ts` 管理，供知識地圖、分類頁與文章篩選使用。
- **五大內部內容群**由 `src/lib/content-matrix.ts` 與文章 frontmatter 的 `pillar` 管理，用於內容規劃、文章角色與跨群延伸。
- 兩套分類用途不同，不需一對一對應；調整 `pillar` 不代表要調整公開 `category`。
- 五大內容群目前為：`positioning` 個人探索與能力發展、`ai-workflow` 工作方法與 AI、`threads` 個人品牌與內容經營、`seo` SEO 與網站經營、`monetization` 商業思考與自我經營。
- `pillar`、`matrixRole`、`crossPillars` 的詳細範圍、排除條件與修改檢查，以根目錄 `CONTENT_TAXONOMY.md` 為準；新增或搬動文章前先閱讀該文件。

### 六大主要入口與功能定位

依現行正式程式碼與 `src/config/navigation.ts`：

1. **首頁（`/`，`src/pages/index.astro`）**：主視覺眉標為「一個十年行銷人的經驗與分享」、主標為「讓工作與生活，多一些值得探索的可能。」、副標為「從 AI 應用、內容經營、商業思考到職涯與持續學習，分享工作中的實際經驗、觀察與方法，探索工作與生活的更多可能。」（PR #113 恢復較寬定位）；下方依序呈現四大知識主題卡片、長期精選文章 3 篇（「精選文章／值得花時間讀的幾篇文章」）、最新文章 6 篇（自動排除精選 3 篇）、讀者回饋無縫輪播，以及「關於比利陳」與 Substack 電子報入口。
2. **這裡開始（`/start-here/`，`src/pages/start-here.astro`）**：保留「探索更多可能」概念，將站上 **19 篇主要文章整理成六個閱讀階段**，協助第一次進站的讀者依目前狀態找到閱讀起點，並說明與知識地圖的分工。
3. **知識地圖（`/topics/`，`src/pages/topics/index.astro`）**：呈現全站 4 大領域、15 組子主題（含各組篇數與直連連結）、代表文章（`startGuide` + `featuredSlugs`），以及閱讀路線／系列專題入口（`工作方法與 AI` 導向 `/topics/work-ai/` 四步閱讀路線、`SEO 從零開始` 4 篇連貫教學）。
4. **全部文章（`/blog/`，`src/pages/blog/index.astro`）**：瀏覽與全文搜尋完整 76 篇文章，支援 Pagefind 檢索、四大分類篩選與分頁。
5. **免費資源（`/resources/`，`src/pages/resources.astro`）**：提供可直接使用的工具、模板與輔助資源，分為四大區塊：`01 AI 提示詞與指令`、`02 AI 工作流程與模板`、`03 行銷與 SEO 工具`、`04 學習與工作輔助資源`（各區塊附對應主題教學連結；頁面載入 Google AdSense，並已於 `/privacy/` 如實揭露）。
6. **關於我（`/about/`，`src/pages/about.astro`）**：介紹作者背景、十多年跨產業實戰經驗（`#experience`）、保留增加工作與生活選擇權之個人動機、內容來源、五本獨立出版電子書著作（`#books`）與全部官方平台（`#platforms`）。全站已確認目前不提供企業內訓、企業顧問與個人品牌諮詢，LINE 社群保留原入口但不特別推廣；完整 AI 協作分工原則集中說明於 `/disclaimer/#editorial-policy`、`/faq/` 與 `/llms.txt`，其餘電子報入口採自然精簡標示。

### 四大分類與 15 組不重疊子主題

保留目前四大分類（不新增、不刪除、不更名），既有 `/topics/<slug>/` 網址維持不變；四大分類頁（`src/pages/topics/[topic].astro`）依 `src/lib/themes.ts` 完成 **15 組不重疊子主題分組**（76/76 篇完整歸類、相容舊 `?sub=<slug>` 參數），並於各分類頁頂部提供有序學習路線（`themeLearningPaths`）：

1. **工作方法與 AI**（`work-ai`，`/topics/work-ai/`）— **22 篇**（4 組子主題）
   - `AI 工具應用`（`ai-tools`）：6 篇
   - `AI 工作流程`（`ai-workflows`）：6 篇
   - `提示詞與模板`（`ai-templates`）：6 篇
   - `AI 學習與知識管理`（`pkm`）：4 篇
2. **個人品牌與內容經營**（`marketing-brand`，`/topics/marketing-brand/`）— **25 篇**（4 組子主題）
   - `SEO 與網站經營`（`content-seo`）：9 篇
   - `社群與內容經營`（`threads`）：7 篇
   - `個人品牌與定位`（`personal-brand`）：4 篇
   - `行銷與成效分析`（`marketing-diagnosis`）：5 篇
3. **商業思考與自我經營**（`business-thinking`，`/topics/business-thinking/`）— **12 篇**（4 組子主題）
   - `商業模式`（`business-models`）：4 篇
   - `產品與定價`（`validation-pricing`）：2 篇
   - `創業與個人事業`（`solo-monetization`）：2 篇
   - `營收與經營分析`（`market-strategy`）：4 篇
4. **學習、職涯與個人成長**（`learning-thinking`，`/topics/learning-thinking/`）— **17 篇**（3 組子主題）
   - `學習方法與思考`（`learning-methods`）：6 篇
   - `工作能力與職涯`（`career-options`）：5 篇
   - `書籍導讀與個人成長`（`book-notes`）：6 篇

---

## 4. 網站設計與介面規範（參照 `DESIGN.md`）

- 根目錄 `DESIGN.md` 為全站視覺、版面、色票、字體編號、Emil Kowalski 動效工程原則、行動端原生體驗與高頻微文案（Microcopy）的**唯一設計規範來源**。
- **必讀原則**：凡涉及 `.astro`、`.css`、版面調整或互動元件的新增與修改，動手前必須完整閱讀 `DESIGN.md`。
- 結構底線：保留 `data-pagefind-ignore`、`#site-header`（`h-16`）、`#main-content`、每頁單一 `<h1>`、`@media (hover: hover)` 隔離與 `prefers-reduced-motion` 相容性。
- 職責邊界：網站定位與內容策略由本檔維護，`DESIGN.md` 僅維護視覺與介面規範，文章內嵌 SVG 配圖規範由 `docs/image-generation-guide.md` 獨立維護。

---

## 5. 技術架構、開發指令與執行限制

### 核心技術與設定檔索引

- **框架與部署**：Astro 5 + Tailwind CSS v4 + Cloudflare Pages（正式建置與部署由 Cloudflare Pages 負責）。
- **內容與架構設定**：
  - `src/lib/themes.ts`：四大分類、15 組子主題（`postIds`）與各主題有序學習路線。
  - `src/lib/topic-curation.ts`：76 篇文章摘要（`articleOutcomes`）與主題叢集對應。
  - `src/lib/content-matrix.ts`：五大內部內容群中繼資料（`MATRIX_PILLARS`，供 `/positioning-guide/` 的 `PillarMatrixSection` 使用）。
  - `src/config/navigation.ts`：導覽列與 Footer 結構。
  - `src/config/site.ts`、`src/config/entity.ts`：網站基本資訊、作者身分、著作與 JSON-LD 實體定義。

### 常用指令與驗證分級

- **輕量文章與文件檢查（約 0.1 秒、零依賴，內容任務首選）**：`node tools/check-content.mjs`
- **全站超連結、錨點與 301 轉址檢查**：`npm run check:links`（`node tools/check-links.mjs`，含 `dist/` 掃描並已納入 `npm run build`）
- **外部網址線上檢查（選配）**：`npm run check:links:external`
- **開發預覽**：`npm run dev`
- **靜態型別與格式檢查（僅修改 `.astro`/`.ts`/`.css` 等程式碼時視需要執行）**：`npm run check`
- **正式建置（含 prebuild 轉址／OG 檢查 + Pagefind + 全站連結檢查）**：`npm run build`
- **單獨補齊 OG 圖**：`npm run og`

### 省算力與執行限制

- **依範圍驗證**：僅修改 Markdown 文章、圖片／SVG、內鏈或文件（如 `AI_CONTEXT.md`、`DESIGN.md`、`AGENTS.md`、`public/llms.txt`）時，**一律只執行 `node tools/check-content.mjs`**，**嚴禁無故執行 `npm install`、`npm ci`、`npm run check` 或 `npm run build`**。
- **程式碼變更才跑完整檢查**：只有在 Astro 元件、頁面結構、資料引用或程式邏輯變更時，才依需要執行 `npm run check` 或 `npm run build`。
- **禁止擴張修改範圍**：不要每次修改都無條件跑完所有檢查、不要無故重裝套件、不要順手修正與本次任務無關的既存問題（發現問題請記錄並回報）。
- **批次處理紀律**：單次任務修改超過 3 個檔案時，寫臨時 Node.js 腳本一次批次處理，並於驗證後立即刪除臨時腳本。
- **Git 與上線鐵律**：
  - 動工前先執行 `git fetch origin`，確認目前分支、與 `origin/main` 差異及工作目錄是否有未提交修改後，再依實際狀態決定是否同步；同步前必須保護未提交修改，禁止 `git reset --hard`、`git checkout --` 覆蓋未提交修改或 `git push --force`。
  - 未獲得使用者明確回覆 **「可以上線」** 前，**禁止執行 `git push`、`npm run deploy`、`wrangler deploy`**。
  - 若直接推送 `main` 受分支保護阻擋，開 feature branch 並以 `gh pr create` 建立 Pull Request 交給使用者合併。
- **受保護檔案（禁區）**：除非使用者明確點名要求調整，以下檔案一律禁止修改或刪除：
  - `astro.config.mjs`、`src/config/site.ts`（`url`）、`wrangler.jsonc`、`src/pages/robots.txt.ts`
  - `public/_redirects`、`tools/check-redirects.mjs`
  - `public/ads.txt`、`googlec0026ef1195a0d98.html`（含 `public/`）、`src/layouts/BaseLayout.astro` 內的 GTM／廣告追蹤碼

---

## 6. 目前待辦事項（重新評估分類）

> 本節是待辦事項的評估與決策紀錄，不代表所有「目前值得繼續做」的項目都已排定執行時間。開始執行前仍須依當下需求確認。
>
> 過去的 P0、P1、P2 及多數 P3 結構修復皆已完成並上線（見第 7 節摘要）。以下針對剩餘未完成項目，依最新網站核心定位重新評估分類，作為後續決策依據。

### 目前值得繼續做

- [ ] **P3-2（轉換動線 CTA 優化）**：盤點 4 篇 `*-start-guide.md` 與高意向文章，將文末／文中 CTA 調整為貼合該篇問題的自然導流（連往第二階段已整頓完成的 `/resources/` 對應資源或 Substack 電子報）。
  - *判斷原因*：符合「先解決當下問題 → 發現其他實用內容 → 願意持續追蹤」的理想閱讀體驗，且能直接銜接新版免費資源頁，投入小、實用價值高。
- [ ] **P3-6 ③（14 篇時效文章季度覆核）**：按季確認工具、平台與 SEO 規則相關的時效文章資訊是否仍有效；僅於確實有親自實測或可核實紀錄時更新或補填 `testedAt`，絕不為補齊欄位而虛構日期。
  - *判斷原因*：工具與平台資訊過期會直接傷害搜尋信任度與文章實用性，屬於維護核心內容品質的必要工作。
  - *原始 14 篇清單（依據 `reports/articles-audit.md` 第 2 節盤點表與第 3.2 節「時效敏感／定期覆核」標記）*：
    - **目前仍存在於正式網站 76 篇中（8 篇，實際覆核對象）**：
      1. `claude-vs-chatgpt-proposal` — Claude vs ChatGPT 怎麼選（2027）？寫提案與長文實測比較
      2. `google-ai-pro-vs-free-limits-family-sharing` — Google AI Pro（Gemini）值得買嗎（2027）？費用與額度實測
      3. `notebooklm-complete-guide-2026` — NotebookLM 教學（2027）：功能實測、提問指令與知識庫
      4. `ga4-bounce-rate-key-events-guide` — GA4 跳出率怎麼看？計算方式、正常值與改善方法，附重要事件設定教學
      5. `gsc-crawled-not-indexed-fix` — SEO 文章未被 Google 收錄怎麼辦？GSC 索引問題檢查教學
      6. `marketing-metrics-2026-what-to-track` — 行銷 KPI 有哪些？常見行銷指標與 5 個決策數字（2027）
      7. `substack-taiwan-newsletter-guide` — Substack 台灣怎麼用（2027）？適合誰經營、如何累積讀者與收費限制
      8. `threads-no-traffic-diagnosis` — Threads 沒流量怎麼辦？從內容定位、受眾到互動，找出流量低的原因
    - **已於 92 → 70 篇內容重整（PR #80）整併或下架（6 篇，無須再覆核）**：
      9. `notebooklm-problems-solutions`（原：NotebookLM PDF 讀不到？免費 OCR 轉換法與常見問題排錯）
      10. `notebooklm-vs-claude-internal-docs`（原：NotebookLM vs Claude（2027）：內部文件與報告怎麼分工？）
      11. `notebooklm-vs-notion-ai-knowledge-base`（原：NotebookLM vs Notion AI（2027）：知識庫怎麼選？）
      12. `ad-fatigue-frequency-creative-rotation`（原：廣告疲勞怎麼辦？頻次多高要換素材？FB／Meta 受眾飽和判斷）
      13. `facebook-ads-cost-rising`（原：FB／Meta 廣告越來越貴怎麼辦（2027）？拆解成本結構與改善順序）
      14. `ig-insights-report-guide`（原：IG 洞察報告怎麼看（2027）？6 個指標與 3 步驟診斷）

### 可以延後觀察

- [ ] **P3-6 ①（`ai-batch-review-analysis` 後續內容優化；原 8 篇短篇清單已完成覆核）**：原清單 8 篇中，5 篇已於 PR #80 整併（301）或下架（404），2 篇（`learn-new-field-with-ai-30-days`、`deliberate-practice-knowledge-work`）已擴充至約 2,000 字且現況無明顯薄內容問題；僅將 `ai-batch-review-analysis` 保留為後續內容優化項目，待有空檔時補上「可直接複製的評論分類 Prompt 範例」與「大量評論抽查步驟（防止 AI 統計次數失真）」。
  - *判斷原因*：`ai-batch-review-analysis` 現況（約 1,295 字）已有完整三步驟流程、圖表與 FAQ，並非尚未解決的薄內容問題；屬於可提升實作落地度的選配優化，不急於排程。
- [ ] **P3-6 ④（`topic-curation.ts`／`themes.ts` 短摘要檢查）**：確認其餘短摘要是否已足以說明文章內容與讀者收穫，日後更新文章時再順手微調，不以湊滿 35–55 字為目的。
  - *判斷原因*：目前 76/76 篇皆已有摘要，非當下必要工程。

### 已經沒有必要

- **舊策略下的機械式補齊習慣（已淘汰，不另立待辦）**：包含「為了讓書籍導讀／觀念型等非實測文章補齊欄位而硬填 `testedAt`」「單純因字數偏短就硬湊篇幅」「為了統一舊口號（第三種選擇／累積帶得走的能力）而回頭改寫文章」。
  - *說明*：過去尚未確認的既有待辦均未由 AI 擅自取消，而是依性質歸入「可以延後觀察」或「需要比利決定」。

### 需要比利決定

- [ ] **P3-3（商業思考與自我經營進階擴充）**：原規劃於「商業思考與自我經營」（目前 12 篇）補寫 3 篇長文（一人公司最小財報、免費與付費內容邊界、以終為始／離錢最近專案取捨）。
  - *判斷原因*：涉及後續選題方向與作者寫作時間投入，需由比利決定是否要寫及優先順序。
- [ ] **P3-4（長尾流量互動工具）**：原規劃新增 1 支輕量前端互動計算機（如損益兩平 ROAS／定價試算器），並將結果導向對應教學與電子報。
  - *判斷原因*：涉及前端開發與長期維護投入，以及是否將互動工具納入流量與轉換策略，需由比利拍板。

---

## 7. 歷史成果摘要與最近修改紀錄

### 已完成且已上線的歷史里程碑摘要

- **P0–P2 基礎建設與深化（已完成上線）**：整併 Threads 重疊文、補齊全站 OG 圖與知識沉澱 SVG、清理舊 `/topics/` 內鏈、建立 `pillar`/`topic-curation.ts` 結構、為 19 篇工具／數據文補齊實測證據、深化 7 篇薄內容、清理 116 個 Virex SaaS 殘留檔。
- **全站內容重整 92 → 70 篇（PR #80、PR #81 已上線）**：整併 18 篇至 11 篇目標文並建立 36 條 301 轉址（修正 20 條既有轉址消除 redirect chain）、下架 4 篇、確立現行四大分類名稱、批次優化 42 篇文章標題並同步全站引用與 `llms.txt`。
- **結構與連結體檢（PR #82 已上線）**：完成 P3-0/P3-1/P3-5 自動化防呆與結構修復、第一輪 6 組重疊文（22 篇檢查、11 篇修訂）、全站 `author` 統一為「比利陳｜行銷裡的路人甲」、修復 12 條失效轉址與 35 條多重跳轉、新增 `tools/check-links.mjs` 並整合進 `npm run build`。
- **第一階段：首頁定位與全站敘述統一（PR #83 已上線）**：重寫首頁第一屏為三段獨立結構，並統一全站定位敘述、移除舊版全站定位口號。
- **第二階段：網站架構與內容入口優化（PR #84 已上線）**：完成六大入口功能區隔、四大分類頁 15 組不重疊子主題分組、`resources.astro` 四大免費資源重整、導覽列與 Footer 清理（移出 `NARRATIVE ENGINE`、補入 RSS 與著作／平台路徑）與 44 篇文章延伸閱讀內鏈整理（零入站孤島歸零）。
- **第三、四階段：文件定位整合與舊殘留清理（PR #85、PR #86 已上線）**：完成 `AI_CONTEXT.md` 核心定位整合，並修正電子書推薦對應、文章底部導覽、系列導覽與舊定位文字殘留。

### 最近修改紀錄（保留最近 10 筆）

| 日期 | 任務摘要 | 改動檔案 | 狀態 |
| --- | --- | --- | --- |
| 2026-12-08 | 全站文案第二輪校正與首頁 Hero 兩行響應式排版（配合 PR #113 恢復較寬首頁定位）：清理 `site.ts`、`llms.txt`、`faq.astro`、`Footer.astro` 等舊窄定位殘留，重製 `public/og-default.png` 並於 `tools/og-image.mjs` 補上 `--default` 流程，重整 `/positioning-guide/` 摘要／FAQ 對齊實際 16 篇文章，修正 `themes.ts` 兩分類說明與 `/topics/` AI 路線入口，精簡各處電子報重複 AI 聲明、移除首頁電子報未驗證「每週」承諾，調整首頁 Hero 主標電腦／手機穩定兩行斷行並同步 `AI_CONTEXT.md` 76 篇與 `public/og/` 實際統計 | `src/config/site.ts`, `public/og-default.png`, `tools/og-image.mjs`, `public/llms.txt`, `src/pages/faq.astro`, `src/pages/positioning-guide.astro`, `src/components/layout/Footer.astro`, `src/lib/themes.ts`, `src/pages/topics/index.astro`, `src/pages/start-here.astro`, `src/pages/about.astro`, `src/pages/resources.astro`, `src/pages/testimonials.astro`, `src/components/home/AboutSection.astro`, `src/components/home/ReaderFeedback.astro`, `src/pages/index.astro`, `src/components/sections/marketing/Hero.astro`, `src/config/entity.ts`, `src/config/content.ts`, `src/components/sections/marketing/Newsletter.astro`, `AI_CONTEXT.md` | 已建立 PR 待合併 |
| 2026-12-08 | 建立全站共用文章 SVG 配圖規範（PR #106）：盤點現有 166 張 SVG 畫布／色票／字級與常見溢位問題，新增 `docs/image-generation-guide.md` 與最小起手範本 `docs/templates/article-svg-template.svg`，並於 `AGENTS.md` 與 `AI_CONTEXT.md` 建立規範入口 | `docs/image-generation-guide.md`, `docs/templates/article-svg-template.svg`, `AGENTS.md`, `AI_CONTEXT.md` | 已合併上線 (PR #106) |
| 2026-12-08 | 內容審計與作者訪談修訂（PR #103–#105）：套用 Phase 1／Phase 2 內容審計修正並移除未核實 `testedAt`（實測欄位口徑更新為 `20/75`）；依作者確認經驗對齊多篇 `testNotes`、官方規格與 8 張 SVG 圖表 | `src/content/blog/*.md`, `public/images/blog/*.svg`, `src/components/blog/ArticleEvidence.astro` | 已合併上線 (PR #103–#105) |
| 2026-12-07–08 | 全站內部連結、重複連結與過期錨文字三批次清理（PR #100–#102）：依序修正 Batch 1–3 站內過期／錯配錨文字與重複段落 | `src/content/blog/*.md` (21 篇) | 已合併上線 (PR #100–#102) |
| 2026-12-07 | PR #99 驗收收尾與 `crossPillars` 防呆（`a9959dc`、`74cd9f7`）：同步 `positioning` 入口頁與網站地圖名稱、將 `ai-work-team-lesson-02` 角色校為 `tool`、清理 41 篇 `crossPillars` 並於 `check-content.mjs` 補上 `crossPillars` 驗證 | `src/pages/positioning-guide.astro`, `src/pages/site-map.astro`, `src/content/blog/*.md`, `tools/check-content.mjs`, `AI_CONTEXT.md` | 已合併上線 |
| 2026-12-07 | 內容分類與文章矩陣校正：新增 `CONTENT_TAXONOMY.md`，明確區分四大公開分類與五大內部內容群，補上 `pillar`／`matrixRole`／`crossPillars` 判斷規則；調整 11 篇文章主要 pillar 與 11 篇文章角色／跨群關係 | `CONTENT_TAXONOMY.md`, `AGENTS.md`, `AI_CONTEXT.md`, `src/lib/content-matrix.ts`, `src/content/blog/*.md` (22 篇) | 已合併上線 (PR #99) |
| 2026-12-07 | 2026-12-07 GSC 完整 SEO 索引與轉址健康度檢核：補齊 `public/_redirects` 26 條缺漏 301（含 2 條未成對帶斜線規則、7 組舊專題／行銷／SEO／工作流路徑、舊 Blogger 與拼字錯誤 slug；無對應舊文維持 404 不硬轉首頁）；於 `robots.txt.ts` 明確加上 `Disallow: /search`；確認全站 297 頁 canonical、93 筆 sitemap 與 421 條 301 規則 0 錯誤 | `public/_redirects`, `src/pages/robots.txt.ts`, `AI_CONTEXT.md` | 已合併上線 (PR #98) |
| 2026-12-06 | GSC「遭到『noindex』標記排除」（346 筆）清理：移除舊 `/topics/` 單層與兩層靜態 `Astro.redirect` 殼頁（解決 HTTP 200 + `noindex` HTML 與 sitemap 汙染），於 `public/_redirects` 補齊 63 組（126 條）真正 HTTP 301（含縮減後 NotebookLM 導向 `/blog/notebooklm-complete-guide-2026/`）；精簡 `/blog/tag/*` 導覽列為 >= 2 篇常用標籤並於 `BlogLayout` 補空標籤防呆；統一 `/blog/page/*` `noindex, follow` 與 canonical | `src/pages/topics/[topic].astro`, `src/pages/topics/[topic]/[slug].astro` (刪除), `public/_redirects`, `src/pages/blog/tag/[tag].astro`, `src/layouts/BlogLayout.astro`, `src/pages/blog/page/[page].astro`, `AI_CONTEXT.md` | 已上線 (PR #97) |
| 2026-12-06 | GSC 路由與 301 轉址清理：補上 5 組（10 條）`/blog/src/content/blog/` 歷史錯誤路徑 301 轉址、將 `/2025/06/Threads-algorithm.html` 改導向 `/blog/threads-no-traffic-diagnosis/` 並移除 `@pending-confirm`；2 條 2023 生活雜記舊網址（`/2023/07/ATM.html`、`/2023/07/pay-except-convenience-store.html`）依 SEO 建議暫維持 404 待確認 | `public/_redirects`, `AI_CONTEXT.md` | 已上線 |
| 2026-12-04 | 新增 5 篇核心文章收尾（PR #90）：補齊 5 篇 frontmatter（`author`、`pillar`、`matrixRole`、單行 `description`）與 `/topics/` 主題頁內鏈，登記進 `topic-curation.ts` 與 `themes.ts`，補齊 5 張 `public/og/*.png` 與 `tools/og-manifest.json`（全站 70 → 75 篇） | `src/content/blog/*.md` (5 篇), `src/lib/topic-curation.ts`, `src/lib/themes.ts`, `public/og/*.png` (5 張), `tools/og-manifest.json`, `AI_CONTEXT.md` | 已合併上線 (PR #90) |
