# Phase 2B-3：跨文章 REVIEW 與追蹤線索審查報告

> 整理日期：2026-12-09  
> 審查原則：回到 `knowledge-cards/B01.md` ～ `B20.md` 與原始文章行號核對；嚴格區分「明確矛盾／情境不同造成的差異／不同時期的觀點變化／內容重疊／內容互補／證據分類不明／目前資料不足，無法判斷」，不自行替作者統一立場。  
> 收錄總數：**9 項**（A 組：B11～B20 新增 REVIEW 5 項；B 組：B01～B10 既有追蹤線索 4 項）。

---

## 一、總覽表（9 項跨文章審查議題）

| 編號 | 來源組別 | 涉及文章（批次） | 初步歸類 | 目前能否判斷 |
|---|---|---|---|---|
| **R01** | A（B11～B20） | `personal-knowledge-system-minimal`（B11）、`learn-new-field-with-ai-30-days`（B11）、`ai-era-skill-selection-generalist`（B07） | 情境不同造成的差異／不同時期的觀點變化（並存待確認） | 部分可判斷，待後續確認 |
| **R02** | A（B11～B20） | `threads-not-pro`（B13）、`threads-monetize`（B13） | 情境差異（兩種方式並存，視商品與帳號條件判斷） | **作者已確認：情境差異**（不修改原文，未限定具體適用條件） |
| **R03** | A（B11～B20） | `website-speed-seo-checks`（B15） | `[假設算例]`（教學示意） | **已確認**（Phase 2B-5 確認為教學示意，已更新 `B15.md`） |
| **R04** | A（B11～B20） | `seo-self-study-guide`（B16）、`seo-how-seo-works`（B16）、`free-seo-tools`（B16） | 內容重疊（局部）＋ 內容互補（整體定位） | 可確認重疊事實，處置方式待後續決定 |
| **R05** | A（B11～B20） | `content-to-product-knowledge-business`（B19）、`pricing-strategy-value-based-guide`（B19） | 情境不同造成的差異（可能伴隨時期微調） | 部分可判斷，待後續確認 |
| **T01** | B（B01～B10） | `ai-output-quality-check`（B10）對照 `workflows-customer-reply`（B08）、`ai-copywriting-mistakes`／`ai-batch-review-analysis`／`claude-vs-chatgpt-proposal`／`lesson-02`（B10）、`ai-work-start-guide`／`notebooklm-complete-guide-2026`（B11） | 明確表述落差（一刀切禁貼 vs. 去識別化／依公司資安規範） | **作者同意釐清界線**（待後續確認具體規則，暫不修改原文） |
| **T02** | B（B01～B10） | `workflows-market-research`（B08）對照 `lesson-05`（B09）；`lesson-06`（B09）對照 `ai-output-quality-check`（B10）；`resources-prompts`（B08）對照 `lesson-04`（B09） | 情境不同造成的差異（夾雜兩處明確方法分歧） | 可確認三處具體差異，待後續確認是否保留分流 |
| **T03-A** | B（B01～B10） | `lesson-02`（B10）、`claude-vs-chatgpt-proposal`（B10）、`google-ai-pro-vs-free-limits-family-sharing`（B11）、`notebooklm-complete-guide-2026`（B11）、`ai-work-start-guide`（B11） | 不同時期、功能與使用情境的工具分工演進 | **已確認**（保留不同時期工具分工，不強制統一舊文） |
| **T03-B** | B（B01～B10） | `google-ai-pro-vs-free-limits-family-sharing`（B11）、`claude-vs-chatgpt-proposal`（B10）、`notebooklm-complete-guide-2026`（B11）、`ai-work-start-guide`（B11）、`ai-work-team-resources-glossary`（B11） | 產品改名與術語表維護問題（非觀點變化） | **已確認並部分執行**（全站以 `NotebookLM` 為主稱呼並記錄待處理位置；`Skill` 已補入術語表） |
| **T04** | B（B01～B10） | `resources-prompts`（B08）對照 `workflows-customer-reply`／`workflows-content-creation`／`workflows-market-research`（B08）、`workflows-meeting-notes`（B09）、`resources-templates`（B08） | 內容重疊（高度／逐字）＋ 內鏈不對稱 | 可確認實質重疊，維護策略待後續決定 |

