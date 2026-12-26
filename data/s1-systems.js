// 台服 S1 核心系統。韓服先行內容獨立標示，查證日 2026-12-09。
const S1_UPDATE_SOURCE = {
  label: "台服 11/25 更新日誌",
  url: "https://tw.nexon.com/mabinogimobile/home/news/update/3586805"
};
const S1_MASTER_BADGE_UNLOCK = "角色 Lv.85＋達成職等 65，完成「躍進的證明」後向艾明馬夏的艾頓兌換，每枚大師徽章用 5 枚職業大師勳章。";

const S1_SYSTEM_GUIDES = {
  linkWeapon: {
    title: "熟練連結｜副武器試算", status: "台服 12/16",
    summary: "其他職業達 Lv.45 後，系統從符合條件的副武器挑選基本攻擊力與符文追加攻擊力合計最高者。請填武器卡片上的兩個分項。",
    detailLabel: "哪些數字要算？",
    points: ["基本與符文追加各自比較，副武高出的部分各取 40%，負差不扣分。星數及強化階段的固定獎勵全額另加。","屬性倍率額外傷害、附魔、寶石和符文特效均不計入。切換主職後要重選主副武器。"],
    sources: []
  },
  petGear: {
    title: "寵物裝備與性能改善", status: "台服操作核對",
    summary: "寵物裝備於 12/16 開放。比較兩件裝備時先固定出戰寵物、職業與其他增益，分別記錄換裝前後的角色面板。",
    detailLabel: "換裝與消耗材料前",
    points: ["先分清寵物自身能力和角色面板變化。只有寵物數值改變時，不直接折算成角色增傷。","裝備性能改善另看操作預覽。確認目標部位、稀有度、強化、符文與刻印，孔數和分解返還沒顯示就先保留舊件。","韓服有同職一般徽章改善至大師徽章的做法，台服繼承項目依當次預覽。"],
    sources: [S1_UPDATE_SOURCE]
  },
  paladin: {
    title: "聖騎士變身",
    status: "台服已開放",
    summary: "主線完成「分歧的選擇」後解鎖。20 秒爆發留給破防窗口，也能用來撐過高壓階段。",
    detailLabel: "變身效果與使用時機",
    points: [
      "變身持續 20 秒，攻擊力 +5%、防禦力與最大體力各 +10%，每秒恢復 5% 體力。",
      "每區域可使用 1 次；副本有營火時，進王房前互動坐下可恢復使用次數。",
      "5 格聖物與光之痕跡的功能與開放狀態另見改版公告；以台服角色介面能操作的項目為準。"
    ],
    sources: [S1_UPDATE_SOURCE, { label: "台服 S1 專頁", url: "https://tw.nexon.com/mabinogimobile/20261125s1/" }]
  },
  memory: {
    title: "記憶刻印與符文之語",
    status: "台服已開放",
    summary: "想換效果就用記憶刻印，想從 ★7 升到 ★8 則看符文晉階。先確認基底已刻印且目標符文已登錄。",
    detailLabel: "登錄、覆刻與符文之語",
    points: [
      "未鑑定的符文先鑑定。分解或覆刻前，逐顆確認圖鑑是否已有記憶，以及能否在所選部位、星級和稀有度的刻印介面選到。",
      "★8 傳說與神話各自依同星級、同稀有度覆刻。例如用 ★8 傳說防具換另一顆同級防具效果，保留基底副詞條。確認預覽後再套用。S0 舊符文的回刻資格須另外確認。",
      "★8 傳說飾品記憶可湊符文之語。集滿一組後要手動選擇啟用，隨符文之語等級增加，最多啟用 5 組。"
    ],
    sources: [S1_UPDATE_SOURCE, { label: "繁中整理｜記憶刻印與符文之語", url: "https://mabinogimobile.nipponhashi.com/guides/s1-memory-engrave-runewords-1208/" }]
  },
  synthesis: {
    "title": "符文合成與晉階｜★7 → ★8",
    "status": "台服 S1",
    "summary": "先留好正在用的符文。湊同部位 3 顆 ★7 史詩，再到鍊金術晉階，目標是 ★8 傳說。",
    "detailLabel": "成功率、退料與碎片",
    "points": [
      "不加催化劑時成功率 10%。失敗退回其中 1 顆，另得同部位的 ★8 未知符文碎片 5 片。",
      "使用史詩催化劑，首次失敗會再試一次。合計成功或大成功 19%，兩次都失敗得 10 片。",
      "同角色、同部位集滿 100 片可換未知符文，結果隨機。一般符文碎片不能抵用。"
    ],
    "sources": [
      {
        "label": "台服晉階與碎片實例",
        "url": "https://mabinogimobile.nipponhashi.com/guides/s1-rune-8star-route-1208/"
      }
    ]
  },
  abyssStone: {
    "title": "深淵魔石與化石兌換",
    "status": "台服 12/2 起",
    "summary": "巴里戰利品的「深淵的魔石」先看茉莉的遺物交換所。想買史帝華的商品，再按缺額換變異化石。",
    "detailLabel": "先看商品，再換貨幣",
    "points": [
      "茉莉收深淵的魔石。想補特定部位，先確認箱子能否指定部位、能否自選符文，再決定是否抽隨機壺。",
      "史帝華的深淵商品改收變異的深淵化石。普通深淵化石和魔石都是 1 換 1，赤紅深淵的化石是 3 換 5。"
    ],
    "sources": [
      {
        "label": "巴里深淵公告｜商店及貨幣",
        "url": "https://erinn.tw/notices/3582716"
      }
    ]
  },
  changeJob: {
    "title": "轉職與換裝",
    "status": "同角色轉職",
    "summary": "想試新職業，先備妥對應武器和徽章，再從角色的「職業」頁切換。先保留原職整套裝備。",
    "detailLabel": "換職前後要檢查什麼",
    "points": [
      "先看目標職業的解鎖條件與職等，換上能用的武器、徽章後確認技能欄。",
      "逐顆比對飾品改造的技能與特化。先試打一輪，再決定是否重洗防具、寶石或投入強化。"
    ],
    "sources": [
      {
        "label": "繁中指南｜換職與累計職等",
        "url": "https://mabinogimobile.nipponhashi.com/guides/class-switch-rebirth/"
      }
    ]
  },
  pet: {
    "title": "寵物標籤與技能",
    "status": "同行寵物",
    "summary": "先確認同行寵物的主動技，再決定要縮短冷卻或補異常狀態。本體標籤與技能分開洗。",
    "detailLabel": "空白標籤、技能磁片與三反",
    "points": [
      "「變更標籤」用訓練用空白標籤改本體，不會重抽下面的技能。已有好技能時，可優先配合它的標籤。",
      "「技能設定」用訓練用技能磁片重抽可變技能。先核對要換的欄位，技能標籤與本體相符可獲得額外加成。",
      "「三反」是三格都用反射神經，搭配迅速標籤縮短寵物主動技冷卻。若靠寵物上毒觸發符文，先留中毒技能。"
    ],
    "sources": [
      {
        "label": "巴哈｜標籤與磁片操作",
        "url": "https://forum.gamer.com.tw/Co.php?bsn=32564&sn=6437"
      },
      {
        "label": "寵物與技能對照表",
        "url": "https://mabi.hongkongfootprint.com/2026/09/mabi-mobile-pet.html"
      }
    ]
  },
  mystic: {
    title: "秘術地下城與神話符文",
    status: "台服已開放",
    summary: "拿到次元鑰匙後做引導任務。在村莊使用鑰匙單人入場，刷秘術魔像拿刻印裝備。",
    detailLabel: "解鎖、鑰匙與掉落",
    points: [
      "取得首把鑰匙後做「通往其他次元的鑰匙」。鑰匙來源可查一般地下城、狩獵場、巴里深淵週戰利品與當期活動。",
      "鑰匙種類決定起始階級；秘術魔像戰鬥中可機率升階，結算依最後階級給對應的刻印裝備。",
      "要挑戰 ★8 神話，走秘術地下城的掉落路線。一般符文晉階配方的上限依官方機率表為準。"
    ],
    sources: [S1_UPDATE_SOURCE, { label: "繁中攻略｜台服鑰匙、魔像與神話掉落", url: "https://mabinogimobile.nipponhashi.com/guides/mythic-runes-mystic-dungeon-1125/" }]
  },
  mastery: {
    title: "職業等級與精靈的痕跡",
    status: "台服已開放",
    summary: "主力職先升到職等 65，換大師徽章並取得該職的等級稱號。",
    detailLabel: "勳章來源與升職等",
    points: [
      "各職等級達 25／35／45／55／65 各領 1 枚職業大師勳章。也可透過轉生取得勳章。",
      "精靈的痕跡可補已解鎖職業的經驗。先算主力距離 65 的成本，再決定要不要分配給其他職業領階段勳章。",
      S1_MASTER_BADGE_UNLOCK
    ],
    sources: [
      S1_UPDATE_SOURCE,
      { label: "星月酒館｜精靈的痕跡計算機", url: "https://starmoon.game-db.tw/tools/spirit-trace/" },
      { label: "繁中攻略｜台服解鎖條件", url: "https://mabinogimobile.nipponhashi.com/guides/unlock-gates/" }
    ]
  },
  equipment: {
    title: "藍月印章與附魔增幅",
    status: "台服已開放",
    summary: "先查引導任務的藍月印章箱。增幅碎片優先留給會長期穿的裝備與附魔。",
    detailLabel: "藍月印章、增幅與免費來源",
    points: [
      "先找「星辰與月亮的祝福」系列引導。第 1～3 步各給 1 個遙遠的藍月印章箱；背包有多顆時可先確認箱內可用部位。",
      "藍月印章可用於既有星辰印章的部位，會帶來額外能力。使用前比對目標部位、能力和預覽。",
      "附魔增幅應用在已附魔的裝備上。巴里深淵週戰利品含增幅碎片，各難度數量不同；隨機詞條與機率可查台服 NEXON NOW。"
    ],
    sources: [
      S1_UPDATE_SOURCE,
      { label: "NEXON NOW｜可能導向錯誤頁", url: "https://now.nexon.com/service/mabimobile-tw" },
      { label: "繁中整理｜藍月印章與增幅碎片來源", url: "https://mabinogimobile.nipponhashi.com/economy/" }
    ]
  },
  transcendence: {
    title: "超越刻印",
    status: "台服待公告・韓服參考",
    summary: "韓服先開傳說＋，兩週後才開傳說＋＋。先保留長期會用的基底與金幣，材料規格等台服正式日誌。",
    detailLabel: "韓服開放節奏與兩階成本",
    points: [
      "韓服在班克爾找鐵匠 NPC 操作。前置包含秘術地下城相關任務與塔巴勒塔斯取得的魔力迴路。",
      "超越強化符文的唯一效果，韓服公告列為必定成功。飾品與防具精華用量相同，使用的裝飾類型有別。",
      "以下成本取自韓服 2025/11/13 的傳說＋與 2025/11/27 的傳說＋＋日誌。"
    ],
    costs: [
      { slot: "武器／徽章", plus: "精華 ×5、刻印裝飾 ×1、20 萬", plusPlus: "精華 ×14、刻印裝飾＋ ×1、50 萬" },
      { slot: "飾品", plus: "精華 ×3、刻印裝飾 ×1、20 萬", plusPlus: "精華 ×8、刻印裝飾＋ ×1、50 萬" },
      { slot: "防具", plus: "精華 ×3、結附裝飾 ×1、20 萬", plusPlus: "精華 ×8、結附裝飾＋ ×1、50 萬" }
    ],
    sources: [
      { label: "韓服官方｜11/13 傳說＋（非韓語環境可能跳首頁）", url: "https://mabinogimobile.nexon.com/News/Update/3219468" },
      { label: "韓服官方｜11/27 傳說＋＋（非韓語環境可能跳首頁）", url: "https://mabinogimobile.nexon.com/News/Update/3272485" }
    ]
  }
};

