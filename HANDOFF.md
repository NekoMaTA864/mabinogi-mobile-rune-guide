# 交接說明｜瑪奇 Mobile 多功能工具站

最新更新日期：2026-12-07。快取版號 `?v=20261207-45`（19/19 JS/CSS 靜態資產＋手繪 A-5 貓又去背圖檔／自適應 `favicon.svg`／浮世繪水墨浪花同步）；外層共用驗證腳本為 `screenshots/_tools/verify.py`（Exit 0），本機保留未追蹤之 `s1-rune-name-checklist.md`。

## 入口與檔案結構

- [線上工具站](https://nekomata864.github.io/mabinogi-mobile-rune-guide/) · [GitHub 專案](https://github.com/NekoMaTA864/mabinogi-mobile-rune-guide)
- Windows 工作目錄：`C:\Users\porsh\Desktop\桌面\agent\projects\mabinogi-mobile-rune-guide`
- 共用知識與審查目錄：`agent/shared/tasks/mabinogi-mobile-rune-guide/`（含 `網站功能與資料審查.md`、`符文與配裝查證紀錄.md`、`全21職技能標籤與寶石刻印基準.md`、`職業養成指南精簡與升級規範.md`、`副本與團本機制查證紀錄.md` 與 `社群配裝資料/`）
- 七大主分頁：
  1. `即時排程`（首頁，台北時間、不祥結界、野王與愛麗莎紫洞預測／校準）
  2. `符文中心`（S1 280 顆開季／季末兩段切換＋S0 110 顆、10 格試配檢核［支援隱藏有缺陷、點空槽跳圖鑑篩部位、圖鑑一鍵加入試配與分職記憶飾品］、反查圖鑑［支援隱藏有缺陷］、16 組符文之語）
  3. `職業養成`（全 21 職精簡六卡：無 `#` 雙段式寶石標籤膠囊、分列實戰循環＋攻略直達、四部位刻印重設、台服 16 卷附魔、Lv.5～85 全 17 張等級卡、進階可選項；6 職附巴哈 S1 玩家心得折疊區；另有 S1 核心系統攻略子分頁）
  4. `副本機制`（2×2 分類卡多選點擊展開：深淵 S1 巴里 3 區、現行團本 2 篇、深淵 S0 瑪斯 3 區封存、韓服前瞻塔巴勒塔斯，共 9 篇；預設不展開、支援同時點選多副本對照、`#tab=dungeons&id=...` / `&ids=...` 與一鍵複製講解懶人包）
  5. `物資與計算`（29 條以物易物、星光稜晶計算機、德卡拍賣反算）
  6. `版本未來視`（台韓改版時間軸含 12/2 巴里深淵開放與開荒捷徑、12/16 暗黑術士預告與首發原片、騎士前瞻與時裝未來視）
  7. `社群工具箱`（21 站中文／韓服工具與 3＋3 熱門特色直達，含飯飯的魔法小屋台服 S1 流派與自由配裝）
- 模組與資料清單：
  - `index.html`、`styles.css`
  - `runes.js`（S1 280 顆、開季／季末兩套 21 職表、`s1StageDiffs`、別名與 16 組符文之語）、`data/runes-s0.js`（S0 110 顆、19 職）
  - `data/class-guides.js`（全 21 職 S1 Lv.85 六大養成模組、17 張等級卡、分列實戰循環與 6 職巴哈 S1 心得）
  - `data/s1-systems.js`（聖騎士變身＆5 格聖物、8★ 超越＆記憶刻印、職業大師徽章＆精靈痕跡／秘藥）
  - `data/dungeons.js`（深淵與團本機制懶人包 9 篇：巴里 3 區、格里斯貝恩、白魅魔、塔巴勒塔斯前瞻、S0 瑪斯 3 區封存）
  - `data/schedule.js`、`data/barter.js`、`data/roadmap.js`、`data/tools-catalog.js`
  - `modules/timer-board.js`、`modules/rune-center.js`、`modules/class-guide.js`、`modules/dungeon-guide.js`、`modules/build-checker.js`、`modules/barter-finder.js`、`modules/calculators.js`、`modules/roadmap-view.js`、`modules/toolbox.js`

## 剩餘待辦（需實機畫面或使用者拍板）

- **12/2 維護後實機複核**：愛麗莎紫洞維護後基準已更新為 `2026-12-02T14:29:30+08:00`（±1 分，待需要時微調至秒）；星光稜晶 S 晉階異常已於 12/2 維護公告修正，第 7 階（完整的星光稜晶）現時能否製作仍待實機確認。
- **12/16 暗黑術士實裝複核**：實裝後以台服技能卡核對 3 技標籤、1／4 技速度吃法與 6 技是否解除憑依層數。
- **台服實機截圖補證**：改造後技能卡（大劍旋轉+／反擊+、修道士業火+等）、NEXON NOW 刻印原表最底端「徽章」表格與 8★ 完整階數、以及 4 筆以物易物（佛格斯鐵礦石、瓦爾特皮革、凱琳麵包、迪恩高級羊毛）的投入／產出／限購實機畫面。
- **Phase 5B 原創站徽與和紙水墨×浮世繪視覺（2026-12-07 上線 `?v=20261207-45`）**：以手繪精簡毛筆雙尾貓又 **A-5** 精準去背製作 `assets/nekomata-a5.png`、`assets/nekomata-a5-icon.png` 與深淺分頁自適應 `favicon.svg`；全站美術切換為日本傳統「和紙水墨 × 浮世繪（墨黒／藍染／水浅葱 `#85c9dc`／朱印紅／金箔／松葉綠）」雙主題，頁首加入 A-5 毛筆紋章與朱印「貓又」小印章，底層背景由右上 A-5 貓又與左下浮世繪墨浪（`assets/ukiyoe-wave-bg.svg`）呼應，並乾淨移除舊版頁尾五色圓點膠囊。待使用者審視定案或微調。