---

## 二、A 組：B11～B20 新增 REVIEW（5 項）

### R01｜AI 時代是否需要建立四欄 PKM 知識庫
- **涉及文章 slug**：`personal-knowledge-system-minimal`（B11，2026-04-12 發布／2026-12-02 更新）、`learn-new-field-with-ai-30-days`（B11，2026-12-02／12-03）、`ai-era-skill-selection-generalist`（B07，2026-12-04）
- **問題類型**：情境不同造成的差異／不同時期的觀點變化
- **各文章的不同說法**：
  - `personal-knowledge-system-minimal` 推廣 3 步驟與「4 欄可複用知識卡」，主張累積 5–10 張自己消化過的卡片丟給 AI 放大複利。
  - `learn-new-field-with-ai-30-days` 主張學新領域若已理解會用，不一定需要額外建立知識庫。
  - `ai-era-skill-selection-generalist` 直接質疑每個人都需要花時間整理知識（直接問 AI 或連雲端搜尋更快），僅保留「對知識創作者可能仍有價值」。
- **原文行號與短摘錄**：
  - `personal-knowledge-system-minimal` L74、L102：「這套 4 欄模板是我自己跑最久、維護成本最低的格式」「把同一個主題的 5～10 張 4 欄卡片丟給 AI」
  - `learn-new-field-with-ai-30-days` L21：「如果已經理解並知道怎麼使用，就不一定需要額外建立知識庫。」
  - `ai-era-skill-selection-generalist` L147、L153：「我也不認為每個人都需要花很多時間整理自己的知識。……當然，對知識創作者來說，整理資料可能還是有價值」
- **是否可能是情境／時間／目的不同**：高度可能同時包含**文章目的與對象不同**（知識創作者／長期輸出者 vs. 一般上班族或興趣學習者）以及**時間演進**（2026-04 舊文在 12 月更新仍保留 4 欄卡架構，但 12-04 新文對 AI 直接搜雲端更樂觀）。
- **目前能否判斷**：部分可判斷（三篇在「反對為了管理而管理」上一致，但對 4 欄卡片的必要性有落差）。
- **還需要人工確認什麼**：確認作者目前對 PKM 的站內主線立場是「分眾並存（創作者建卡、一般人免建）」，還是「已逐步淡出 4 欄卡片做法」。

---

### R02｜Threads 賣商品時，個人形象 vs. 商品本身訴求的比重
- **涉及文章 slug**：`threads-not-pro`（B13，2026-12-02／12-03）、`threads-monetize`（B13，2026-11-19／11-30）
- **問題類型**：明確矛盾（原暫列）→ **作者已確認：情境差異**
- **各文章的不同說法**：
  - `threads-not-pro` 區分賣服務與賣商品：賣老闆本人服務可用個人故事，但「賣商品」時個人形象的商業效果可能較弱，須強化商品本身特色與解題價值。
  - `threads-monetize` 則以「人不會對商品動心，人會先對『人』動心」總結銷售原則，並在品牌電商示範中強調主詞是「我」不是「產品」。
- **原文行號與短摘錄**：
  - `threads-not-pro` L94：「如果是要賣商品，個人形象的商業效果可能比較弱，還是要想辦法強化商品本身——讀者為什麼需要這個商品？商品有什麼特色？」
  - `threads-monetize` L103、L110：「人不會對商品動心，人會先對『人』動心，才想支持那個人做的東西。」「共同點都是：主詞是『我』，不是『產品』。」
