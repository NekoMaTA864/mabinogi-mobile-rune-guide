// 台韓版本改版時間軸、未開放新職業預覽與時裝未來視入口
// 嚴格區分「台服已實裝」與「韓服實績推估（未來視）」，時間點與內容依官方公告與巴哈社群核對。

const ROADMAP_MILESTONES = [
  {
    id: "tw-launch",
    menuLabel: "07/22 台服正式開服",
    status: "released",
    statusLabel: "台服已實裝",
    twDate: "2026/07/22",
    krRef: "韓服 2025/03–04 整合",
    title: "台服正式開服（含 5 大初始系列＋盜賊系列）",
    highlights: [
      "開服即同步包含戰士、弓手、魔法師、治癒師、吟遊詩人與盜賊共 6 大系列。",
      "白星 6★ 傳說符文體系（S0），等級上限 65。"
    ]
  },
  {
    id: "tw-lightning",
    menuLabel: "09/09 電擊術士與寶石改版",
    status: "released",
    statusLabel: "台服已實裝",
    twDate: "2026/09/09",
    krRef: "韓服 2025/06（電擊術士）",
    title: "曠野的閃光：電擊術士實裝與寶石鍊金術簡化",
    highlights: [
      "魔法師系列第 4 轉職「電擊術士」登場。",
      "寶石鍊金術大幅簡化：刪除繁瑣中間公式，支援單色寶石＋黑曜石＋鑽石直合「粗糙的星光稜晶 S」。"
    ]
  },
  {
    id: "tw-s1",
    menuLabel: "11/25 S1 聖騎士",
    status: "released",
    statusLabel: "台服已實裝",
    twDate: "2026/11/25",
    krRef: "韓服 2025/09/25（S1 開季）",
    title: "Season 1「光之神話！聖騎士」大型改版",
    highlights: [
      "等級上限提升至 85，開放主線第 3 章、聖騎士變身、職業大師徽章與新主城艾明馬夏。",
      "開放秘術地下城，導入黃星 2★～8★ 傳說／神話符文（270 顆台服實機已核對）、覺醒／缺陷機制、記憶刻印與 8★ 飾品符文之語。",
      "註：巴里深淵已於 12/2 開放、暗黑術士已於 12/16 開放；塔巴勒塔斯團本、超越刻印與團本唯一防具（蒼白閃光／搖曳之火）為後續版本。"
    ],
    links: [{ label: "台服 S1 更新日誌 ↗", url: "https://tw.nexon.com/mabinogimobile/home/news/update/3586805" }]
  },
  {
    id: "tw-bari-abyss",
    menuLabel: "12/02 巴里深淵",
    status: "released",
    statusLabel: "台服已實裝",
    twDate: "2026/12/02 06:00",
    krRef: "韓服 2025/10/02（開季 +1 週）",
    title: "巴里深淵正式開放＆星光稜晶 S 晉階修正",
    highlights: [
      "開放地下大空洞、混沌神殿、復活祭壇三張新深淵地圖（入門／困難／非常困難），同步結束瑪斯深淵；重複通關機率掉落「內弗隆雕像箱」。",
      "12/2 維護已修正星光稜晶 S 晉階異常（玩家實機確認「星光稜晶 S」已可正常製作），愛心幣商店原深淵化石袋改售「粗糙的星光稜晶」。",
      "三王開荒重點：留意同色球處理、異空間互動機制與回場拆水晶節奏（韓服首日素材供開荒對照，實際數值依台服體驗為準）。"
    ],
    links: [
      { label: "台服巴里開放公告 ↗", url: "https://erinn.tw/notices/3582716" },
      { label: "站內｜巴里三區機制速查", url: "#tab=dungeons&ids=bari-cavern,bari-temple,bari-altar" }
    ]
  },
  {
    id: "future-dark-warlock",
    menuLabel: "12/16 暗黑術士",
    status: "current",
    statusLabel: "目前版本",
    twDate: "2026/12/16（已實裝）",
    krRef: "韓服 2025/10/16（開季 +3 週）",
    title: "新轉職：暗黑術士（治癒師系列第 4 職）＆熟練連結／寵物裝備實裝",
    highlights: [
      "台服 2026/12/16 實裝暗黑術士（治癒師系列，使用儀式短劍，靠侵蝕與附身輸出），同步開放熟練連結、副武器與寵物裝備。",
      "巴里深淵首期排名另於 2026/12/21 06:00 開跑，至 2027/1/18 06:00 截止（台灣時間）。地下大空洞、混沌神殿、復活祭壇的地獄 1～5 納入排名。各職業前 10 名的排名椅自 1/19 07:00 起陸續寄至信箱。",
      "全 8 顆 8★ 飾品（束縛+、墮落+、狂氣+、地獄+、祭司長+、深淵+、榨取+、節制+）已完成台服實機圖鑑核對；主流分流為「束縛+＋墮落+＋狂氣+（常駐附身）」與「束縛+＋地獄+＋祭司長+（開荒順手）」。重做版節制+（1 技）搭毀滅的預言可作純單王 T1 替換，對群／開荒優先用束縛+。"
    ],
    links: [
      { label: "台服官方｜S1 暗黑術士專頁 ↗", url: "https://tw.nexon.com/mabinogimobile/20261125s1/" },
      { label: "台服官方｜12/16 更新日誌與深淵排名 ↗", url: "https://tw.nexon.com/mabinogimobile/home/news/update/3605271" },
      { label: "台服維護紀錄｜首期排名與發獎時間 ↗", url: "https://mabinogimobile.nipponhashi.com/patches/" },
      { label: "首發技能機制（Ggyu 1:31）↗", url: "https://www.youtube.com/watch?v=bwX8tcvy01U&t=91s" },
      { label: "滿層絕招示範（Ggyu 8:26）↗", url: "https://www.youtube.com/watch?v=bwX8tcvy01U&t=506s" },
      { label: "韓服 10/27 技能實測模板 ↗", url: "https://mabinogimobile.nexon.com/Community/Tip/3199019" }
    ]
  },
  {
    id: "future-tabartas",
    menuLabel: "待公告｜塔巴勒塔斯與超越刻印",
    status: "upcoming",
    statusLabel: "台服未來視",
    twDate: "待台服公告",
    krRef: "韓服 2025/11/13（開季 +7 週）",
    title: "塔巴勒塔斯 8 人團本、超越刻印與團本唯一防具",
    highlights: [
      "新增 8 人團隊副本「塔巴勒塔斯」，實裝巨神碎片唯一防具「蒼白閃光」與「搖曳之火」（台服 11/25 圖鑑尚未收錄）。",
      "韓服初次開放只到傳說＋；傳說＋＋隨 2025/11/27 日誌推出。兩階台服日期均待公告。"
    ],
    links: [
      { label: "站內｜塔巴勒塔斯機制預覽", url: "#tab=dungeons&id=tabartas-raid" },
      { label: "韓服官方｜11/13 團本與傳說＋ ↗", url: "https://mabinogimobile.nexon.com/News/Update/3219468" },
      { label: "韓服官方｜11/27 傳說＋＋ ↗", url: "https://mabinogimobile.nexon.com/News/Update/3272485" }
    ]
  },
  {
    id: "future-knight",
    menuLabel: "待公告｜騎士",
    status: "upcoming",
    statusLabel: "台服未來視",
    twDate: "待台服公告",
    krRef: "韓服 2026/04/23（S1 後期）",
    title: "新轉職：騎士（戰士系列第 4 職）",
    highlights: [
      "歸屬於「戰士系列」，手持塔盾與長柄武器，兼顧前排承傷、破防與隊伍士氣／治療輔助。",
      "韓服後期主流為「波動之刃（125 實戰）」或「遺忘+／無限（145 高點）」＋遙遠之光＋壓倒／細膩／解決者+。"
    ],
    links: [{ label: "韓服官方｜騎士首發 ↗", url: "https://mabinogimobile.nexon.com/News/Update/3428325" }]
  },
  {
    id: "future-s2",
    menuLabel: "待公告｜S2 光與暗",
    status: "upcoming",
    statusLabel: "台服未來視",
    twDate: "待台服公告",
    krRef: "韓服 2026/06/25",
    title: "Season 2「光與暗」大型賽季",
    highlights: [
      "等級上限提升至 100，符文星級上限由 8★ 擴展至 10★。",
      "引入「魔導抗性／魔導壓力」副本檢定與倫達深淵、卡布拉克等終局團隊副本。"
    ],
    links: [{ label: "韓服官方｜S2 光與暗 ↗", url: "https://mabinogimobile.nexon.com/Events2026/0625/Update_Season2" }]
  },
  {
    id: "kr-s3",
    menuLabel: "12/17 韓服 S3 龍之血",
    status: "kr-only",
    statusLabel: "韓服公告",
    twDate: "未公布",
    krRef: "韓服 2026/12/17 已實裝",
    title: "韓服 Season 3「龍之血」",
    highlights: [
      "韓服 S3 符文上限維持 10★，新增古代符文與原型符文（暫譯）。台服 S1 目前最高 8★，S3 日期未公布。",
      "原型符文可強化韓服 S2 符文。查韓服配裝時，先確認攻略的賽季與星級，再對照台服圖鑑。",
      "主線推進至「女神降臨」第 6 章，開放新區域 글란。"
    ],
    links: [
      { label: "繁中｜台韓符文星級與賽季對照 ↗", url: "https://mabinogimobile.nipponhashi.com/guides/kr-rune-10star/" },
      { label: "韓服官方｜S3 龍之血更新 ↗", url: "https://mabinogimobile.nexon.com/events2026/1217/Update_Season3" }
    ]
  }
];