const S1_MASTER_BADGE_NOTES = {
  "冰霜術士": {
    status: "台服玩家實測",
    effect: "強化被動 4。用蓄力 1 技消耗冰霜時，全技冷卻縮短 1 秒。",
    use: "搭北風＋疊霜，加快蓄力 1 的循環，也更容易支撐 3 技護盾。",
    source: { label: "巴哈｜台服冰霜術士徽章與飾品實測", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=3940" }
  },
  "修道士": {
    status: "台服玩家實測",
    effect: "信念之燈＋。消耗神聖力後觸發 15 秒引導的真言，基本攻擊傷害 +70%、攻速與移速 +30%、最終傷害 +10%。",
    use: "因果＋讓 1 技奔襲視為基本攻擊，可吃到基攻加成；搭雷震＋接 2 → 1。",
    source: { label: "YouTube｜GAooU 台服修道士實戰", url: "https://www.youtube.com/watch?v=ctuBAsFVzs8" }
  },
  "長弓兵": {
    status: "台服社群討論",
    effect: "大師徽章會影響尋心箭的冷卻與疊層節奏。",
    use: "先練習在尋心箭冷卻期間輸出，再比對回轉速度；秒數和層數以台服技能提示為準。",
    source: { label: "巴哈｜台服 S1 長弓配裝與徽章", url: "https://forum.gamer.com.tw/C.php?bsn=32564&snA=3860" }
  },
  "舞者": {
    status: "韓服資料・台服效果待實機",
    effect: "韓服「靈感＋」在獲得新靈感後強化第一招同色技；打同色技可疊爆擊率、追擊率各 +1%／層，每層各自計時。",
    use: "拿到紅色先看 3／2，藍色先看 1／4。台服數值和續層仍需實機比對。",
    source: { label: "韓文 Wiki｜靈感＋完整效果", url: "https://www.namu.moe/w/%EB%8C%84%EC%84%9C%28%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0%20%EB%AA%A8%EB%B0%94%EC%9D%BC%29#s-2.2.1.1" }
  },
  "大劍戰士": {
    status: "韓服 S1 資料・台服數值待實機",
    effect: "韓服 S1 資料記載強化猛攻被動，提高發動機會並增加報復層數。",
    use: "可用同一組飾品比較一輪的被動發動與報復層數，再判斷對循環的影響。",
    source: { label: "韓文｜S1 大師徽章效果整理", url: "https://angelling.tistory.com/464133?category=453248" }
  },
  "樂師": {
    status: "韓服 S1 資料・台服數值待實機",
    effect: "韓服 S1 資料記載永恆旋律的強化版在觸發 Moderato 時讓所有技能的冷卻縮短 2 秒。",
    use: "優先比對進入中速狀態後的技能回轉；台服正式名稱與秒數以遊戲提示為準。",
    source: { label: "韓文｜S1 大師徽章效果整理", url: "https://angelling.tistory.com/464133?category=453248" }
  },
  "格鬥家": {
    status: "韓服官方確認名稱・台服數值待實機",
    effect: "韓服官方已列出大師徽章被動「필살의 일격」，即會心一擊的強化版本。",
    use: "先用現有連續技與連招測觸發頻率，再決定為徽章調整接技。",
    source: { label: "韓服官方｜10/16 格鬥家徽章修正", url: "https://mabinogimobile.nexon.com/News/Update/3181933" }
  },
  "治癒師": {
    status: "韓服資料・台服數值待實機",
    effect: "韓服資料記載強化自動護盾被動（오토 실드 → 오토 실드+）。",
    use: "優先確認護盾觸發條件與保護對象，再評估團本承傷的差異。",
    source: { label: "韓文 Wiki｜治癒師被動與大師徽章", url: "https://wiki.kanotype.net/ko/%ED%9E%90%EB%9F%AC(%EB%A7%88%EB%B9%84%EB%85%B8%EA%B8%B0_%EB%AA%A8%EB%B0%94%EC%9D%BC)" }
  },
  "魔法師": {
    status: "台服 12/16 更新確認",
    effect: "「彈幕魔法組合」大師徽章於 12/16 平衡後，套用時技能傷害大幅調升 200%。",
    use: "魔法師達 Lv.65 後建議優先於艾明馬夏艾頓處兌換，直接拉高既有三元素循環輸出。",
    source: { label: "台服 12/16 更新日誌（巴哈彙整）", url: "https://forum.gamer.com.tw/B.php?bsn=32564" }
  },
  "暗黑術士": {
    status: "台服 12/16 實機確認",
    effect: "台服實機確認強化被動「渴望 → 渴望+」：使用「混沌的祭禮」時，「活著的影子」的攻擊力短暫大幅增加（韓服數值參考：6 秒內 +50%）。",
    use: "需 5 枚職業大師勳章兌換；轉職後優先留存精靈的痕跡衝職業 Lv.65 並配戴（配戴時職等達 20 即可解鎖絕招）。",
    source: { label: "台服 12/16 實機徽章商店＋韓服實裝公告", url: "https://mabinogimobile.nexon.com/News/Update/3181933" }
  }
};
