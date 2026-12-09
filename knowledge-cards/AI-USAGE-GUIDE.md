# billy4select.com 後台 AI 知識庫使用指南（v1）

> 對象：Antigravity、Claude、ChatGPT 等協助分析網站內容的 AI 工具  
> 性質：內部 AI 工作知識庫（非提供給一般讀者的公開網站功能）  
> 資料範圍：截至目前共 **76 篇**已發布文章（涵蓋四大公開分類、五大內部 Pillar）

---

## 1. 核心原則（開始前必讀）

1. **原始 Markdown 是唯一事實來源**：`src/content/blog/*.md` 才是完整正文；索引檔與知識卡僅作為導航與檢索輔助。
2. **不可把知識卡摘要當成完整原文**：任何重要判斷、比較或引述，必須回到原始 Markdown 核對全文與行號。
3. **不可把「搜尋不到」當成「網站沒寫過」**：單一長句查詢可能受詞頻權重影響漏掉關鍵文章，務必搭配短關鍵字與圖譜關聯交叉查找。
4. **不可自行統一作者不同時期或不同情境的觀點**：保留文章的發布／更新時間、適用條件與情境差異，不替作者補完沒寫過的經驗或立場。

---

## 2. 重要檔案用途速查

| 檔案／目錄 | 用途 | 使用提醒 |
|---|---|---|
| `src/content/blog/*.md` | 76 篇已發布文章原始 Markdown | **唯一真相來源**，行號引用以此為準 |
| `tools/query-knowledge.mjs` | 零依賴 Node.js 查詢與全文閱讀 CLI | 優先透過此工具搜尋、讀全文、查目錄與圖譜 |
| `data/knowledge-index.json` | 76 篇文章結構化索引（標題、分類、Pillar、大綱、連結） | 不含正文全文，供查詢工具讀取 |
| `data/article-graph.json` | 文章關聯圖譜（區分實際內鏈與系統推導關聯） | 不可把推導關聯說成作者實際建立的連結 |
| `knowledge-cards/B01.md`～`B20.md` | 76 篇逐篇知識卡（10 欄位；B01 為早期 7 欄） | 快速掌握文章結構與證據分類，**不可取代原文** |
| `knowledge-cards/cross-article-review.md` | 跨文章差異、重疊、演進與作者確認狀態總表 | 評估跨篇主題前必查，避免誤判已確認的情境差異 |
| `knowledge-cards/author-review-checklist.md` | 作者針對重點議題（R02、R03、T01、T03-A/B）的確認紀錄 | 確認哪些項目已定案、哪些仍待作者補充 |
| `knowledge-cards/final-summary.md` | 知識庫建置總覽與各階段狀態更新 | 快速確認全站覆蓋率與最新維護進度 |

---

## 3. `tools/query-knowledge.mjs` 操作指令

所有指令皆支援 `--json`（推薦 AI 工具使用，結構穩定，包含錯誤與同步狀態）。

### 3.1 全文搜尋（`search`）
```bash
node tools/query-knowledge.mjs search "Threads 沒流量怎麼辦" --limit 10 --json
node tools/query-knowledge.mjs search "AI 工具 選擇 分工" --category "工作方法與 AI" --json
node tools/query-knowledge.mjs search "定價 策略" --pillar monetization --json
```
- 搜尋範圍涵蓋 76 篇文章的標題、description、tags、H2/H3、完整正文、FAQ、sources、testNotes。
- **多角度檢索建議**：若原問題是長自然語言句，BM25 可能提高罕見通用詞（如「組合」「安排」）的權重。建議同時跑 **(a) 完整問題句** ＋ **(b) 3～5 個核心關鍵詞** ＋ **(c) 命中文的 `neighbors`**。

### 3.2 讀取完整原文（`read`）
```bash
node tools/query-knowledge.mjs read ai-work-team-lesson-02
node tools/query-knowledge.mjs read ai-work-team-lesson-02 --json
```
- 完整輸出 frontmatter 與全文原始 Markdown，不摘要、不截斷，並附上精確原始行號（`lines` 陣列）。

