// 台服《瑪奇 Mobile》以物易物雙向快查、每週必買分組表、貨幣代幣指南與自動採集跳板表
// 純查表與多角色預算試算，不存個人庫存或打卡進度；實際限購數量與活動調整請以遊戲內 NPC 介面為準。
// 資料整合：巴哈姆特精華整理、台服實測與 2026-12-09 社群表單核對。

const BARTER_DATA = [
  // ===== 提爾克納 =====
  {
    id: "tir-ferghus-iron",
    needsScreenshot: true,
    town: "提爾克納",
    npc: "佛格斯（鐵匠鋪）",
    give: "分解的裝備零件",
    giveQty: 10,
    get: "鐵礦石",
    getQty: 1,
    limit: "依遊戲內限購",
    category: "生活材料",
    note: "多餘分解零件直接換礦石，省下挖礦時間。"
  },
  {
    id: "tir-ferghus-coal",
    town: "提爾克納",
    npc: "佛格斯（鐵匠鋪）",
    give: "分解的裝備零件",
    giveQty: 1,
    get: "煤炭",
    getQty: 3,
    limit: "每日 10 次",
    category: "生活材料",
    note: "冶煉基礎燃料穩定補貨來源。"
  },
  {
    id: "tir-ferghus-alloy",
    town: "提爾克納",
    npc: "佛格斯（鐵匠鋪）",
    give: "鋼錠",
    giveQty: 2,
    get: "合金鋼錠",
    getQty: 1,
    limit: "每日 4 次",
    category: "生活材料",
    note: "金屬跳級第 1 站：換完後可去杜巴頓找奈麗絲換特殊鋼錠。"
  },
  {
    id: "tir-deian-wool",
    needsScreenshot: true,
    town: "提爾克納",
    npc: "迪恩（學校附近）",
    give: "寵物飼料",
    giveQty: 1,
    get: "高級羊毛",
    getQty: 1,
    limit: "限購 10 次",
    category: "生活材料",
    note: "布料加工高效率直換高級羊毛。"
  },
  {
    id: "tir-alissa-alchemy-egg",
    town: "提爾克納",
    npc: "愛麗沙",
    give: "雞蛋",
    giveQty: 10,
    get: "煉金術碎屑",
    getQty: 1,
    limit: "依遊戲內限購",
    category: "催化劑與聖水",
    note: "亦可用薰衣草花 ×1 兌換，供麗莎換催化劑。"
  },
  {
    id: "tir-alissa-alchemy-lav",
    town: "提爾克納",
    npc: "愛麗沙",
    give: "薰衣草花",
    giveQty: 1,
    get: "煉金術碎屑",
    getQty: 1,
    limit: "依遊戲內限購",
    category: "催化劑與聖水",
    note: "薰衣草花直接換碎屑，快速銜接再燃燒催化劑。"
  },
  {
    id: "tir-alissa-flour-egg",
    town: "提爾克納",
    npc: "愛麗沙",
    give: "雞蛋",
    giveQty: 3,
    get: "麵粉",
    getQty: 1,
    limit: "依遊戲內限購",
    category: "生活材料",
    note: "替代路線：也可另用薰衣草花 ×1 兌換；料理與凱琳 3 級食材加工設計圖的前置素材。"
  },
  {
    id: "tir-alissa-flour-lavender",
    town: "提爾克納",
    npc: "愛麗沙",
    give: "薰衣草花",
    giveQty: 1,
    get: "麵粉",
    getQty: 1,
    limit: "依遊戲內限購",
    category: "生活材料",
    note: "替代路線：也可另用雞蛋 ×3 兌換；料理與凱琳 3 級食材加工設計圖的前置素材。"
  },
  {
    id: "tir-ranald-crit",
    town: "提爾克納",
    npc: "雷納德",
    give: "美乃滋炒肉",
    giveQty: 2,
    get: "暴擊秘藥",
    getQty: 1,
    limit: "限購 1 次",
    category: "戰鬥消耗品",
    note: "團本／高難深淵爆發必備消耗品。"
  },
  {
    id: "tir-lasa-cat-hi-juice",
    town: "提爾克納",
    npc: "麗莎（學校）",
    give: "蘋果汁",
    giveQty: 1,
    get: "高級鍊金術再燃燒催化劑",
    getQty: 1,
    limit: "每日 1 次（伺服器共用）",
    category: "催化劑與聖水",
    note: "替代路線：也可另用鍊金術碎屑 ×3 兌換。"
  },
  {
    id: "tir-lasa-cat-hi-fragments",
    town: "提爾克納",
    npc: "麗莎（學校）",
    give: "鍊金術碎屑",
    giveQty: 3,
    get: "高級鍊金術再燃燒催化劑",
    getQty: 1,
    limit: "每日 1 次（伺服器共用）",
    category: "催化劑與聖水",
    note: "替代路線：也可另用蘋果汁 ×1 兌換。"
  },
  {
    id: "tir-lasa-cat-rare",
    town: "提爾克納",
    npc: "麗莎（學校）",
    give: "高級鍊金術再燃燒催化劑",
    giveQty: 15,
    get: "稀有鍊金術再燃燒催化劑",
    getQty: 1,
    limit: "限購 1 次",
    category: "催化劑與聖水",
    note: "高階催化劑向上兌換路線。"
  },
  {
    id: "tir-caitin-bread",
    town: "提爾克納",
    npc: "凱琳",
    give: "牛奶",
    giveQty: 10,
    get: "凱琳特製全麥麵包",
    getQty: 3,
    limit: "每日 1 次",
    category: "催化劑與聖水",
    note: "累積滿 10 個後可找安黛莉兌換聖水 ×10。"
  },
  {
    id: "tir-endelyon-holywater",
    town: "提爾克納",
    npc: "安黛莉",
    give: "凱琳特製全麥麵包",
    giveQty: 10,
    get: "聖水",
    getQty: 10,
    limit: "每日 1 次",
    category: "催化劑與聖水",
    note: "高優先常換項目，先找凱琳用牛奶換麵包再轉換，淨化黑色團塊用。"
  },
  {
    id: "tir-caitin-bp",
    town: "提爾克納",
    npc: "凱琳",
    give: "麵粉",
    giveQty: 10,
    get: "食材加工設備設計圖（3 級）",
    getQty: 1,
    limit: "限購 1 次",
    category: "3 級設計圖",
    note: "前期優先入手的 3 級生活設施設計圖。"
  },
  {
    id: "tir-malcolm-bp",
    town: "提爾克納",
    npc: "麥爾坎",
    give: "蜘蛛網",
    giveQty: 5,
    get: "多用途製作台設計圖（3 級）／營火套組",
    getQty: 1,
    limit: "限購 1 次",
    category: "3 級設計圖",
    note: "蜘蛛網可換多用途製作台設計圖、專業營火套組與羊毛枕頭。"
  },
  {
    id: "tir-malcolm-score",
    town: "提爾克納",
    npc: "麥爾坎",
    give: "羊毛",
    giveQty: 50,
    get: "空白樂譜",
    getQty: 1,
    limit: "依遊戲內限購",
    category: "生活材料",
    note: "演奏與 MML 寫譜玩家常用兌換。"
  },
  {
    id: "tir-dilys-clover",
    town: "提爾克納",
    npc: "迪莉絲",
    give: "咻咻蘑菇",
    giveQty: 3,
    get: "四葉草",
    getQty: 1,
    limit: "限購 1 次",
    category: "生活材料",
    note: "藥品與特殊製作常用稀缺草藥。"
  },

  // ===== 杜加德走廊 =====
  {
    id: "dug-tracy-hide",
    town: "杜加德走廊",
    npc: "特蕾西",
    give: "原木",
    giveQty: 1,
    get: "生皮",
    getQty: 1,
    limit: "每日 10 次",
    category: "生活材料",
    note: "伐木副產原木直接轉生皮，穩定補皮革加工底料。"
  },
  {
    id: "dug-tracy-hihide",
    town: "杜加德走廊",
    npc: "特蕾西",
    give: "原木",
    giveQty: 10,
    get: "高級生皮",
    getQty: 1,
    limit: "每日 10 次",
    category: "生活材料",
    note: "大量原木直換高級生皮，省去低階加工步驟。"
  },
  {
    id: "dug-elwyn-hiwood",
    town: "杜加德走廊",
    npc: "艾爾文",
    give: "炒蔬菜",
    giveQty: 1,
    get: "高級木材",
    getQty: 4,
    limit: "每日 2 次",
    category: "生活材料",
    note: "低成本料理直換高級木材，My Home 與木工極省時間。"
  },

  // ===== 杜巴頓 =====
  {
    id: "dun-nerys-special-steel",
    town: "杜巴頓",
    npc: "奈麗絲（武器店）",
    give: "合金鋼錠",
    giveQty: 2,
    get: "特殊鋼錠",
    getQty: 1,
    limit: "每日 4 次",
    category: "生活材料",
    note: "金屬跳級第 2 站：銜接佛格斯合金鋼錠，換完可去班克爾找阿爾米斯。"
  },
  {
    id: "dun-nerys-copper-hide",
    town: "杜巴頓",
    npc: "奈麗絲（武器店）",
    give: "銅礦石",
    giveQty: 1,
    get: "高級生皮",
    getQty: 1,
    limit: "每日 10 次",
    category: "生活材料",
    note: "多餘銅礦石 1:1 換高級生皮，性價比極高。"
  },
  {
    id: "dun-simon-cloth-bp",
    town: "杜巴頓",
    npc: "西蒙（裁縫店）",
    give: "幽靈螢火蟲",
    giveQty: 2,
    get: "布料加工設備設計圖（3 級）",
    getQty: 1,
    limit: "限購 1 次",
    category: "3 級設計圖",
    note: "布料專精必換 3 級設施設計圖。"
  },
  {
    id: "dun-simon-armor-bp",
    town: "杜巴頓",
    npc: "西蒙（裁縫店）",
    give: "雕琢橄欖石 S",
    giveQty: 1,
    get: "防具製作台設計圖（3 級）",
    getQty: 1,
    limit: "限購 1 次",
    category: "3 級設計圖",
    note: "防具製作進階核心設計圖。"
  },
  {
    id: "dun-simon-dye",
    town: "杜巴頓",
    npc: "西蒙（裁縫店）",
    give: "高級絲綢",
    giveQty: 10,
    get: "染色劑基底",
    getQty: 1,
    limit: "限購 1 次",
    category: "生活材料",
    note: "外觀染色製作材料；另可用白魅魔掉落的「映夢的鏡子碎片」於西蒙換蝕影時裝。"
  },
  {
    id: "dun-walter-leather",
    needsScreenshot: true,
    town: "杜巴頓",
    npc: "瓦爾特（雜貨店）",
    give: "特蕾西的原木音樂盒",
    giveQty: 6,
    get: "皮革",
    getQty: 1,
    limit: "限購 2 次",
    category: "生活材料",
    note: "皮革加工補料路線。"
  },
  {
    id: "dun-walter-heart",
    town: "杜巴頓",
    npc: "瓦爾特（雜貨店）",
    give: "真愛魚",
    giveQty: 5,
    get: "愛心幣",
    getQty: 1,
    limit: "限購 2 次",
    category: "戰鬥消耗品",
    note: "釣魚產物轉愛心幣途徑。"
  },
  ...["火焰", "閃電", "風", "酸蝕"].map((element, index) => ({
    id: `dun-walter-grenade-${index + 1}`,
    town: "杜巴頓",
    npc: "瓦爾特（雜貨店）",
    give: "暗影幽靈魚",
    giveQty: 5,
    get: `${element}魔法榴彈`,
    getQty: 1,
    limit: "每日 3 次",
    category: "戰鬥消耗品",
    note: "四屬性戰鬥道具，適合補異常或破防機制。"
  })),
  {
    id: "dun-glennis-tea",
    town: "杜巴頓",
    npc: "格莉娜（食品店）",
    give: "鮮奶油",
    giveQty: 4,
    get: "格莉娜的蘋果奶茶",
    getQty: 1,
    limit: "限購 1 次",
    category: "戰鬥消耗品",
    note: "格莉娜另可兌換 3 級食物製作台設計圖與進階料理。"
  },
  {
    id: "dun-manus-stone",
    town: "杜巴頓",
    npc: "馬努斯（醫療所）",
    give: "寵物飼料",
    giveQty: 10,
    get: "生命的魔力石",
    getQty: 1,
    limit: "限購 2 次",
    category: "催化劑與聖水",
    note: "穩定消耗飼料換取魔力石。"
  },

  // ===== 班克爾 =====
  {
    id: "ban-armis-silver-alloy",
    town: "班克爾",
    npc: "阿爾米斯",
    give: "特殊鋼錠",
    giveQty: 2,
    get: "銀合金錠",
    getQty: 1,
    limit: "每日 1 次",
    category: "生活材料",
    note: "金屬跳級第 3 站：銜接奈麗絲的特殊鋼錠，直拿高階銀合金錠。"
  },
  {
    id: "ban-karin-petfood",
    town: "班克爾",
    npc: "卡琳",
    give: "馬鈴薯湯",
    giveQty: 3,
    get: "寵物飼料",
    getQty: 10,
    limit: "每日 1 次",
    category: "生活材料",
    note: "料理轉寵物飼料，可再拿去提爾克納／杜巴頓換高級羊毛或魔力石。"
  },

  // ===== 艾明馬夏 =====
  {
    id: "emain-elaine-softwood",
    town: "艾明馬夏",
    npc: "伊萊恩",
    give: "最高級原木+",
    giveQty: 100,
    get: "柔軟原木",
    getQty: 1,
    limit: "每日 1 次",
    category: "生活材料",
    note: "S1 高階木工稀缺原木轉換（建議配合山米爾平原鎖定掛採最高級原木+）。"
  },
  {
    id: "emain-elaine-hardwood",
    town: "艾明馬夏",
    npc: "伊萊恩",
    give: "最高級原木+",
    giveQty: 100,
    get: "堅硬原木",
    getQty: 1,
    limit: "每日 1 次",
    category: "生活材料",
    note: "S1 高階木工稀缺原木轉換（與柔軟原木同於伊萊恩每日各換 1 次）。"
  },

  // ===== 庫漢／貓商人 =====
  {
    id: "col-cat-heart",
    town: "庫漢",
    npc: "貓商人",
    give: "擠著吃的點心",
    giveQty: 1,
    get: "愛心幣",
    getQty: 1,
    limit: "每日 3 次",
    category: "催化劑與聖水",
    note: "穩定每日賺愛心幣；順便於貓商人登記「幽靈遊戲」或重登助戰外觀，開啟離線助戰拿寶箱。"
  }
];

