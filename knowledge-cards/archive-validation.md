# Phase 2B-3：B01～B20 知識卡歸檔與完整性驗證報告

> 驗證日期：2026-12-09  
> 歸檔目錄：`knowledge-cards/B01.md` ～ `knowledge-cards/B20.md`  
> 比對基準：`data/knowledge-index.json`（76 篇已發布文章）與 `reading-plan-76-articles.md`（20 批次清單）

---

## 一、B01～B10 集中歸檔紀錄

- **來源目錄**：`/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/0f3aa364-f3e7-4817-a17b-0e6cde3d3d85/knowledge-cards-B01.md` ～ `knowledge-cards-B10.md`（10 份檔案全數可讀，原暫存檔完整保留未刪除）。
- **歸檔方式**：使用 `cp` 逐檔複製至 `knowledge-cards/B01.md` ～ `knowledge-cards/B10.md`，未重新生成、未修改內容、未覆蓋 `B11.md` ～ `B20.md`。
- **位元組一致驗證**：10/10 檔案通過 `cmp -s` 位元組完全比對（`COPY_AND_CMP_OK=10`）。

---

## 二、B01～B20 完整性驗證總表（76 篇）

| 批次 | 檔案 | 計畫篇數 | 實測卡片數 | 缺漏 | 重複／多餘 | 欄位架構 | 原文行號引用數（`L\d+`） | 原文引號數（`「…」`） |
|---|---|---:|---:|---:|---:|---|---:|---:|
| B01 | `knowledge-cards/B01.md` | 5 | 5 | 0 | 0 | **7 欄（試行版）** | 287 | 94 |
| B02 | `knowledge-cards/B02.md` | 2 | 2 | 0 | 0 | 10 欄（核准版） | 193 | 71 |
| B03 | `knowledge-cards/B03.md` | 1 | 1 | 0 | 0 | 10 欄（核准版） | 134 | 48 |
| B04 | `knowledge-cards/B04.md` | 1 | 1 | 0 | 0 | 10 欄（核准版） | 160 | 60 |
| B05 | `knowledge-cards/B05.md` | 1 | 1 | 0 | 0 | 10 欄（核准版） | 163 | 69 |
| B06 | `knowledge-cards/B06.md` | 5 | 5 | 0 | 0 | 10 欄（核准版） | 349 | 118 |
| B07 | `knowledge-cards/B07.md` | 2 | 2 | 0 | 0 | 10 欄（核准版） | 275 | 95 |
| B08 | `knowledge-cards/B08.md` | 5 | 5 | 0 | 0 | 10 欄（核准版） | 503 | 123 |
| B09 | `knowledge-cards/B09.md` | 5 | 5 | 0 | 0 | 10 欄（核准版） | 421 | 126 |
| B10 | `knowledge-cards/B10.md` | 6 | 6 | 0 | 0 | 10 欄（核准版） | 488 | 115 |
| B11 | `knowledge-cards/B11.md` | 6 | 6 | 0 | 0 | 10 欄（核准版） | 334 | 68 |
| B12 | `knowledge-cards/B12.md` | 6 | 6 | 0 | 0 | 10 欄（核准版） | 326 | 52 |
| B13 | `knowledge-cards/B13.md` | 5 | 5 | 0 | 0 | 10 欄（核准版） | 293 | 71 |
| B14 | `knowledge-cards/B14.md` | 1 | 1 | 0 | 0 | 10 欄（核准版） | 64 | 14 |
| B15 | `knowledge-cards/B15.md` | 6 | 6 | 0 | 0 | 10 欄（核准版） | 310 | 65 |
| B16 | `knowledge-cards/B16.md` | 6 | 6 | 0 | 0 | 10 欄（核准版） | 303 | 51 |
| B17 | `knowledge-cards/B17.md` | 1 | 1 | 0 | 0 | 10 欄（核准版） | 60 | 15 |
| B18 | `knowledge-cards/B18.md` | 5 | 5 | 0 | 0 | 10 欄（核准版） | 248 | 49 |
| B19 | `knowledge-cards/B19.md` | 5 | 5 | 0 | 0 | 10 欄（核准版） | 278 | 52 |
| B20 | `knowledge-cards/B20.md` | 2 | 2 | 0 | 0 | 10 欄（核准版） | 126 | 25 |
| **合計** | **20 個批次檔** | **76** | **76** | **0** | **0** | **71 篇 10 欄／5 篇 7 欄** | **5,315** | **1,395** |

---

## 三、驗證方式與發現之格式差異（僅記錄，不改寫原檔）

1. **驗證方式**：以 Node.js 唯讀比對 `data/knowledge-index.json`、`reading-plan-76-articles.md` 與 `knowledge-cards/B01.md` ～ `B20.md` 內每張卡片標題之 `slug`，逐一核對是否 1 對 1 完整覆蓋、無跨批重複、且保留原文行號與短摘錄。
2. **整體結論**：
   - `indexSlugs = 76`、`totalCards = 76`、`uniqueSeen = 76`、`missing = 0`、`duplicates = 0`。
   - 76 張知識卡皆具備對應文章 `slug`、原文行號標記與引文摘錄。
3. **記錄之既有版本差異（依規定不擅自改寫既有知識卡）**：
   - **B01（5 篇）為早期 7 欄試行版**：`B01.md` 產出於模板定案前，包含 1～7 欄（核心問題、作者的主要判斷、經驗與證據、適用條件、尚未回答的問題、與其他文章的可能關聯、原文依據），尚未納入 B02 起新增的 8～10 欄（標題承諾與正文涵蓋程度、文章類型與寫作定位、文章中明確表達的原則與取捨）。
   - **B02～B10 與 B11～B20 的 Markdown 排版差異**：B02～B10（28 篇）以 `#### 1.` ～ `#### 10.` 標題列出 10 欄；B11～B20（43 篇）以編號清單 `1. **...**` ～ `10. **...**` 列出相同 10 欄。兩者欄位語意一致，皆完整保留 10 欄架構與證據分類標記。