const UPCOMING_CLASSES = [
  {
    job: "暗黑術士",
    family: "治癒師系列（第 4 轉職）",
    krDate: "台服 2026/12/16 已實裝｜8 顆飾品已核對",
    role: "純暗輸出・耗血疊侵蝕／附身爆發",
    tip: "歸屬治癒師系列但為純輸出職（靠耗血疊侵蝕進附身爆發）。武器推「波動之刃／劍舞+」、徽章「遙遠之光」、防具「壓倒性力量／細膩手法／黃昏」，飾品以「束縛+＋墮落+＋狂氣+」或「束縛+＋地獄+＋祭司長+」為主流。重做版節制+（1 技）搭毀滅的預言可作純單王 T1 替換，對群／開荒優先用束縛+。"
  },
  {
    job: "騎士",
    family: "戰士系列（第 4 轉職）",
    krDate: "韓服 2026/04 實裝",
    role: "塔盾＋長柄武器・前排控制／士氣誓約",
    tip: "韓服 S1 後期推出。主流核心為武器「波動之刃／遺忘+」、徽章「遙遠之光」、防具「壓倒性力量／細膩手法／解決者+」與飾品「突破＋激撞＋勇氣」。"
  }
];

const S1_TO_S2_TIPS = [
  "S1 開放初期先穩拿 8★ 核心武器與 3 顆職業關鍵飾品，再逐步補齊覺醒防具與 8★ 徽章。",
  "舊白星 6★ 傳說（如「絢爛」徽章、滿等千把劍）在過渡期數值常優於新版 6★ 菁英，未湊齊 8★ 畢業前勿急著全拆。",
  "換裝前先確認性能改善的部位、稀有度與預覽結果，把強化與刻印資源留給會長期使用的裝備。",
  "展望 S2（10★ 符文與魔導抗性檢定）時，建議預留金幣、催化劑與德卡，避免在過渡裝上過度洗詞條。"
];

const FASHION_LINKS = [
  {
    name: "星月酒館・時裝時間軸",
    url: "https://starmoon.game-db.tw/game-data/fashion-timeline/",
    desc: "整理通行證與商城時裝排程與外觀預覽，方便規劃外觀預算。"
  },
  {
    name: "巴哈姆特《瑪奇 Mobile》哈啦板",
    url: "https://forum.gamer.com.tw/B.php?bsn=32564",
    desc: "查詢板友整理的最新韓服全套時裝、傳說外觀、武器造型與台服改版實測。"
  },
  {
    name: "愛爾琳網・紙娃娃與外觀參考",
    url: "https://erinn.tw/",
    desc: "台服即時外觀、染色與綜合資料查詢入口。"
  }
];