// ===== 生活技能每週衝等＋每日愛心幣（庫漢漁夫交魚＆貓商人） =====
const LIFE_DAILY_GUIDE = {
  weeklyTip: "懶人衝整體生活技能：每週清 5 大主城佈告欄（提爾克納、杜巴頓、庫漢、班克爾、艾明馬夏）；交付前可喝玉米茶（+1%）、綠茶（+2%）或紅茶（+3%）加速生活技能經驗值。",
  fisherNote: "需先在庫漢完成前置任務「漁夫的請求」，有餘力再做（主要賺愛心幣）。",
  fisherRows: [
    {
      days: "星期一、星期二",
      need: "銀鯽魚 × 10",
      spots: ["小釣魚場（提爾克納）"],
      reward: "金幣 2,000、愛心幣 2 個、釣魚經驗 227"
    },
    {
      days: "星期三、星期四",
      need: "香魚 × 10",
      spots: ["南側城牆釣魚場（杜巴頓）", "東側城牆釣魚場（杜巴頓）", "河口釣魚場（萊爾特丘陵）"],
      reward: "金幣 2,000、愛心幣 2 個、釣魚經驗 227"
    },
    {
      days: "星期五、星期六、星期日",
      need: "鯖魚 × 10",
      spots: ["海濱釣魚場（庫漢）"],
      reward: "金幣 2,000、愛心幣 2 個、釣魚經驗 256"
    }
  ],
  catNote: "貓商人每日 3 次可用「擠著吃的點心 ×1」換「愛心幣 ×1」；記得順便登記幽靈遊戲或更新助戰外觀，可「離線助戰」其他玩家打地下城領助戰寶箱。"
};

