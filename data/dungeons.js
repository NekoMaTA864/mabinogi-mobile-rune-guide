// 瑪奇 Mobile｜深淵與團本機制懶人包資料庫（現行 S1 ＋ 現行團本 ＋ 韓服前瞻 ＋ S0 歷史封存）
// 定位：開團前快速查看應對，支援多副本對照並保留各賽季機制與來源。

const DUNGEON_GUIDES = [
  // ==================== 現行 S1 深淵（2026/12/02 開放） ====================
  {
    id: "bari-cavern",
    name: "巴里深淵 ①｜地下大空洞（尾王：瑪拉克）",
    shortName: "巴里 ① 地下大空洞",
    bossLabel: "尾王：瑪拉克",
    category: "abyss",
    status: "live",
    statusLabel: "現行 S1",
    typeLabel: "未滿 4 人可進",
    seasonTag: "S1｜2026/12/02 開放",
    summary: "巴里深淵第一區。考驗屬性球辨色、破球斷手與分攤站位。",
    quickTitle: "地下大空洞・瑪拉克",
    quickRows: [
      { room: "第一房", cue: "4 名拿鎖鏈的術士", action: "先擊殺術士，清完小怪再打狼王。" },
      { room: "第二房", cue: "小蟲追人、地上有毒區", action: "把小蟲引進毒區，等牠死後踩黃色黏液拿增益。" },
      { room: "王房", cue: "身上有紅／藍印章，地上出小球", action: "只吃和自己印章同色的球，疊到 5 層後維持。" },
      { room: "王房", cue: "場上出大魔法球", action: "全隊集火打爆球，立刻轉打對應手臂，打進破防。" },
      { room: "王房", cue: "地獄火焰出現分攤提示", action: "全隊進同一個圈分傷。" }
    ],
    meta: {
      entry: "Lv.85 完成第 3 章「籠罩王國的陰影」後，解完「前往另一個深淵」。入門 20K／困難 30K／非困 35K。",
      limits: "挑戰 10 分鐘，超時仍可通關，不影響進困難／非困。入門復活 6 次／困難 4 次",
      party: "入門至非困可獨自進場或用偶遇，沒有單人難度。僅入門可花 25 愛心幣帶 NPC。建議 1 補師＋至少 1 遠程（減少長槍與地板全砸近戰）",
      rewards: "入門至非困通關獎含秘術骰與 10 萬金幣。各難度首次限時通關另得魔石 50／80／100 顆（入門／困難／非困）及許願壺 3 個。重複通關有機會取得內弗隆雕像箱。"
    },
    chant: "先殺 4 術士 → 小蟲踩毒吃黃 Buff → 尾王只吃同色球 → 破球斷手＋合站分攤",
    quickCallout: [
      "尾王屬性球：進場看自己身上發光印章（火紅／雷藍），只吃「同色球」疊到 5 層；吃到異色球會直接受傷倒地。",
      "破球斷暴走：開場先集火打掉身前魔法球，球破後對應手臂會暴走準備 AOE，時限內務必打進破防。",
      "地獄火焰分攤：跳出「分攤」提示時全隊站進同一個圈，落單或少人分傷脆皮會直接蒸發。"
    ],
    phases: [
      { stage: "小怪房", text: "優先擊殺場上 4 名拿鎖鏈的術士，狼王會暫時變友軍幫忙清怪；清完後狼王轉敵對，留意躲大槌紅圈。" },
      { stage: "甲蟲小王", text: "把小雜蟲引去踩王的毒區毒死，再踩小蟲死後留下的「黃色黏液」取得強化 Buff。" },
      { stage: "尾王屬性球", text: "隨時確認自身印章顏色（紅／藍），吃同色球維持層數；異色球務必繞開，避免倒地浪費復活。" },
      { stage: "破球與分攤", text: "打爆魔法球後立刻集火斷手破防；出現分攤圈全隊主動靠攏，遠程與近戰不要各跑各的。" }
    ],
    sources: [
      { label: "YouTube｜Raymond 巴里深淵三區實戰攻略（12/02）", url: "https://www.youtube.com/watch?v=3psTY_pgQGY" },
      { label: "巴哈｜台服巴里非困單通競速大樓", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=4080" },
      { label: "PTT｜台服巴里三區實戰心得", url: "https://www.pttweb.cc/bbs/mobile-game/M.1796376117.A.16D" },
      { label: "YouTube｜C.K.魁桑繁中解說・地下大空洞（韓服畫面）", url: "https://www.youtube.com/watch?v=YBzTbvFQNAY&t=54s" },
      { label: "台服公告｜前置任務與限時獎勵", url: "https://forum.nexon.com/MabinogiMobileTW/board_view?board=7127&thread=3586805" },
      { label: "台服攻略｜超時與每週獎勵", url: "https://mabinogimobile.nipponhashi.com/guides/bari-abyss-time-challenge-1217/" },
      { label: "台服 12/2 巴里深淵開放公告", url: "https://erinn.tw/notices/3582716" },
      { label: "韓文｜巴里三區開荒（Inven）", url: "https://www.inven.co.kr/board/mabimo/6366/591" },
      { label: "韓文｜巴里深淵百科（Namu Wiki）", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EC%96%B4%EB%B9%84%EC%8A%A4/%EB%B0%94%EB%A6%AC" },
      { label: "韓服首日實戰影片參考", url: "https://www.youtube.com/watch?v=WDyfOkVUaT8" }
    ]
  },
  {
    id: "bari-temple",
    name: "巴里深淵 ②｜混沌神殿（尾王：維絲琪亞）",
    shortName: "巴里 ② 混沌神殿",
    bossLabel: "尾王：維絲琪亞",
    category: "abyss",
    status: "live",
    statusLabel: "現行 S1",
    typeLabel: "未滿 4 人可進",
    seasonTag: "S1｜公認最難關卡",
    summary: "巴里深淵翻車率最高的關卡。核心是小王引斧、祭壇打藍留紅、幻覺找三光斷招與殘血停手。",
    quickTitle: "混沌神殿・維絲琪亞",
    quickRows: [
      { room: "第一房", cue: "被斧兵點名，術士有盾", action: "移到術士後方，讓斧兵、術士、你排成一直線，引斧破盾。" },
      { room: "第二房", cue: "審判者點亮兩藍、兩紅祭壇", action: "全隊打掉兩座藍祭壇，留下紅祭壇。" },
      { room: "王房", cue: "全隊進入黑暗幻覺", action: "分頭收齊 3 道光，回場立刻集火破防，打斷全滅招。" },
      { room: "王房", cue: "水晶掛上紫盾", action: "由剛出幻覺、身上帶光的人優先拆水晶。" },
      { room: "王房", cue: "王約 10% 血，開始回血放大招", action: "停手退開，專心躲技能，等王自行扣血。" }
    ],
    meta: {
      entry: "Lv.85 完成第 3 章「籠罩王國的陰影」後，解完「前往另一個深淵」。入門 20K／困難 30K／非困 35K。",
      limits: "挑戰 10 分鐘，超時仍可通關，不影響進困難／非困。野團最常卡「幻覺出來沒斷招」與「殘血硬貪」",
      party: "入門至非困可獨自進場或用偶遇，沒有單人難度。僅入門可花 25 愛心幣帶 NPC。建議 1 補師＋高破防職業（出來斷全滅詠唱壓力大）",
      rewards: "入門至非困通關獎含秘術骰與 10 萬金幣。各難度首次限時通關另得魔石 50／80／100 顆（入門／困難／非困）及許願壺 3 個。重複通關有機會取得內弗隆雕像箱。"
    },
    chant: "連線站一直線引斧 → 祭壇打 2 藍留紅 → 進暗空間找 3 道光出來斷招 → 10% 停手閃大招",
    quickCallout: [
      "黑暗幻覺（最大滅團點）：全員進黑暗空間後迅速移動收齊「三道光」出來；一出來王就在詠唱全滅技，全隊立刻集火破防打斷！",
      "紫盾水晶只有帶光能打：第一次幻覺後場上生怪水晶會掛紫盾，必須由剛出幻覺、身上帶光的玩家清掉。",
      "殘血 10% 陷阱：王剩約 10% 血會回血並放超長全場大招，此時「直接停手往後閃躲」，等王隨時間自己扣血歸零即可通關。"
    ],
    phases: [
      { stage: "引斧破盾", text: "術士與狼人連線時，頭上被標記的人與狼人、術士站成一直線，讓狼人丟出的斧頭砸中術士破盾（入門約 4 下）。" },
      { stage: "藍紅祭壇", text: "審判者吸火亮起 2 藍 2 紅祭壇時，統一「擊碎兩座藍祭壇、保留紅祭壇」（碎紅祭壇會出高傷持續扣血地板）。" },
      { stage: "幻覺三光", text: "被關進黑暗幻覺馬上分頭收滿三道光出空間，出來第一時間把破防技全灌在王身上斷全滅詠唱。" },
      { stage: "水晶與收尾", text: "帶光狀態優先拆掉紫盾水晶防生強怪；血量壓到約 10% 觸發回血大招就專心躲技能，不要硬貪輸出。" }
    ],
    sources: [
      { label: "YouTube｜Raymond 巴里深淵三區實戰攻略（12/02）", url: "https://www.youtube.com/watch?v=3psTY_pgQGY" },
      { label: "巴哈｜台服巴里非困單通競速大樓", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=4080" },
      { label: "PTT｜台服巴里三區實戰心得", url: "https://www.pttweb.cc/bbs/mobile-game/M.1796376117.A.16D" },
      { label: "YouTube｜C.K.魁桑繁中解說・混沌神殿（韓服畫面）", url: "https://www.youtube.com/watch?v=YBzTbvFQNAY&t=124s" },
      { label: "台服公告｜前置任務與限時獎勵", url: "https://forum.nexon.com/MabinogiMobileTW/board_view?board=7127&thread=3586805" },
      { label: "台服攻略｜超時與每週獎勵", url: "https://mabinogimobile.nipponhashi.com/guides/bari-abyss-time-challenge-1217/" },
      { label: "台服 12/2 巴里深淵開放公告", url: "https://erinn.tw/notices/3582716" },
      { label: "韓文｜巴里三區開荒（Inven）", url: "https://www.inven.co.kr/board/mabimo/6366/591" },
      { label: "韓文｜巴里深淵百科（Namu Wiki）", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EC%96%B4%EB%B9%84%EC%8A%A4/%EB%B0%94%EB%A6%AC" }
    ]
  },
  {
    id: "bari-altar",
    name: "巴里深淵 ③｜復活祭壇（尾王：內弗隆）",
    shortName: "巴里 ③ 復活祭壇",
    bossLabel: "尾王：內弗隆",
    category: "abyss",
    status: "live",
    statusLabel: "現行 S1",
    typeLabel: "未滿 4 人可進",
    seasonTag: "S1｜2026/12/02 開放",
    summary: "巴里深淵第三區。節奏偏明確，抓好結晶輪替、拉開吐息與尾王撿「啟示之槍」破防即可。",
    quickTitle: "復活祭壇・內弗隆",
    quickRows: [
      { room: "第一房", cue: "守門員輪流結晶化、出扇形吐息", action: "集火沒結晶的守門員，被吐息點名就往沒隊友的一側帶。" },
      { room: "第二房", cue: "方塊怪與十字雷射", action: "打滿方塊的破防條，讓十字雷射避開隊友。進王前坐營火補復活與變身。" },
      { room: "王房", cue: "啟示之槍落地", action: "先躲落點，撿槍後按 1 技擲向王，累計命中 3 次可破防。" },
      { room: "王房", cue: "煉獄與旋轉雷射", action: "退到外圈跟著雷射方向跑，順路拆 3 座祭壇。" }
    ],
    meta: {
      entry: "Lv.85 完成第 3 章「籠罩王國的陰影」後，解完「前往另一個深淵」。入門 20K／困難 30K／非困 35K。",
      limits: "挑戰 10 分鐘，超時仍可通關，不影響進困難／非困。進王房前務必在營火補滿復活與變身次數",
      party: "入門至非困可獨自進場或用偶遇，沒有單人難度。僅入門可花 25 愛心幣帶 NPC。建議 1 補師＋至少 1 遠程（方便安全撿槍與拉頭）",
      rewards: "入門至非困通關獎含秘術骰與 10 萬金幣。各難度首次限時通關另得魔石 50／80／100 顆（入門／困難／非困）及許願壺 3 個。重複通關有機會取得內弗隆雕像箱。"
    },
    chant: "打未結晶守門員 → 吐息拉開隊友 → 進王前補營火 → 躲旋轉雷射＋撿啟示之槍丟王破防",
    quickCallout: [
      "進王房前先烤營火：記得在王房前營火補滿復活次數與聖騎士變身次數再觸發開怪。",
      "尾王旋轉雷射（煉獄）：雷射啟動時專心順方向跑位閃避，不要硬站原地吃滿多段傷害。",
      "啟示之槍破防：場上出現「啟示之槍」時主動撿起投擲命中內弗隆，可快速削減破防條創造安全輸出窗。"
    ],
    phases: [
      { stage: "雙守門員", text: "兩隻守門員會輪流進入「結晶化」無敵／減傷狀態，集中火力打沒結晶的那隻。" },
      { stage: "扇形吐息", text: "被扇形吐息鎖定的玩家主動轉身或拉往空曠側，不要把吐息掃進隊友輸出堆。" },
      { stage: "王房營火", text: "清完前置方塊怪與小怪後，先在王房前營火重置復活與變身狀態再進場。" },
      { stage: "內弗隆尾王", text: "閃避旋轉雷射（煉獄）與大範圍紅圈，看準時機撿取「啟示之槍」投擲破防後集中灌傷。" }
    ],
    sources: [
      { label: "YouTube｜Raymond 巴里深淵三區實戰攻略（12/02）", url: "https://www.youtube.com/watch?v=3psTY_pgQGY" },
      { label: "巴哈｜台服巴里非困單通競速大樓", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=4080" },
      { label: "PTT｜台服巴里三區實戰心得", url: "https://www.pttweb.cc/bbs/mobile-game/M.1796376117.A.16D" },
      { label: "YouTube｜C.K.魁桑繁中解說・復活祭壇（韓服畫面）", url: "https://www.youtube.com/watch?v=YBzTbvFQNAY&t=209s" },
      { label: "台服公告｜前置任務與限時獎勵", url: "https://forum.nexon.com/MabinogiMobileTW/board_view?board=7127&thread=3586805" },
      { label: "台服攻略｜超時與每週獎勵", url: "https://mabinogimobile.nipponhashi.com/guides/bari-abyss-time-challenge-1217/" },
      { label: "台服 12/2 巴里深淵開放公告", url: "https://erinn.tw/notices/3582716" },
      { label: "韓文｜巴里三區開荒（Inven）", url: "https://www.inven.co.kr/board/mabimo/6366/591" },
      { label: "韓文｜巴里深淵百科（Namu Wiki）", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EC%96%B4%EB%B9%84%EC%8A%A4/%EB%B0%94%EB%A6%AC" }
    ]
  },

  // ==================== 現行團本 ====================
  {
    id: "glas-raid",
    name: "格里斯貝恩（8 人團本・非常困難）",
    shortName: "格里斯貝恩（8 人）",
    bossLabel: "8 人團本・非困",
    category: "raid",
    status: "live",
    statusLabel: "現行團本",
    typeLabel: "8 人團本",
    seasonTag: "S0 延續至 S1｜★6 武器附魔來源",
    summary: "經典 8 人團本。非常困難共用僅 6 復活，最大翻車點是「紅落雷交疊即死」與「沒輪流撞黃球」。",
    quickTitle: "格里斯貝恩・非常困難",
    quickRows: [
      { room: "分攤", cue: "飢渴之刃鎖定最遠的人", action: "被點名者站在人群後方，讓隊伍一起分攤扇形傷害。" },
      { room: "接烙印", cue: "玩家被紅色五芒星點名", action: "由坦或硬前排接烙印，其餘人保持距離。" },
      { room: "散開", cue: "身上出紅色落雷圈", action: "立刻散開，避免 3 人以上的圈重疊。" },
      { room: "清球", cue: "隕石落地後留黃色光球", action: "把隕石引到場邊，隊員輪流清球，避免同一人連撞疊層。" },
      { room: "破防", cue: "石像鬼死後留下暗紅地毯", action: "立刻踩地毯疊層，王破防後交覺醒、絕招與酸彈。" }
    ],
    meta: {
      entry: "8 人團隊副本（入門／困難／非常困難）",
      limits: "限時約 10 分鐘｜非常困難全隊共用復活僅 6 次",
      party: "需坦／近戰接烙印、遠程站人群後接扇形分攤、全隊備酸性手榴彈",
      rewards: "★6 武器附魔卷軸自選（無意識／火焰等，120 證明）與團本材料"
    },
    chant: "遠程站人群後分攤 → 紅雷圈別 3 人黏一起 → 輪流每分鐘撞 1 顆黃球 → 殺石像鬼 2 秒內搶踩暗紅地毯破防",
    quickCallout: [
      "紅色落雷圈（最高滅團率）：3 名以上玩家交疊時「無視無敵直接秒殺」；分攤結束或被彈飛走回王身邊時最容易疊死，務必自主散開！",
      "黃色光球地雷：火球隕石中心留黃球，靠近掛 1 分鐘火傷加倍 Debuff、疊 3 層即死。全隊每分鐘「輪流去撞掉 1 顆」清走位空間。",
      "石像鬼暗紅地毯（2～3 秒消失）：非常困難下擊殺石像鬼留下的暗紅地毯若 2～3 秒沒人踩就會消失，務必立刻踩踏疊層逼王破防，再把大招與酸彈全灌在破防期。"
    ],
    phases: [
      { stage: "飢渴之刃", text: "王鎖定最遠玩家施放強制命中扇形分攤（無視無敵）。遠程／補師務必站人群正後方，讓全隊一起吃進扇形分傷。" },
      { stage: "毀滅烙印", text: "點名紅色五芒星後王會瘋狂追殺該目標；由最硬的坦克或前排主動靠近接走烙印，其他輸出不要靠近誤搶。" },
      { stage: "紅雷與火球", text: "平時保持社交距離防紅雷 3 人疊炸；火球盡量引到場邊，並由不同隊員輪流每分鐘撞掉 1 顆黃光球。" },
      { stage: "石像鬼破防", text: "出灰色石像鬼立刻清掉，2～3 秒內搶踩暗紅地毯拿「預定的終末」逼王下跪；破防後負面轉高額增傷，全隊交覺醒、大招與酸彈。" }
    ],
    sources: [
      { label: "YouTube｜非常困難機制解說：紅圈、隕石地雷", url: "https://www.youtube.com/watch?v=mCNmxpztVPk" },
      { label: "巴哈｜台服困難 8 人分階段攻略", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=2373" },
      { label: "巴哈｜台服入門／困難單人與 8 人圖文", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=1781&tnum=11" },
      { label: "韓文｜團本百科（Namu Wiki）", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EB%A0%88%EC%9D%B4%EB%93%9C" }
    ]
  },
  {
    id: "white-succubus",
    name: "白魅魔／黑魅魔（4 人團本）",
    shortName: "白魅魔（4 人）",
    bossLabel: "4 人外傳團本",
    category: "raid",
    status: "live",
    statusLabel: "現行團本",
    typeLabel: "4 人團本",
    seasonTag: "S0 延續至 S1｜★8 防具附魔掉落",
    summary: "高強度 4 人機制本。核心不是純搶傷害，而是「AB 兩組輪流入夢」＋「內外場同步破防」。",
    quickTitle: "白魅魔／黑魅魔",
    quickRows: [
      { room: "開打前", cue: "4 人團進場", action: "先分 A、B 兩組，每組 2 人並安排能打破防的人。" },
      { room: "入夢", cue: "夢境的邀請、紅玫瑰圈出現", action: "輪到的兩人進圈入夢，另一組留外場。下一輪換組。" },
      { room: "外場", cue: "出現惡夢之影、紫玫瑰飛向睡著隊友", action: "先清兩隻惡夢之影，並替睡著的隊友擋紫玫瑰。" },
      { room: "夢境", cue: "外場清掉惡夢之影", action: "內場集中打滿黑魅魔的破防條，破防後會回到現實。" },
      { room: "回場", cue: "白魅魔碎鏡並詠唱召喚", action: "全隊在 20 秒內把破防打滿，打斷召喚。" }
    ],
    meta: {
      entry: "4 人團隊副本（建議開麥或進場先報 AB 組）",
      limits: "8 分鐘強制狂暴召喚黑魅魔｜出夢後 90 秒「失眠」無法連進",
      party: "進場先分 A 組（2 人）／B 組（2 人），每組至少配 1 名破防主力",
      rewards: "★8 防具附魔卷軸（藤蔓等）與魅魔團本獎勵"
    },
    chant: "分好 AB 組輪流入夢 → 外場先殺 2 隻惡夢之影＋肉身擋紫花 → 內場打滿黑魅魔破防 → 回現實 20 秒內斷白魅魔",
    quickCallout: [
      "開打前先分組：每 90 秒循環一次入夢且出夢帶 90 秒失眠 CD，必須 A／B 兩組輪流進紅玫瑰圈（80% 血觸發第一輪）。",
      "外場沒殺影＝內場打不動：外場 2 人必須優先清掉 2 隻「惡夢之影」，每殺 1 隻才會幫夢裡隊友疊破防增傷，否則夢內根本破不了黑魅魔！",
      "關鍵 20 秒斷招：內場破防彈回現實後，白魅魔免疫一般傷害只吃破防，全隊 20 秒內務必打滿破防條；失敗會招出黑魅魔點名即死處決。"
    ],
    phases: [
      { stage: "紅玫瑰入夢", text: "白魅魔瞬移中央鎖定最遠目標射紅玫瑰。該輪組別 2 人站進生成的紅圈入夢，另外 2 人遠離紅線與紅圈。" },
      { stage: "外場三件事", text: "① 拉開白魅魔保護睡著隊友；② 第一時間擊殺 2 隻「惡夢之影」替內場疊破防增傷；③ 肉身擋下追蹤睡著隊友的「紫玫瑰」。" },
      { stage: "夢境破防", text: "內場 2 人等外場清完影後全力灌破防技打滿黑魅魔破防條，成功即彈回現實並獲得高額破防增傷 Buff。" },
      { stage: "20 秒斷招", text: "白魅魔碎鏡進入「惡夢的顯現」（只吃破防），全隊 20 秒內打滿破防打斷召喚；若王剩極少血且黑魅魔已出來，可拼發呆期硬灌尾血。" }
    ],
    sources: [
      { label: "YouTube｜C.K.魁桑台服實戰機制解說", url: "https://www.youtube.com/watch?v=7Inoocc-BN0" },
      { label: "巴哈｜黑白魅魔攻略與台服 9/21 實戰", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=2967&tnum=1" },
      { label: "繁中圖文｜白魅魔台服第一週實測", url: "https://mabinogimobile.nipponhashi.com/guides/white-succubus-raid/" },
      { label: "韓文｜團本百科（Namu Wiki）", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EB%A0%88%EC%9D%B4%EB%93%9C" }
    ]
  },

  // ==================== 未來視前瞻 ====================
  {
    id: "tabartas-raid",
    name: "塔巴勒塔斯（8 人團本・韓服 S1 前瞻）",
    shortName: "塔巴勒塔斯（前瞻）",
    bossLabel: "8 人大型團本",
    category: "raid",
    status: "upcoming",
    statusLabel: "韓服前瞻",
    typeLabel: "8 人團本",
    seasonTag: "台服未開放｜韓服 2025/11/13",
    summary: "S1 中後期 8 人大型團本（巨神碎片唯一防具＆超越刻印來源）。韓服機制先備查，台服開放後再核對數值。",
    quickTitle: "塔巴勒塔斯・韓服前瞻",
    quickRows: [
      { room: "開打前", cue: "8 人組隊", action: "先排好扛圈輪序，並分左、右各 4 人。" },
      { room: "扛圈", cue: "王蓄力，地上出大紅／黃圈", action: "照順序派人進圈扛，身上已有崩潰層數的人先換下。" },
      { room: "約 70%", cue: "王回中央無敵，灑出魔力球", action: "全隊停手分頭撿球，近戰清內側，遠程清外圍。" },
      { room: "後半", cue: "紅線把場地切成兩半", action: "按預分的左右隊站位，各側先清小怪，再拆解除無敵的裝置。" }
    ],
    meta: {
      entry: "8 人團隊副本（入門／困難；台服開放日待公告）",
      limits: "限時約 10 分鐘（超時狂暴）｜共用復活 20 次",
      party: "需事前安排「輪流扛圈順序」與後半段「左右 4／4 分隊」",
      rewards: "巨神碎片唯一防具（蒼白閃光／搖曳之火）、超越刻印材料"
    },
    chant: "紅黃大圈輪流進去扛（防崩潰疊滿即死）→ 70% 全場吃光球別漏 → 紅線分場 4/4 先清小怪再拆裝置",
    quickCallout: [
      "踐踏大圈（必須有人吃）：王蓄力生成巨大紅／黃圈並提示「需有人擋下」時，至少 1 人必須進圈扛招防全滅；但會疊「崩潰」Debuff，疊滿（入門 2→3 層即死、困難更嚴）會直接倒，務必輪流分擔！",
      "70% 全場吃魔力球：王移至中央無敵並灑出滿地光球，時限內須全數撿完（近戰近處、遠程外圍）；每漏 1 顆都會大幅強化接下來的全圖炸傷。",
      "後半紅線分場（4／4）：戰場被紅線切半後左右分隊，先清掉各自區域召喚小怪，再集火破壞無敵解除後的魔力裝置。"
    ],
    phases: [
      { stage: "輪流扛踐踏", text: "出現蓄力紅黃大圈時由預排坦克／高防隊員輪流進圈接招，盯緊自己「崩潰」層數切勿連扛至即死。" },
      { stage: "70% 吃球", text: "王中央無敵灑球後全體立刻停手跑圖吃光所有魔力球，避免殘留光球導致全圖 AOE 滅團。" },
      { stage: "紅線 4/4 分隊", text: "場地分割後兩側各 4 人先清召喚小怪、再同步集火擊破魔力裝置（火力不均時先清完一側再支援）。" },
      { stage: "常規與困難", text: "遠程擴散砲擊須前後調距離或貼近王身盲區（左右跑躲不掉）；困難模式另增紫圈外放、藍線貼近等進階聯動。" }
    ],
    sources: [
      { label: "巴哈｜塔巴勒塔斯機制繁中試翻（韓服前瞻）", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=2485&tnum=2" },
      { label: "韓服 2025/11/13 塔巴勒塔斯更新公告", url: "https://mabinogimobile.nexon.com/News/Update/3219468" },
      { label: "韓文｜團本百科（Namu Wiki）", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EB%A0%88%EC%9D%B4%EB%93%9C" }
    ]
  },

  // ==================== 歷史封存（S0 瑪斯深淵三區） ====================
  {
    id: "math-ruins",
    name: "瑪斯深淵 ①｜沉沒的遺跡（尾王：雷布納克）",
    shortName: "瑪斯 ① 沉沒的遺跡",
    bossLabel: "尾王：雷布納克（S0 封存）",
    category: "abyss",
    status: "archived",
    statusLabel: "S0 歷史封存",
    typeLabel: "未滿 4 人可進",
    seasonTag: "S0｜2026/12/02 已由巴里接棒",
    summary: "S0 瑪斯深淵第一區（韓：가라앉은 유적）。重點是全程必須有人貼王防全滅技、最遠毒圈外放與 2 房走廊躲大招。",
    quickTitle: "沉沒的遺跡・雷布納克",
    quickRows: [
      { room: "第一房", cue: "第二波出現跳舞鼠人", action: "先殺跳舞的狂亂拳鬥鼠人，切掉小怪的攻防光環。" },
      { room: "第二房", cue: "亡靈劍士與咒術師同場", action: "一人拉住劍士，其餘人先打咒術師。" },
      { room: "第二房", cue: "任一隻降到約三分之二血", action: "往 12 點或 6 點方向的窄走廊躲大招。" },
      { room: "王房", cue: "坦被擊飛；最遠玩家被毒點名", action: "隊友立刻補位貼王，被點名的人把毒帶到外圍。" },
      { room: "王房", cue: "殘血鑽地，地上出直線預警", action: "朝預警線兩側閃，等王出土再輸出。" }
    ],
    meta: {
      entry: "S0 Lv.65＋［向那深邃黑暗的彼端］（已於 2026/12/02 下架封存）",
      limits: "限時 10 分鐘｜因尾王遁地無敵時間長，為三區中 DPS 壓力最高關",
      party: "4 人小隊（須配置近戰／坦穩定貼王，並備 1 名補師）",
      rewards: "原 S0 深淵化石與 6★ 傳說符文來源（現行改由巴里深淵接替）"
    },
    chant: "1 房先殺跳舞鼠斷光環 → 2 房拉劍士集火咒術師、大招躲 12/6 點走廊 → 尾王隨時有人貼身＋遠程拉毒到外圍",
    quickCallout: [
      "全程必須有人貼王（最大滅團點）：尾王雷布納克若偵測場上所有人都離太遠，會直接施放「全畫面秒殺技」；被擊飛或近戰倒地時，隊友務必第一時間補位貼身。",
      "最遠玩家毒圈（溶解液）：王會點名「距離最遠的玩家」吐出超大範圍毒液，被標記者主動拉到場地邊緣外圍放毒，避免汙染輸出動線。",
      "2 房雙王 2/3 血大招：亡靈劍士與咒術師任一降至 2/3 血時會同步放直線亡靈浪潮＋大圓劍舞（困難以上還會強制拉中），全員立刻撤入 12 點或 6 點鐘狹窄走廊躲避。"
    ],
    phases: [
      { stage: "1 房鼠人", text: "第 2 波優先集火後方跳舞的「狂亂拳鬥鼠人」，斷掉牠給全場小怪的攻防光環；遠程勿離隊過遠免被泥怪孤立集火。" },
      { stage: "2 房雙王", text: "1 人拉住亡靈劍士、其餘 3 人集火咒術師；2/3 血全場大招往 12／6 點鐘走廊閃避，劍士殘血盾擊後會接快速 3 連扇形斬須繞側背。" },
      { stage: "王房營火", text: "清完 2 房後記得與王房前的營火互動坐下，重置全隊復活次數與變身狀態再開王。" },
      { stage: "尾王雷布納克", text: "近戰／坦死貼王身防遠距秒殺，遠程把溶解液毒圈引到場邊；殘血鑽地 5 次直線衝撞看地面預警線橫向閃躲，把握落地窗全灌輸出防超時。" }
    ],
    sources: [
      { label: "YouTube｜台服深淵遺跡通關教學", url: "https://www.youtube.com/watch?v=dhGkn8sU5ys" },
      { label: "巴哈｜瑪斯深淵三關攻略", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=1560" },
      { label: "台服 12/2 瑪斯結束與巴里開放公告", url: "https://erinn.tw/notices/3582716" },
      { label: "台服瑪斯深淵改版官方公告", url: "https://tw.nexon.com/mabinogimobile/home/news/update/3510984" },
      { label: "巴哈姆特尾王機制心得（snA=1333）", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=1333" },
      { label: "SouNova 瑪斯深淵圖文筆記", url: "https://forum.sounova.com/game/T3W5mYCXyIPC" },
      { label: "韓媒 Gameple 深淵三區通關指南", url: "https://www.gameple.co.kr/news/articleView.html?idxno=212532" },
      { label: "Namu Wiki 瑪斯深淵百科", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EC%96%B4%EB%B9%84%EC%8A%A4/%EB%A7%88%EC%8A%A4" }
    ]
  },
  {
    id: "math-altar",
    name: "瑪斯深淵 ②｜崩塌的祭壇（尾王：特里烏爾／土裡巫）",
    shortName: "瑪斯 ② 崩塌的祭壇",
    bossLabel: "尾王：特里烏爾（S0 封存）",
    category: "abyss",
    status: "archived",
    statusLabel: "S0 歷史封存",
    typeLabel: "未滿 4 人可進",
    seasonTag: "S0｜2026/12/02 已由巴里接棒",
    summary: "S0 瑪斯深淵第二區（韓：무너진 제단／트리울）。核心是只打血量最高本體鼠、黑水借刀清小怪與頭頂雷雲全員散開。",
    quickTitle: "崩塌的祭壇・特里烏爾",
    quickRows: [
      { room: "第一房", cue: "後排審判者與鼠人分身", action: "先殺審判者。第二波清鋼鐵魚叉，鼠人只打血量最高的本體。" },
      { room: "第二房", cue: "毒蛇上黃箭靶、場上出蛛網", action: "被點名的人繞場拉蛇，其餘人避開蛛網清怪。" },
      { room: "王房", cue: "黑水出現，小怪追最遠的人", action: "被追的人繞黑水走，把小怪引進黑水清掉。" },
      { room: "王房", cue: "頭頂出現雷雲", action: "全員立刻四散，避免落雷範圍相疊。" }
    ],
    meta: {
      entry: "S0 Lv.65＋［向那深邃黑暗的彼端］（已於 2026/12/02 下架封存）",
      limits: "限時 10 分鐘｜野團最容易在「錯殺分身鼠」與「雷雲重疊秒殺」翻車",
      party: "4 人小隊（建議 1 補師＋機動遠程負責拉黑水小怪）",
      rewards: "原 S0 深淵化石與 6★ 傳說符文來源（現行改由巴里深淵接替）"
    },
    chant: "1 房先殺審判者＋只打血最高本體鼠 → 2 房蛇點名繞場＋避蛛網 → 尾王引小怪進黑水融掉 → 雷雲立刻四散",
    quickCallout: [
      "審判之雷（頭頂烏雲・最大滅團點）：全員頭頂出現雷雲後會降下大範圍落雷，隊友範圍「重疊會直接疊傷秒殺」；務必立刻向四方散開，來不及時交覺醒無敵或減傷藥水硬扛。",
      "黑水借刀清小怪：尾王召喚小怪時會點名最遠玩家；玩家切勿硬踩黑紫色黑水，但要把追蹤自己的小怪「引進黑水圈內」快速融化清理。",
      "1 房鼠人辨真身：只集火「血量明顯最高的那隻本體鼠人」，誤殺分身會炸出海量小老鼠拖垮時間（不慎生鼠可拉去吃鋼鐵魚叉怪的攻擊借刀清掉）。"
    ],
    phases: [
      { stage: "1 房本體鼠", text: "第 1 波先殺後排會上 Buff 的「幽靈鎧甲審判者」；第 2 波先清「狂氣鋼鐵魚叉」，並只打血量最高的掘地鼠人本體，別誤砍分身。" },
      { stage: "2 房蛇與蜘蛛", text: "毒蛇會給 1 人上金／黃色箭靶標記施放近秒殺「撕咬」，被點名人專心繞場拉開不貪刀；其餘隊友避開大幅降速的蜘蛛網迅速集火清場。" },
      { stage: "王房黑水引怪", text: "尾王特里烏爾鋪設黑雨／黑水圈並召喚泥沼小怪，由被標記的最遠玩家將小怪繞進黑水區域融掉，避免場上小怪越堆越多。" },
      { stage: "審判雷雲散開", text: "全員頭頂冒雷雲即刻停手四散，保持個人安全半徑不交疊；搭配王房前營火重置復活次數保留容錯。" }
    ],
    sources: [
      { label: "巴哈｜瑪斯深淵三關攻略", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=1560" },
      { label: "YouTube｜崩塌的祭壇短片", url: "https://www.youtube.com/shorts/abIJvbnVZ1c" },
      { label: "台服 12/2 瑪斯結束與巴里開放公告", url: "https://erinn.tw/notices/3582716" },
      { label: "台服瑪斯深淵改版官方公告", url: "https://tw.nexon.com/mabinogimobile/home/news/update/3510984" },
      { label: "韓服崩塌祭壇特里烏爾專文（Inven）", url: "https://www.inven.co.kr/board/mabimo/6366/170" },
      { label: "SouNova 瑪斯深淵解鎖與規則整理", url: "https://forum.sounova.com/game/DOgBRohkluZ1" },
      { label: "MabiTW 瑪斯深淵速查頁", url: "https://mabitw.com/abyss" },
      { label: "Namu Wiki 瑪斯深淵百科", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EC%96%B4%EB%B9%84%EC%8A%A4/%EB%A7%88%EC%8A%A4" }
    ]
  },
  {
    id: "math-hall",
    name: "瑪斯深淵 ③｜毀滅的殿堂（尾王：斯卡斯）",
    shortName: "瑪斯 ③ 毀滅的殿堂",
    bossLabel: "尾王：斯卡斯（S0 封存）",
    category: "abyss",
    status: "archived",
    statusLabel: "S0 歷史封存",
    typeLabel: "未滿 4 人可進",
    seasonTag: "S0｜2026/12/02 已由巴里接棒",
    summary: "S0 瑪斯深淵最終區（韓：파멸의 전당／적월의 스카스）。重點是飛錘撞怪破盾、雙王拉開打、繞背躲紅霜與殘血甜甜圈集合。",
    quickTitle: "毀滅的殿堂・斯卡斯",
    quickRows: [
      { room: "第一房", cue: "旋轉飛錘、小怪有減傷盾", action: "先清咒術師，引飛錘撞小怪破盾再清場。" },
      { room: "第二房", cue: "巨魔與另一隻小王同場", action: "一人拉開巨魔，其他人先集火另一隻。" },
      { room: "王房", cue: "王後退或瞬移，準備放紅霜", action: "立刻繞背或拉遠，避開正面半月斬。" },
      { room: "王房", cue: "出現暗影分身", action: "立刻轉火清分身，避免多隻一起放招。" },
      { room: "王房", cue: "殘血出外紅內空的甜甜圈", action: "往空心安全區集合，留意外圈爆炸範圍。" }
    ],
    meta: {
      entry: "S0 Lv.65＋［向那深邃黑暗的彼端］（已於 2026/12/02 下架封存）",
      limits: "限時 10 分鐘｜瑪斯三區中機制最密集、走位容錯要求最高關卡",
      party: "4 人小隊（須 1 名坦／近戰拉巨魔分開雙王，補師穩團血）",
      rewards: "原 S0 深淵化石與 6★ 傳說符文來源（現行改由巴里深淵接替）"
    },
    chant: "1 房引飛錘撞小怪破盾 → 2 房巨魔與收割者拉開打 → 尾王微退立刻繞背躲紅霜 → 清暗影分身＋殘血甜甜圈集合",
    quickCallout: [
      "紅霜半月即發技：尾王斯卡斯微向後退或瞬移後會對前方施放極快半圓高傷「紅霜」，切勿盲目追臉，看到動作立刻繞到王背後或拉遠閃開。",
      "殘血甜甜圈紅圈／多重炸彈（最大滅團點）：低血量點名放出「外紅內空心」大圈或多重炸彈時，依圈型讓隊友於中央空心安全區重疊集合（或遠離外圈爆區），切忌亂跑互炸。",
      "1 房飛錘減傷盾＆尾王分身：1 房飛錘會給小怪上高額減傷（打只跳個位數），先集火或引飛錘撞怪破盾；尾王召喚的暗影分身會持續放招干擾，出現即優先轉火清除。"
    ],
    phases: [
      { stage: "1 房飛錘破盾", text: "優先處理施放地板的泥沼咒術師，並集火或引誘旋轉「狂氣飛錘」去撞擊小怪，解除小怪高額減傷護盾後再一併清光。" },
      { stage: "2 房雙王分離", text: "面對巨魔（食人魔）與收割者／法師組合時，由坦或 1 名隊員把巨魔拉開繞大圈，避免雙重 AOE 疊炸，其餘 3 人先集火收掉另一隻。" },
      { stage: "紅霜與紅風暴", text: "斯卡斯瞬移或後退準備放前方半月「紅霜」立刻繞背閃避；「紅風暴」會點名最遠玩家生成風暴圈，被點名人主動引到場邊角落放置。" },
      { stage: "分身與甜甜圈", text: "場上出現暗影分身優先清理防越疊越多；殘血階段出現甜甜圈紅圈／多重炸彈時，全隊（或坦外 3 人）統一於安全核心集合或同步位移保命。" }
    ],
    sources: [
      { label: "YouTube｜毀滅的殿堂通關畫面", url: "https://www.youtube.com/watch?v=kypouhTp2ok" },
      { label: "巴哈｜毀滅殿堂機制討論", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=2068" },
      { label: "巴哈｜瑪斯深淵三關攻略", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=1560" },
      { label: "台服 12/2 瑪斯結束與巴里開放公告", url: "https://erinn.tw/notices/3582716" },
      { label: "台服瑪斯深淵改版官方公告", url: "https://tw.nexon.com/mabinogimobile/home/news/update/3510984" },
      { label: "韓服毀滅殿堂斯卡斯專文（Inven）", url: "https://www.inven.co.kr/board/mabimo/6366/171" },
      { label: "巴哈姆特尾王機制心得（snA=1333）", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=1333" },
      { label: "SouNova 瑪斯深淵圖文筆記", url: "https://forum.sounova.com/game/T3W5mYCXyIPC" },
      { label: "韓媒 Gameple 深淵三區通關指南", url: "https://www.gameple.co.kr/news/articleView.html?idxno=212532" },
      { label: "Namu Wiki 瑪斯深淵百科", url: "https://namu.wiki/w/%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC/%EC%96%B4%EB%B9%84%EC%8A%A4/%EB%A7%88%EC%8A%A4" }
    ]
  }
];