- **是否可能是情境／時間／目的不同**：兩篇寫作時間僅隔數日，且 `threads-not-pro` L96 直接連向 `threads-monetize`。經作者確認，兩者屬**情境差異**，並不互相排斥。
- **作者確認結果（已更新，2026-12-09）**：**作者已確認：情境差異**（選擇 C：兩種方式都成立，取決於商品和帳號的條件）。
  - 貼文可以透過人的故事、經驗與觀點吸引注意，再帶到商品。
  - 商品銷售也可以以商品特色、功能及解決問題為主。
  - 兩者並不互相排斥，應視商品與帳號條件判斷。
  - 保留兩篇文章原本主張、原文引用及行號；作者尚未提供具體適用條件，不自行推論哪些商品或帳號一定適合哪種方式，亦不修改兩篇原始文章。

---

### R03｜網站測速「4.2 秒救回 1.9 秒」屬於真實個案或綜合教學示意
- **涉及文章 slug**：`website-speed-seo-checks`（B15，2026-05-04／2026-12-02）
- **問題類型**：證據分類不明 → **已確認為 `[假設算例]`（教學示意）**
- **各文章的不同說法**：僅單篇內部問題——小標稱「真實情境舉例」，開頭卻寫「實務上我幫中小品牌健檢 WordPress 或架站平台文章頁時，最常看到的場景就是這樣」，接著給出極精確數字（2.6MB PNG→110KB WebP、5 張截圖、LCP 4.2 秒→1.9 秒、CLS 歸零、不到半小時）。
- **原文行號與短摘錄**：
  - `website-speed-seo-checks` L85–L89：「真實情境舉例：30 分鐘從 4.2 秒紅燈救回 1.9 秒綠燈……最常看到的場景就是這樣……不到半小時，手機版 LCP 直接降到 1.9 秒、CLS 歸零。」
- **是否可能是情境／時間／目的不同**：屬寫作敘事口徑模糊，非跨篇時間或情境差異。
- **目前能否判斷**：**已確認（Phase 2B-5，2026-12-09）**——作者確認 L85–L89「4.2 秒改善到 1.9 秒」屬於**教學示意**（非單一真實客戶專案實測紀錄）。已於 `knowledge-cards/B15.md` 將該段證據分類更新為 `[假設算例]`（教學示意）並保留原文行號與摘錄；原始文章本階段不修改。

---

### R04｜SEO 基礎原理、自學指南與免費工具的內容重疊與分工
- **涉及文章 slug**：`seo-self-study-guide`（B16，2026-10-31）、`seo-how-seo-works`（B16，2026-10-31）、`free-seo-tools`（B16，2026-10-30）
- **問題類型**：內容重疊（局部）＋ 內容互補（整體）
- **各文章的不同說法**：無觀點矛盾，三篇觀點一致；但 `seo-self-study-guide` 與同日發布的 `seo-how-seo-works` 皆以完整章節重複用「圖書館」比喻解釋爬取、索引、排序；且 `seo-self-study-guide` 第五至六節「交給 AI 查原始碼與技術設定」與前一日 `free-seo-tools` 第四節局部重疊。
- **原文行號與短摘錄**：
  - `seo-how-seo-works` L15、L30–L51：「我會用圖書館來理解 SEO……1. 爬取……2. 索引……3. 排序」
  - `seo-self-study-guide` L30–L46：「可以用圖書館來理解這件事……1. 爬取……2. 索引……3. 排序」
  - `free-seo-tools` L105–L118 vs. `seo-self-study-guide` L101–L109：皆主張提供網站原始碼讓 AI 檢查技術與 Sitemap／Canonical 並實測驗證。
- **是否可能是情境／時間／目的不同**：文章目的有區隔（`seo-how-seo-works` 偏機制與 E-E-A-T；`seo-self-study-guide` 偏新手學習路線與 AI 分工；`free-seo-tools` 偏工具盤點與 DR/DA），重疊源於每篇都想讓讀者獨立讀懂基礎原理。
- **目前能否判斷**：可明確判斷屬「局部內容重疊、整體目標互補」，無觀點衝突。
- **還需要人工確認什麼**：決定是否維持各篇獨立可讀（保留重疊），或於後續 SEO 盤點時精簡重複章節改以內鏈導引。

---