// ===== 自動採集跳板對照表（鎖定稀有副產物集中掛採） =====
const AUTO_GATHER_GUIDE = {
  intro: "前置條件：背包先持有 1 個對應「指定稀有道具」（建議釘選我的最愛＋鎖定），點擊即可集中自動採集該類基礎素材；盡量裝備高稀有度採集工具事半功倍。部分指定道具也可從「圖鑑 → 冒險日誌 → 圖鑑支援品」直接點選。",
  credit: "資料參考：巴哈作者耶比TM（yabetm17）與 2026-12-09 社群實測整理",
  rows: [
    { group: "農牧採集", material: "雞蛋（先確認不會被公雞踢飛再掛）", map: "杜巴頓", spot: "東門外巢穴", trigger: "黃金雞蛋" },
    { group: "農牧採集", material: "蜘蛛網", map: "任意地圖", spot: "任意位置", trigger: "黃金蜘蛛網" },
    { group: "農牧採集", material: "最高級蜘蛛網", map: "艾明馬夏", spot: "任意位置", trigger: "黃金蜘蛛網" },
    { group: "農牧採集", material: "裝水的瓶子", map: "任意地圖", spot: "任意位置", trigger: "黃金四葉草" },
    { group: "農牧採集", material: "牛奶", map: "任意地圖", spot: "任意位置", trigger: "黃金牛奶" },
    { group: "農牧採集", material: "蘋果", map: "任意地圖", spot: "任意位置", trigger: "黃金蘋果" },
    { group: "農牧採集", material: "茶葉", map: "艾明馬夏", spot: "任意位置", trigger: "黃金樹枝" },
    { group: "農牧採集", material: "馬鈴薯", map: "任意地圖", spot: "任意位置", trigger: "厚實的馬鈴薯" },
    { group: "伐木", material: "最高級原木+", map: "山米爾平原", spot: "任意位置", trigger: "遭雷擊的樹枝／黃金樹枝" },
    { group: "採礦", material: "煤炭", map: "狼之森林／萊爾特丘陵", spot: "嚎叫原野下方礦脈／中間最上方礦脈", trigger: "黃金碎屑" },
    { group: "草藥蘑菇", material: "淨淨蘑菇＋壯壯蘑菇（目前無法分開集中採）", map: "冰霜峽谷", spot: "8 區右上蘑菇", trigger: "黃金苔蘚" }
  ]
};