### 3.3 讀取文章目錄與指定段落（`outline` / `section`）
```bash
node tools/query-knowledge.mjs outline threads-algorithm-guide
node tools/query-knowledge.mjs section threads-algorithm-guide "二、Threads 排序看哪些訊號"
node tools/query-knowledge.mjs section threads-algorithm-guide "#5" --json
```
- 先用 `outline` 看 H2/H3 結構、段落編號（`#1`, `#2`...）、行號與字元數，再用 `section` 精準讀取。
- 若關鍵字同時命中多個標題，工具會回傳 `ambiguous: true` 與候選清單，不會自行猜測。

### 3.4 批次讀取多篇文章（`batch-read`）
```bash
node tools/query-knowledge.mjs batch-read threads-not-pro,threads-monetize --json
node tools/query-knowledge.mjs batch-read ai-work-team-lesson-02,claude-vs-chatgpt-proposal --section "結論" --json
```
- 單次建議上限為 **120,000 字元**。若超過上限且未加 `--force`，工具會中止輸出（exit code 2）並回傳總字元數與 `suggestedBatches` 分批建議，**絕不靜默截斷**。

### 3.5 關聯圖譜與全站統計（`neighbors` / `stats`）
```bash
node tools/query-knowledge.mjs neighbors one-person-company-ai-work-system --json
node tools/query-knowledge.mjs stats --json
```
- `neighbors` 同時查雙向實際內鏈（`explicitRelations.outbound` / `inbound`）與推導關聯（`derivedRelations`），兩者明確分開。
- `stats` 可驗證索引與磁碟 76 篇文章是否完全同步（`syncStatus.inSync`）。

---

## 4. 新文章題目評估標準流程

當使用者提出一個新題目時，建議依序執行以下 6 步：

1. **多角度搜尋**：用原問題句＋核心詞組執行 `search`，不受限於單一公開分類。
2. **圖譜補齊候選**：對前幾名核心文章執行 `neighbors`，找出跨分類但正文有實質關聯的文章。
3. **閱讀原始全文**：對高度相關文章執行 `read` 或 `batch-read`；次要相關文章至少先 `outline` 再用 `section` 讀對應段落。
4. **對照知識卡與跨篇紀錄**：查閱對應的 `knowledge-cards/Bxx.md` 與 `cross-article-review.md`，確認證據性質（例如 `website-speed-seo-checks` L85–L89 已確認為 `[假設算例]` 教學示意）與作者已確認的情境差異。
5. **四類覆蓋度盤點**：將新題目的子議題區分為：
   - **已有完整討論**（哪些文章已全面回答）
   - **已有部分討論**（散落在哪些文章的哪個段落）
   - **尚未充分討論**（真正的內容缺口）
   - **可能只是不同文章的重複切角**（避免為了換標題重複寫同一個問題）
6. **提出是否值得新增文章的建議**：說明建議「新增獨立文章」「補強既有文章」或「暫不新增」，並指出可延伸的新角度。

---

## 5. 原文引用與證據標示規範

所有重要判斷都必須能回到具體原文核對，建議採用以下格式：

> **文章**：`ai-work-team-lesson-02`（免費 AI 工具推薦與比較）  
> **位置**：L43、L151  
> **摘錄**：「這張表是我目前的使用經驗，不是每個工具永遠固定的能力排名。」「比起記住每個 AI 工具的固定分工，我更建議保留實際測試的習慣。」

規則：
- 引號內必須是**逐字原文摘錄**，不可改寫或拼湊不同段落假裝同一句。
- 區分作者的「親身經歷」「個人觀察」「判斷推論」「假設算例」與「外部引用」，不把觀察升級成普遍事實。

---

## 6. 異常與邊界情境處理

| 系統回傳狀態 | 正確處理方式 |
|---|---|
| `searchCoverage.incompleteData: true` | **必須明確告知使用者**搜尋範圍不完整（列出缺檔或未建索引文章），不可宣稱已完成全站盤點 |
| `lowConfidence: true` | 表示站內相關度偏低或屬站外問題；**不可硬拿不相關文章湊答案**，應明確說明站內目前缺乏直接相關內容 |
| `ambiguous: true`（`section`） | 依回傳的 `matches` 清單改用精確標題或 `#編號` 重新讀取 |
| `batch-read` 超過 120,000 字元 | 依 `suggestedBatches` 分批讀取，切勿略過後半批文章 |
| 跨文章出現不同說法 | 先查 `cross-article-review.md`：保留時間差與情境差異（例如 R02 兩種 Threads 賣商品方式並存、T03-A 保留不同時期工具分工、T01 不自行制定未確認的資安規則），不可擅自替作者統一立場 |