### R05｜無知名度新手定價：「市場低標」vs.「對標市場常見價格帶」
- **涉及文章 slug**：`content-to-product-knowledge-business`（B19，2026-10-22）、`pricing-strategy-value-based-guide`（B19，2026-12-02／12-03）
- **問題類型**：情境不同造成的差異（可能伴隨時期微調）
- **各文章的不同說法**：
  - `content-to-product-knowledge-business` 建議沒有足夠案例的新手先以「市場低標」作為參考，服務出超值感後再加服務項目推新價。
  - `pricing-strategy-value-based-guide` 則在 FAQ 提醒沒知名度不一定比同業便宜，低價易吸高價格敏感客群或陷價格戰，建議起步「對標市場常見價格帶（或略低）」。
- **原文行號與短摘錄**：
  - `content-to-product-knowledge-business` L116：「如果你是新人，我會建議先以市場低標作為參考，因為你目前可能還沒有足夠的服務經驗、案例與客戶回饋」
  - `pricing-strategy-value-based-guide` L17、L73：「沒有品牌知名度時，商品定價一定要比同業便宜嗎？不一定。低價雖然能降低部分嘗試門檻，但也容易吸引高價格敏感客群……起步期可以先對標市場常見價格帶」「可以考慮與市場常見價格相近或略低」
- **是否可能是情境／時間／目的不同**：高度可能來自**標的物與情境不同**（前者針對 0 案例新人接第一位一對一知識服務客戶；後者針對一般產品與數位商品長期定價結構），也與時間先後（10 月→12 月）有關。
- **目前能否判斷**：部分可判斷（兩篇皆同意起步不可直衝高價、須靠市場回饋調整），但「低標」與「常見價格帶」的用詞差異容易讓讀者混淆。
- **還需要人工確認什麼**：確認是否以「個人首次服務接案（可採市場低標破蛋）vs. 正式公開商品定價（對標常見價格帶）」作為兩篇的適用邊界。

---

## 三、B 組：B01～B10 既有追蹤線索核對（4 項）

### T01｜AI 工具使用時的資料隱私與去識別化界線
- **涉及文章 slug**：`ai-output-quality-check`（B10，2026-12-02／12-03）、`ai-work-team-workflows-customer-reply`（B08，11-24／11-30）、`ai-work-team-resources-prompts`（B08，11-24）、`ai-work-team-workflows-meeting-notes`（B09，11-24／12-01）、`ai-copywriting-mistakes`（B10，04-19／11-27）、`ai-batch-review-analysis`（B10，10-06／11-27）、`claude-vs-chatgpt-proposal`（B10，04-20／11-27）、`ai-work-team-lesson-02`（B10，10-10）、`ai-work-start-guide`（B11，12-02／12-03）、`notebooklm-complete-guide-2026`（B11，04-23／11-27）
- **問題類型**：明確表述落差（一刀切禁貼 vs. 去識別化／依公司資安規範）
- **各文章的不同說法**：
  - **最嚴格一刀切**：`ai-output-quality-check` 明言「公司機密和客戶資料，全部不能貼給 AI」，不花時間區分敏感程度。
  - **去識別化後可使用**：`workflows-customer-reply`、`ai-copywriting-mistakes`、`ai-batch-review-analysis`、`claude-vs-chatgpt-proposal`、`resources-prompts` 允許在移除姓名／電話／Email／地址／訂單編號或脫敏後交給 AI 處理（惟 `workflows-meeting-notes` L148 仍列出人事／薪資／高機密會議絕對不上傳）。
  - **依公司資安政策把關**：`ai-work-team-lesson-02`、`ai-work-start-guide`、`notebooklm-complete-guide-2026` 主張先依公司允許的工具與資料規範判斷，不確定則不上傳或去識別化。