// ===== 每日／每週商店必買分組與金幣試算（純試算，不存個人進度） =====
// scope：'per-char'（每角色獨立額度，乘以角色倍數）｜'server'（同伺服器共用，固定 ×1）｜'once'（單次限購，不計入週常預算）
const NPC_SHOP_GROUPS = [
  {
    id: "weekly-core",
    filterKey: "weekly",
    title: "每週必買 ①｜日常門票、免費領取與每角色補貨",
    subtitle: "每角色獨立額度會隨上方「角色數」倍增試算。",
    items: [
      {
        name: "商城精選・每日免費商品",
        cadence: "每日 06:00",
        scope: "per-char",
        scopeLabel: "每角色／帳號",
        costLabel: "免費",
        unitGold: 0,
        defaultQty: 1,
        npc: "商城介面",
        priority: "必拿",
        note: "約主線第一章 54–57 級開啟，每日免費任選一項。"
      },
      {
        name: "道具商店・銀幣箱",
        cadence: "每日 06:00",
        scope: "per-char",
        scopeLabel: "每角色",
        costLabel: "依商店標價",
        unitGold: 0,
        defaultQty: 1,
        npc: "道具商店",
        priority: "推薦",
        note: "維持地下城與狩獵場日常挑戰不斷糧。"
      },
      {
        name: "道具商店・魔族貢品箱",
        cadence: "每週一 06:00",
        scope: "per-char",
        scopeLabel: "每角色",
        costLabel: "依商店標價",
        unitGold: 0,
        defaultQty: 1,
        npc: "道具商店",
        priority: "必拿",
        note: "挑戰深層地下城、拿高階裝備與大量經驗的關鍵門票。"
      },
      {
        name: "班克爾・吉爾摩（最高級生皮／最高級蜘蛛網）",
        cadence: "每週 60 次",
        scope: "per-char",
        scopeLabel: "每角色",
        costLabel: "金幣 900",
        unitGold: 900,
        defaultQty: 60,
        npc: "班克爾／吉爾摩",
        priority: "生活優先",
        note: "生活加工必囤稀缺素材（單角各 30＝60 個），隨角色倍數放大。"
      },
      {
        name: "各村官廳／村長討伐代幣・每週常駐商品",
        cadence: "每週限購",
        scope: "per-char",
        scopeLabel: "每角色",
        costLabel: "討伐／村莊代幣",
        unitGold: 0,
        defaultQty: 1,
        npc: "提爾克納／鄧肯\n杜巴頓／伊文\n庫漢／凱雅拉",
        priority: "推薦",
        note: "每週常駐養成素材，記得清完額度。"
      },
      {
        name: "道具商店・破碎的寶石寶箱",
        cadence: "每日限購",
        scope: "per-char",
        scopeLabel: "每角色",
        costLabel: "金幣購買",
        unitGold: 0,
        defaultQty: 1,
        npc: "道具商店",
        priority: "量力而為",
        note: "S1 強化、洗特化與符文合成金幣消耗大，手頭緊可先跳過。"
      }
    ]
  },
  {
    id: "weekly-utility",
    filterKey: "weekly",
    title: "每週必買 ②｜淨化聖水、回聲笛共鳴板與船艦／召喚椅材料",
    subtitle: "標註「伺服器」者同伺服器共用額度，固定 ×1 不隨角色數倍增。",
    items: [
      {
        name: "聖水 ×1",
        cadence: "每週 5 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 1,500",
        unitGold: 1500,
        defaultQty: 5,
        npc: "提爾克納／安黛莉\n杜巴頓／克莉絲\n艾明馬夏／唐娜",
        priority: "必拿",
        note: "淨化黑色團塊用（每週 5 個僅 7,500 金幣）。"
      },
      {
        name: "共鳴板 ×1",
        cadence: "每週 4 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 10,000",
        unitGold: 10000,
        defaultQty: 4,
        npc: "杜巴頓／芙蘿拉\n提爾克納／皮爾斯",
        priority: "推薦",
        note: "製作共鳴回聲笛（世界頻道）、回聲笛（伺服器頻道）材料之一。"
      },
      {
        name: "砂紙 ×1",
        cadence: "每週 30 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 9,000",
        unitGold: 9000,
        defaultQty: 30,
        npc: "杜加德走廊／艾爾文\n艾明馬夏／黛蓮",
        priority: "生活優先",
        note: "製作各類召喚椅的材料之一（按需求購買）。"
      },
      {
        name: "蜂蠟 ×1",
        cadence: "每週 30 次",
        scope: "per-char",
        scopeLabel: "每角色",
        costLabel: "金幣 3,600",
        unitGold: 3600,
        defaultQty: 30,
        npc: "杜巴頓／瓦爾特\n庫漢／康納\n班克爾／吉爾摩\n艾明馬夏／黛蓮",
        priority: "生活優先",
        note: "加工材料之一，用於建造公會船艦。"
      },
      {
        name: "結實的繩索 ×1",
        cadence: "每週 1 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "分解的裝備零件 ×1,000",
        unitGold: 0,
        defaultQty: 1,
        npc: "艾明馬夏／蓋維",
        priority: "生活優先",
        note: "加工材料之一，用於建造公會船艦。"
      }
    ]
  },
  {
    id: "weekly-myhome-parts",
    filterKey: "myhome",
    title: "每週必買 ③｜My Home 家具製作零件（伺服器共用）",
    subtitle: "裝飾分數達 1,900 解鎖「零件+」、5,500 解鎖「高級零件」；真的很缺可用以物易物或釣魚機率補。",
    items: [
      {
        name: "高級裝飾製作零件 ×1",
        cadence: "每週 7 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 35,000",
        unitGold: 35000,
        defaultQty: 7,
        npc: "杜巴頓／瓦爾特\n艾明馬夏／黛蓮",
        priority: "生活優先",
        note: "製作 My Home 全部家具核心材料（5,500 分解鎖）。"
      },
      {
        name: "裝飾製作零件+ ×1",
        cadence: "每週 16 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 18,000",
        unitGold: 18000,
        defaultQty: 16,
        npc: "杜巴頓／瓦爾特\n艾明馬夏／黛蓮",
        priority: "生活優先",
        note: "製作 My Home 全部家具核心材料（1,900 分解鎖）。"
      },
      {
        name: "My Home・裝飾製作零件（一般）",
        cadence: "每週 25 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 5,000",
        unitGold: 5000,
        defaultQty: 25,
        npc: "杜巴頓／瓦爾特\n艾明馬夏／黛蓮",
        priority: "生活優先",
        note: "製作 My Home 全部家具底層材料；奇幻生活任務卡判定時可出入倉庫或賣店回購觸發。"
      }
    ]
  },
  {
    id: "weekly-myhome-saplings",
    filterKey: "myhome",
    title: "每週必買 ④｜My Home 造景類家具幼苗（伺服器共用）",
    subtitle: "專門用於製作 My Home 造景類家具，四種幼苗全清每週共 185,000 金幣。",
    items: [
      {
        name: "圓葉幼苗 ×1",
        cadence: "每週 10 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 3,000",
        unitGold: 3000,
        defaultQty: 10,
        npc: "杜巴頓／萊莉\n艾明馬夏／黛兒",
        priority: "生活優先",
        note: "製作 My Home 造景類家具材料之一。"
      },
      {
        name: "複葉幼苗 ×1",
        cadence: "每週 10 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 5,000",
        unitGold: 5000,
        defaultQty: 10,
        npc: "杜巴頓／萊莉\n艾明馬夏／黛兒",
        priority: "生活優先",
        note: "製作 My Home 造景類家具材料之一。"
      },
      {
        name: "尖葉幼苗 ×1",
        cadence: "每週 5 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 7,500",
        unitGold: 7500,
        defaultQty: 5,
        npc: "杜巴頓／萊莉\n艾明馬夏／黛兒",
        priority: "生活優先",
        note: "製作 My Home 造景類家具材料之一。"
      },
      {
        name: "裂葉幼苗 ×1",
        cadence: "每週 5 次",
        scope: "server",
        scopeLabel: "伺服器共用",
        costLabel: "金幣 13,500",
        unitGold: 13500,
        defaultQty: 5,
        npc: "杜巴頓／萊莉\n艾明馬夏／黛兒",
        priority: "生活優先",
        note: "製作 My Home 造景類家具材料之一。"
      }
    ]
  },
  {
    id: "once-unlock",
    filterKey: "myhome",
    title: "單次解鎖｜生活 3 級設計圖與家園功能裝置（不計入週預算）",
    subtitle: "學會或解鎖一次即可永久受用，固定不計入每週常態金幣試算。",
    items: [
      {
        name: "生活設備設計圖（加工台／製作台 3 級）",
        cadence: "單次學會",
        scope: "once",
        scopeLabel: "單次限購",
        costLabel: "NPC 以物易物兌換",
        unitGold: 0,
        defaultQty: 1,
        npc: "西蒙／凱琳／麥爾坎\n格莉娜／艾爾文／特蕾西",
        priority: "生活優先",
        note: "3 級設備圖紙非一般金幣直購；可切「以物易物快查 → 3 級設計圖」查對應材料。"
      },
      {
        name: "My Home・功能型裝置零件（傳送器／信標類）",
        cadence: "單次解鎖",
        scope: "once",
        scopeLabel: "單次限購",
        costLabel: "高價金幣（依標價）",
        unitGold: 0,
        defaultQty: 1,
        npc: "My Home 商店",
        priority: "推薦",
        note: "解鎖材料傳送器、傳送信標等家園關鍵便利功能，屬一次性開銷。"
      }
    ]
  }
];

