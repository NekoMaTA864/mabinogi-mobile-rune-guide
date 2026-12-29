# 資料結構與改版維護規範（DATA_SCHEMA）

本文件說明《瑪奇 Mobile》純靜態工具站的公開資料檔案、欄位不變量與改版前必跑驗證，方便後續新增職業（如騎士實裝）、S2 賽季符文與新團本時降低人為漏填與回歸風險。

> **隱私紅線**：本公開 repo 禁止放入任何個人角色資料、截圖、MMH 原始狀態或私人快照（`角色進度/`、`design/`、`s1-rune-name-checklist.md` 不得提交）。

## 1. 靜態資料檔案一覽

| 檔案 | 全域變數 / 介面 | 用途與結構重點 | 必填檢查 |
| --- | --- | --- | --- |
| `runes.js` | `runeInfo`、`runes`、`runesEarly`、`runeAliases`、`s1Runewords`、`s1StageDiffs` | S1 八星符文主資料庫（280 顆）、21 職季末／開季 4 槽 × 3 階推薦表、搜尋別名與飾品符文之語 | 所有推薦表與 `CLASS_BUILD_DATA` 引用之 key 必須存在於 `runeInfo`；`runes` 與 `runesEarly` 須含相同 21 職；`runeAliases` 不可含自身 `zh` |
| `data/runes-s0.js` | `s0RuneInfo`、`s0Runes` | S0 六星白星圖鑑與 19 職配裝（騎士／暗黑術士在 S0 為 `null`） | 每顆須有 `zh`、`slot`、`effect` |
| `data/class-guides.js` | `CLASS_GUIDES` | 21 職養成頁（寶石標籤 8×2、附魔、技能綁定與銘文） | 必須覆蓋 21 職且附魔／徽章欄位齊全 |
| `data/class-builds.js` | `CLASS_BUILD_DATA` | 21 職 × 開季／季末共 158 組飾品流派 | 每組 `keys` 必須恰好 3 顆且屬於該職的「飾品」符文 |
| `data/s1-systems.js` | `S1_SYSTEM_GUIDES` | S1 核心系統指南（記憶刻印、合成、深淵魔石、轉職、寵物、聖騎士／超越／大師徽章） | 保留各主題物件鍵名 |
| `data/dungeons.js` | `DUNGEON_GUIDES` | 深淵、團本與巴里 3 處懶人包 | 保留既定 `id` 供 Hash 導頁與搜尋 |
| `data/schedule.js` | `SCHEDULE_CONFIG` | 台北時間固定排程、紫洞週期基準與回報站 | `resetHour`、`cycleMins`、`durationMins`、`preAlertMins` 等須為有限數值；`defaultAnchorIso` 須可 `Date.parse` |
| `data/barter.js` | `BARTER_DATA` | 每週物資商店與換物資料 | 每筆須有 `get`、`give`、`npc`；若有 `dailyLimit` 須為非負有限數值 |
| `data/roadmap.js` | `ROADMAP_MILESTONES` | 台韓版本未來視時間軸 | 依時間序維護 |
| `data/tools-catalog.js` | `COMMUNITY_TOOLS` | 社群工具箱分類連結 | 僅收錄公開可存取連結 |

## 2. 台服／韓服與賽季規則

- `runeInfo[key].status`：台服已實裝並對照遊戲內圖鑑之名稱標記 `"台服正式名"`；未開放前瞻項不可寫入台服已實裝 20 職的 `runesEarly` 推薦表。
- `catalogOnly: true`：代表目前僅收錄圖鑑反查、未進入早期／後期 T0～T2 推薦格。
- 新增或更名職業時，須同步更新 `modules/rune-center.js` 的 `normalizeJobNames` 以保留舊網址相容。

## 3. 靜態資源版號規則

- `index.html` 中所有本地 `.js`／`.css` 必須使用完全一致的 `?v=YYYYMMDD-NN` 查詢參數（目前共 26 個版號化資源）。
- 每次發版更新 `?v=` 時，必須同步修改 `sw.js` 的 `APP_VERSION`、`index.html` 內聯腳本之 `APP_VERSION`／頁尾版本文字，以及外層 `screenshots/_tools/verify.py` 的 `EXPECTED_ASSET_VERSION`（`tests/public-compat.cjs` 會自動攔截版號不一致）。

## 4. 向後相容不變量

- **`LocalBuilds` 存檔（`mabinogi-mobile-rune-guide:profiles:v1`）**：維持支援 `version: 1`（自動補空白 `reserve`）與 `version: 2`。`record.values` 鍵集合固定（不可任意增減），新功能中繼資料一律另存獨立 key（如 `profiles-meta:v1`、`profiles-undo:v1`、`profiles-history:v1`）。
- **分享連結**：支援舊式明文 Hash（如 `#魔法師`、`#tab=runes&mode=builder&...`）與精簡短碼 `#b=1.<base64url>`（僅收錄公開白名單欄位，壞碼不得洗掉目前試配草稿）。
- **排程測試 Hook**：`modules/timer-board.js` 末尾必須保留 `  return { init, start, stop };` 整行字面量（供 `verify-weekly.cjs` 掛載驗證）；`modules/build-checker.js` 保留 `  function armorChecks(` 簽章（供 `verify-armor.cjs` 掛載驗證）。

## 5. 發布前驗證清單

```bash
# 1. Repo 內零依賴相容性與 Schema 驗證（GitHub Actions CI 亦執行此指令）
node tests/public-compat.cjs

# 2. 外層完整靜態稽核（如在完整工作區執行）
python -X utf8 screenshots/_tools/verify.py

# 3. 瀏覽器端到端與雙主題響應式回歸
node screenshots/_tools/verify-r26.cjs
node screenshots/_tools/verify-r24-r25.cjs
node screenshots/_tools/verify-r22-r23.cjs
node screenshots/_tools/verify-personal.cjs
node screenshots/_tools/verify-reserve.cjs
node screenshots/_tools/verify-decisions.cjs
```