- **原文行號與短摘錄**：
  - `ai-output-quality-check` L50：「我的原則很簡單：公司機密和客戶資料，全部不能貼給 AI。不需要花時間區分哪些資料比較敏感」
  - `ai-work-team-workflows-customer-reply` L22：「貼進 AI 前務必先移除客戶真實姓名、電話、Email、地址與訂單明細等個資，改用案件編號與代號整理」
  - `ai-work-start-guide` L109：「若涉及公司機密、客戶個資、財務資訊或對外承諾，也要先確認公司允許使用的工具與資料規範」
- **是否可能是情境／時間／目的不同**：與文章目的有關（`ai-output-quality-check` 寫個人最保守的零失誤紅線；客服／文案／評論實作篇須處理真實顧客語言而採去識別化），但 `ai-output-quality-check` 與 `ai-work-start-guide` 同日發布（2026-12-02）卻採不同口徑。
- **目前能否判斷**：可確認存在實際表述落差；全站並無統一的「可否去識別化」界線定義。
- **還需要人工確認什麼**：確認全站對外建議的統一資安口徑——是「機密一律不貼，一般顧客文字去識別化後可貼」，還是「全面禁止任何與客戶相關的文字進入外部 AI」。
- **Phase 2B-5 作者確認結果（2026-12-09）**：**作者同意調整原本的說明方式，讓資料使用界線更清楚**。後續釐清方向須明確區分四類概念：**公司機密**、**個人資料**、**去識別化資料**，以及**公司內部規範**；注意不可直接將「去識別化」等同於「一定可以使用」。本階段不自行替作者制定尚未確認的具體規則，相關文章原文暫不修改。

---

### T02｜AI 工作流程、交接格式、背景長度與品質驗證方式的差異
- **涉及文章 slug**：`ai-work-team-workflows-market-research`（B08，11-24／11-30）對照 `ai-work-team-lesson-05`（B09，10-16）；`ai-work-team-lesson-06`（B09，10-19）對照 `ai-output-quality-check`（B10，12-02）；`ai-work-team-resources-prompts`（B08，11-24）對照 `ai-work-team-lesson-04`（B09，10-14）
- **問題類型**：情境不同造成的差異（含三處具體方法分歧）
- **各文章的不同說法**：
  1. **跨 AI 交接格式**：`workflows-market-research` 主張研究員→分析師→簡報企劃固定傳「七欄位摘要」；`lesson-05` 明確反對硬套「七個欄位或某個固定格式」，改由原 AI 依任務自判。
  2. **是否讓 AI 自檢**：`lesson-06` 表示初次驗收「也可以請 AI 協助檢查，再由自己確認重要的結果」；`ai-output-quality-check` 則說產出達標但有局部錯誤時「不會再要求 AI 自己檢查一次」，直接自己改。
  3. **個人背景說明書長度**：`resources-prompts` 建議整理成「1–2 頁背景文件」；`lesson-04` 則主張「沒有固定頁數，與其為了控制在一兩頁而刪掉重要資訊，不如先完整整理」再拆精簡版。
- **原文行號與短摘錄**：
  - `ai-work-team-workflows-market-research` L98：「固定只傳七欄：工作任務、已完成項目、核心發現、來源清單、反例與風險、尚未確認資訊、需要下一位完成的事。」 vs. `ai-work-team-lesson-05` L69：「我不會要求 AI 一定要按照七個欄位或某個固定格式整理。」
  - `ai-work-team-lesson-06` L38：「也可以請 AI 協助檢查，再由自己確認重要的結果。」 vs. `ai-output-quality-check` L68：「我就會自己檢查、修改；我不會再要求 AI 自己檢查一次」
  - `ai-work-team-resources-prompts` L148：「透過訪談整理成 1–2 頁背景文件」 vs. `ai-work-team-lesson-04` L204：「沒有固定頁數……與其為了控制在一兩頁而刪掉重要資訊，不如先完整整理」