// 向後相容扁平清單（保留供既有檢核與工具讀取）
const NPC_SHOP_CHECKLIST = NPC_SHOP_GROUPS.flatMap(g => g.items);

// ===== 貨幣道具類：公會幣／魔物討伐證明／團本與深淵幣週換指南 =====
const TOKEN_EXCHANGE_GROUPS = [
  {
    id: "token-guild",
    title: "公會幣（完成公會挑戰獲得）",
    rows: [
      { item: "菁英鍊金術再燃燒催化劑", cost: "2,000", limit: "每週 1 次", note: "優先必換。" },
      { item: "稀有鍊金術再燃燒催化劑", cost: "600", limit: "每週 1 次", note: "有多的公會幣再換。" }
    ]
  },
  {
    id: "token-boss",
    title: "魔物討伐證明（打各狩獵場世界王獲得）",
    rows: [
      { item: "菁英鍊金術再燃燒催化劑", cost: "400", limit: "每週 1 次", note: "優先換取高階再燃燒催化劑。" },
      { item: "強化再燃燒催化劑", cost: "300", limit: "每週 1 次", note: "裝備強化必備催化劑。" },
      { item: "星辰印章選擇箱", cost: "200", limit: "每週 1 次（依實機）", note: "11/30 改版為自選部位；一直拿不到想要的印章再換（部分帳號／角色限購規則以遊戲內標示為準）。" }
    ]
  },
  {
    id: "token-raid-abyss",
    title: "團本與深淵貨幣（S0 → S1 過渡與兌換點）",
    rows: [
      { item: "深淵的魔石（S1 深淵幣）", cost: "巴里深淵產出", limit: "S1 主力", note: "許願壺優先序：武器 ＞ 飾品 ＞ 防具（時裝運氣差再換）；兌換 NPC「萊莉」位於班克爾・巴里 1 礦區地下城入口處。" },
      { item: "深淵的化石／赤紅深淵的化石（S0 舊幣）", cost: "已絕版", limit: "僅供轉換", note: "已絕版，只能拿去轉換成「變異的深淵化石」。" },
      { item: "變異的深淵化石（過渡深淵幣）", cost: "S0 化石或 S1 魔石兌換", limit: "按需", note: "舊深淵時裝尚未湊齊再回頭換。" },
      { item: "遠征的證明：格里斯貝恩團本", cost: "小格團本產出", limit: "常駐", note: "推薦先把時裝換一換，其餘依個人需求。" },
      { item: "映夢的鏡子碎片（道具非貨幣）", cost: "白魅魔團本機率掉落", limit: "常駐", note: "找杜巴頓服飾店「西蒙」兌換蝕影時裝系列。" },
      { item: "巴里 1 礦區深淵討伐證明", cost: "巴里深淵產出", limit: "待更新", note: "目前尚未實裝／待確認兌換用途。" }
    ]
  }
];

// ===== 遊戲主要幣種速查（7 大貨幣定位與避坑） =====
const CURRENCY_GUIDE_DATA = [
  { name: "金幣", source: "遊戲內通用貨幣", note: "玩 My Home（做家具）與裝備刻印強化時極度缺錢，建議先規劃每週預算。" },
  { name: "愛心幣", source: "兼職、主支線、深淵戰利品、以物易物", note: "於各村莊旅館 NPC、貓商人購買特殊道具（許多品項需先累積消耗總額才會解鎖），含一次性與重複性商品。" },
  { name: "喵幣", source: "貓商人抽獎挑戰（獨立貨幣）", note: "可換外觀與家具，但抽獎過程非常燒金幣，量力而為。" },
  { name: "德卡", source: "交易所貨幣", note: "用於開通帳號功能（時裝預設組、銀行／公用保管箱負重）與交易所交易。" },
  { name: "M 幣", source: "付費儲值貨幣", note: "課金購買商城內大部分商品用。" },
  { name: "商城點數", source: "購買可累積點數之商城商品", note: "可購買商城點數商店內的當期商品。" },
  { name: "套組點數", source: "購買當期套組商品", note: "課長向體系；無課玩家可慢慢屯德卡去交易所拉別人掛賣的套組來累積。" }
];