- **是否可能是情境／時間／目的不同**：高度可能源自**兩組文章體例不同**——10 月中旬的 `lesson-03`～`06` 是作者個人彈性實戰做法，11 月下旬的 `workflows-*` 與 `resources-prompts` 是給新手可直接套用的結構化公版模板；另外「局部錯誤直接自己改」vs.「初次驗收請 AI 協助檢查」亦屬不同檢查階段。
- **目前能否判斷**：可確認三處具體差異，且高度符合「個人彈性實務 vs. 標準化模板」的分流。
- **還需要人工確認什麼**：確認這三處差異是否屬於刻意保留的「個人彈性法 vs. 新手公版模板」分流，或有其中一方已成為作者現行偏好。

---

### T03-A｜不同文章在不同時期對 AI 工具定位的描述變化
- **涉及文章 slug**：`ai-work-team-lesson-02`（B10，2026-10-10）、`claude-vs-chatgpt-proposal`（B10，04-20／11-27）、`google-ai-pro-vs-free-limits-family-sharing`（B11，11-27／11-28）、`notebooklm-complete-guide-2026`（B11，04-23／11-27）、`ai-work-start-guide`（B11，12-02／12-03）
- **問題類型**：不同時期、功能與使用情境的工具分工紀錄（非觀點矛盾）
- **各文章的不同說法**：
  - **Claude 定位演進**：10 月 `lesson-02` 將 Claude 主列「程式開發」、ChatGPT 主列通用與創意視覺；11 月底更新的 `claude-vs-chatgpt-proposal` 與 `notebooklm-complete-guide-2026` 強化 Claude 在「長篇撰寫介面、整合型專案與長對話上下文延續」的定位。
  - **Google 生態與新工具加入**：11 月底 `google-ai-pro` 與 12 月 `ai-work-start-guide` 新增 **Google Antigravity** 專案協作與 **Skills（原 Gems）**。
- **原文行號與短摘錄**：
  - `ai-work-team-lesson-02` L38、L43：「Claude｜程式開發」「這張表是我目前的使用經驗，不是每個工具永遠固定的能力排名。」
  - `claude-vs-chatgpt-proposal` L47、L50：「Claude 的長篇撰寫介面與架構呈現較順手」「在整合型專案上也有優勢」
  - `google-ai-pro-vs-free-limits-family-sharing` L101：「Google Antigravity 的價值尤其重要」
- **Phase 2B-5 作者確認結果（2026-12-09）**：**已確認**——作者同意保留不同時期的工具分工，將各篇描述視為不同時期、功能演進與使用情境下的紀錄，不強制統一舊文章分工，不修改相關文章。

---

### T03-B｜NotebookLM／Gemini Notebook 命名與 Skill 術語表維護問題
- **涉及文章 slug**：`google-ai-pro-vs-free-limits-family-sharing`（B11，11-27／11-28）、`claude-vs-chatgpt-proposal`（B10，11-27）、`notebooklm-complete-guide-2026`（B11，11-27）、`ai-work-start-guide`（B11，12-02／12-03）、`ai-work-team-resources-glossary`（B11，11-24）
- **問題類型**：產品改名與站內術語維護問題（非觀點變化）
- **原文行號與短摘錄**：
  - `google-ai-pro-vs-free-limits-family-sharing` L19、L27、L68、L87、L97、L124、L140、L151、L163：「Gemini Notebook（原 NotebookLM）」「Gems 轉換為技能（Skills）」
  - `claude-vs-chatgpt-proposal` L100：「Gemini Notebook（原 NotebookLM）」
  - `notebooklm-complete-guide-2026` 全文皆使用 `NotebookLM`（與其他 5 篇提及此工具的文章一致）。
  - `ai-work-start-guide` L25、L28、L115、L117 使用 `Skill`，但 `ai-work-team-resources-glossary` 原未收錄。
- **Phase 2B-5 作者確認結果與執行狀態（2026-12-09）**：
  1. **全站以 `NotebookLM` 作為主要稱呼**（本階段不批次修改文章，僅盤點並記錄日後待處理位置）：
     - `src/content/blog/google-ai-pro-vs-free-limits-family-sharing.md`：共 11 處出現 `Gemini Notebook`（L19、L23、L30、L40、L68、L87、L97、L124、L140、L151、L163），其中 L40 為官方說明頁標題（`Learn about Gemini Notebook's plans`）屬官方歷史／方案原名應保留；其餘正文與表格日後調整時宜改以 `NotebookLM` 為主稱呼，必要處再標註當時官方方案名稱 `Gemini Notebook`。
     - `src/content/blog/claude-vs-chatgpt-proposal.md`：L100（官方方案對照表出現 `Gemini Notebook（原 NotebookLM）`，日後可改為 `NotebookLM（官方方案頁曾稱 Gemini Notebook）` 或保留官方方案括註以區分）。
     - 其餘 5 篇提及之文章（`notebooklm-complete-guide-2026`、`ai-batch-review-analysis`、`personal-knowledge-system-minimal`、`seo-keywords`、`ai-work-team-workflows-market-research`）及術語表（`ai-work-team-resources-glossary` 未出現）皆已使用 `NotebookLM` 或無衝突，不需調整。
  2. **`Skill` 詞條已補入術語表**：已於 `src/content/blog/ai-work-team-resources-glossary.md`「03｜角色與自動化」新增 `Skill 技能` 詞條，並明確區分 Prompt、工作流程與 Agent（同步更新名詞總數 15 → 16）。

---

### T04｜提示詞庫、流程模板與場景工作流之間的內容重疊與內鏈不對稱
- **涉及文章 slug**：`ai-work-team-resources-prompts`（B08，11-24）、`ai-work-team-resources-templates`（B08，10-20）、`ai-work-team-workflows-customer-reply`（B08，11-24／11-30）、`ai-work-team-workflows-content-creation`（B08，11-24／11-30）、`ai-work-team-workflows-market-research`（B08，11-24／11-30）、`ai-work-team-workflows-meeting-notes`（B09，11-24／12-01）
- **問題類型**：內容重疊 ＋ 內容互補（工具彙整庫 vs. 場景教學文）
- **各文章的不同說法**：觀點與防幻覺規則完全一致，但存在大量實質 Prompt 重疊與不對稱連結：
  - **幾近逐字相同**：`resources-prompts` 的「客戶詢問回覆助理」（L192–L215）與 `workflows-customer-reply` 核心 Prompt（L61–L85）僅兩處微小字眼差異；`resources-prompts` 的「會議記錄與行動追蹤助理」（L229–L252）與 `workflows-meeting-notes` 核心 Prompt（L74–L97）結構與規則高度一致。
  - **高重疊改寫**：`resources-prompts` 的「AI 研究員」「訪談摘要整理員」「圖片需求單設計師」「社群貼文編輯」分別與 `workflows-market-research`、`workflows-content-creation` 的對應模板高度重疊。
  - **內鏈不對稱**：`resources-prompts` 文末連向全部 4 篇 `workflows-*`（L411–L414），但 4 篇 `workflows-*` 皆未連回 `resources-prompts`。
- **原文行號與短摘錄**：
  - `ai-work-team-resources-prompts` L27：「本頁收錄的是日常可直接拿來處理單一工作任務的指令……如果你要找的是『建立與管理 AI 工作系統』的流程提示詞……請直接看 AI 工作流程模板下載」
  - `ai-work-team-resources-prompts` L194 vs. `ai-work-team-workflows-customer-reply` L64：兩處皆為逐字相同之「你的工作不是替我決定價格、折扣、交期或合約條件，而是把詢問整理成一份可以審核的回覆草稿。」
- **是否可能是情境／時間／目的不同**：屬**刻意設計的「總表範本庫 vs. 單一場景深度教學」雙層入口**（前者方便一次複製，後者附流程步驟、SVG、QA 與風險邊界），並非觀點衝突。
- **目前能否判斷**：可明確判斷為「結構性重疊＋入口互補」，風險僅在日後修改單一 Prompt 時容易出現兩處版本不同步，以及 SEO 內鏈未雙向連回。
- **還需要人工確認什麼**：確認是否維持「總表庫＋場景文並存」的雙入口設計；若維持並存，未來改版是否要以其中一邊為主檔並補齊雙向內鏈。
