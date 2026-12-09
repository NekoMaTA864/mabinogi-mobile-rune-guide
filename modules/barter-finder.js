// 模組 4：以物易物雙向快查、生活週常／自動採集跳板、每週必買分組表與貨幣指南（純查表，不存個人進度）
window.BarterFinder = (() => {
  let app = null;
  let activeTown = '全部';
  let activeCat = '全部';
  let direction = 'all'; // 'all' | 'give' | 'get'
  let activeShopSection = 'all'; // 'all' | 'weekly' | 'myhome' | 'tokens' | 'currencies'

  let searchInput, dirGroup, townGroup, catGroup, countEl, tableBody;
  let lifeRoot, gatherRoot;
  let multInput, shopFilterGroup, shopGroupsRoot, goldTotalEl;

  const towns = ['全部', '提爾克納', '杜加德走廊', '杜巴頓', '班克爾', '艾明馬夏', '庫漢'];
  const cats = ['全部', '3 級設計圖', '催化劑與聖水', '生活材料', '戰鬥消耗品'];
  const dirs = [
    { id: 'all', label: '搜尋全部欄位' },
    { id: 'give', label: '手上有材料（查投入）' },
    { id: 'get', label: '想換此產物（查目標）' }
  ];
  const shopSections = [
    { id: 'all', label: '全部區塊' },
    { id: 'weekly', label: '每週必買' },
    { id: 'myhome', label: 'My Home 與解鎖' },
    { id: 'tokens', label: '貨幣與代幣' },
    { id: 'currencies', label: '幣種速查' }
  ];

  const numFmt = new Intl.NumberFormat('zh-Hant');
  const normalizeQuery = text => text.toLowerCase().replace(/煉/g, '鍊');

  function getTaipeiWeekdayName() {
    try {
      const wd = new Intl.DateTimeFormat('zh-Hant', {
        timeZone: 'Asia/Taipei',
        weekday: 'long'
      }).format(new Date());
      return wd; // e.g. '星期三'
    } catch (_) {
      return '';
    }
  }

  function renderTable() {
    const { el } = app;
    const q = normalizeQuery(searchInput.value.trim());
    const list = BARTER_DATA.filter(item => {
      if (activeTown !== '全部' && item.town !== activeTown) return false;
      if (activeCat !== '全部' && item.category !== activeCat) return false;
      if (!q) return true;
      if (direction === 'give') return normalizeQuery(item.give).includes(q);
      if (direction === 'get') return normalizeQuery(item.get).includes(q);
      return normalizeQuery([item.town, item.npc, item.give, item.get, item.category, item.note]
        .join(' ')).includes(q);
    });

    countEl.textContent = `符合 ${list.length} / ${BARTER_DATA.length} 條常用交換路線（涵蓋 6 大城鎮，冷門路線可點右側開啟完整外部手冊）`;
    tableBody.replaceChildren();

    if (!list.length) {
      const tr = tableBody.insertRow();
      const td = tr.insertCell();
      td.colSpan = 5;
      td.className = 'note-text';
      td.textContent = '找不到符合條件的交換路線，試著切換「搜尋全部欄位」或清空城鎮篩選。';
      return;
    }

    for (const item of list) {
      const tr = tableBody.insertRow();
      const locTd = el('td');
      locTd.append(el('strong', '', item.town), el('div', 'cell-sub', item.npc));

      const giveTd = el('td', '', item.needsScreenshot ? item.give : `${item.give} × ${item.giveQty}`);
      const getTd = el('td');
      const product = item.needsScreenshot ? item.get : `${item.get} × ${item.getQty}`;
      getTd.append(el('strong', '', product), el('div', 'cell-sub', item.category));

      const limTd = el('td', '', item.needsScreenshot ? '數量與限購待實機確認' : item.limit);
      const noteTd = el('td', 'note-text', item.note);
      tr.append(locTd, giveTd, getTd, limTd, noteTd);
    }
  }

  function renderLifeAndGather() {
    const { el } = app;

    // 1. 生活技能每週衝等 ＋ 庫漢漁夫週一～日交魚＆貓商人愛心幣
    if (lifeRoot && typeof LIFE_DAILY_GUIDE !== 'undefined') {
      lifeRoot.replaceChildren();
      const card = el('article', 'econ-sheet is-life');
      const head = el('div', 'econ-sheet-head');
      head.append(
        el('h3', 'econ-sheet-title', '生活技能每週衝等與每日愛心幣（庫漢漁夫＆貓商人）'),
        el('span', 'econ-sheet-badge', '5 主城佈告欄 ＋ 茶類經驗加成')
      );
      card.append(head);

      const tip = el('div', 'econ-sheet-callout');
      tip.append(el('strong', '', '每週佈告欄衝等：'), document.createTextNode(LIFE_DAILY_GUIDE.weeklyTip));
      card.append(tip);

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-fisher-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['星期（台北時間）', '庫漢漁夫需要魚種', '推薦釣場', '每日交魚獎勵']) {
        const th = el('th', '', label);
        th.scope = 'col';
        hr.append(th);
      }
      thead.append(hr);
      tbl.append(thead);

      const tbody = el('tbody');
      const todayWd = getTaipeiWeekdayName();
      for (const row of LIFE_DAILY_GUIDE.fisherRows) {
        const tr = el('tr');
        const isToday = Boolean(todayWd && row.days.includes(todayWd));
        if (isToday) tr.className = 'is-today';

        const dayTd = el('td');
        dayTd.append(el('strong', '', row.days));
        if (isToday) dayTd.append(document.createTextNode(' '), el('span', 'rc-tag is-verified', '今日'));

        const needTd = el('td', 'num-col', row.need);
        const spotTd = el('td', 'econ-multiline', row.spots.join('\n'));
        const rewTd = el('td', 'note-text', row.reward);
        tr.append(dayTd, needTd, spotTd, rewTd);
        tbody.append(tr);
      }
      tbl.append(tbody);
      wrap.append(tbl);
      card.append(wrap);

      const foot = el('div', 'econ-sheet-foot');
      const p1 = el('p');
      p1.append(el('strong', '', '庫漢漁夫備註：'), document.createTextNode(LIFE_DAILY_GUIDE.fisherNote));
      const p2 = el('p');
      p2.append(el('strong', '', '貓商人每日 3 次：'), document.createTextNode(LIFE_DAILY_GUIDE.catNote));
      foot.append(p1, p2);
      card.append(foot);

      lifeRoot.append(card);
    }

    // 2. 自動採集跳板對照表
    if (gatherRoot && typeof AUTO_GATHER_GUIDE !== 'undefined') {
      gatherRoot.replaceChildren();
      const card = el('article', 'econ-sheet is-gather');
      const head = el('div', 'econ-sheet-head');
      head.append(
        el('h3', 'econ-sheet-title', '自動採集跳板對照表（鎖定稀有副產物集中掛採）'),
        el('span', 'econ-sheet-badge', `共 ${AUTO_GATHER_GUIDE.rows.length} 條掛採路線`)
      );
      card.append(head);

      const sub = el('div', 'econ-sheet-sub', AUTO_GATHER_GUIDE.intro);
      card.append(sub);

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-gather-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['生活分類', '目標採集材料', '推薦地圖', '推薦位置', '鎖定指定道具（黃金／稀有）']) {
        const th = el('th', '', label);
        th.scope = 'col';
        hr.append(th);
      }
      thead.append(hr);
      tbl.append(thead);

      const tbody = el('tbody');
      for (const row of AUTO_GATHER_GUIDE.rows) {
        const tr = el('tr');
        const grpTd = el('td');
        grpTd.append(el('span', 'rc-tag', row.group));
        const matTd = el('td');
        matTd.append(el('strong', '', row.material));
        const mapTd = el('td', '', row.map);
        const spotTd = el('td', 'note-text', row.spot);
        const trigTd = el('td');
        trigTd.append(el('span', 'econ-trigger-pill', row.trigger));
        tr.append(grpTd, matTd, mapTd, spotTd, trigTd);
        tbody.append(tr);
      }
      tbl.append(tbody);
      wrap.append(tbl);
      card.append(wrap);

      const foot = el('div', 'econ-sheet-foot');
      foot.append(el('p', 'cell-sub', AUTO_GATHER_GUIDE.credit));
      card.append(foot);

      gatherRoot.append(card);
    }
  }

  function renderShopCalc() {
    const { el } = app;
    const mult = Math.max(1, Math.min(20, parseInt(multInput.value, 10) || 1));

    let perCharGold = 0;
    let serverGold = 0;
    for (const group of NPC_SHOP_GROUPS) {
      for (const item of group.items) {
        const scope = item.scope || 'per-char';
        const effectiveMult = scope === 'per-char' ? mult : 1;
        const subtotal = item.unitGold * item.defaultQty * effectiveMult;
        if (subtotal > 0) {
          if (scope === 'per-char') perCharGold += subtotal;
          else if (scope === 'server') serverGold += subtotal;
        }
      }
    }
    const totalGold = perCharGold + serverGold;

    // 頂部 3 格金幣預算摘要條
    goldTotalEl.replaceChildren();
    const kpiItems = [
      {
        label: `每角色限購小計（×${mult} 角色）`,
        value: `${numFmt.format(perCharGold)} 金幣`,
        sub: '吉爾摩生皮／蜘蛛網 ＋ 蜂蠟等每角色額度'
      },
      {
        label: '同伺服器共用（固定 ×1）',
        value: `${numFmt.format(serverGold)} 金幣`,
        sub: '聖水、共鳴板、砂紙、My Home 零件與幼苗'
      },
      {
        label: `每週已知金幣總預算（${mult} 角色）`,
        value: `${numFmt.format(totalGold)} 金幣`,
        sub: '不含單次解鎖、免費與浮動標價項目',
        highlight: true
      }
    ];
    for (const k of kpiItems) {
      const box = el('div', k.highlight ? 'econ-kpi-card is-total' : 'econ-kpi-card');
      box.append(
        el('div', 'econ-kpi-label', k.label),
        el('div', 'econ-kpi-val', k.value),
        el('div', 'econ-kpi-sub', k.sub)
      );
      goldTotalEl.append(box);
    }

    // 分組表格渲染
    shopGroupsRoot.replaceChildren();

    // A. 每週必買分組（5 張整潔分組表）
    for (const group of NPC_SHOP_GROUPS) {
      if (activeShopSection !== 'all' && activeShopSection !== group.filterKey) continue;

      let groupGold = 0;
      for (const item of group.items) {
        const scope = item.scope || 'per-char';
        if (scope === 'once') continue;
        const effectiveMult = scope === 'per-char' ? mult : 1;
        groupGold += item.unitGold * item.defaultQty * effectiveMult;
      }

      const sheet = el('article', 'econ-sheet');
      const head = el('div', 'econ-sheet-head');
      head.append(el('h3', 'econ-sheet-title', group.title));

      let badgeText = '依實機／免費';
      if (group.id === 'once-unlock') badgeText = '單次解鎖・不計入週預算';
      else if (groupGold > 0) badgeText = `本組週計 ${numFmt.format(groupGold)} 金幣`;
      head.append(el('span', 'econ-sheet-badge', badgeText));
      sheet.append(head);

      if (group.subtitle) {
        sheet.append(el('div', 'econ-sheet-sub', group.subtitle));
      }

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-shop-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['次數與歸屬', '需要道具／單價', '兌換道具', '城市／NPC', '說明']) {
        const th = el('th', '', label);
        th.scope = 'col';
        hr.append(th);
      }
      thead.append(hr);
      tbl.append(thead);

      const tbody = el('tbody');
      for (const item of group.items) {
        const scope = item.scope || 'per-char';
        const effectiveMult = scope === 'per-char' ? mult : 1;
        const qty = item.defaultQty * effectiveMult;
        const subtotal = item.unitGold * qty;

        const tr = el('tr');

        // 1. 次數與歸屬
        const cadTd = el('td');
        const scopeCls = scope === 'per-char' ? 'rc-tag is-live'
          : scope === 'server' ? 'rc-tag is-draft' : 'rc-tag';
        const scopeTxt = item.scopeLabel || (scope === 'server' ? '伺服器共用' : scope === 'once' ? '單次限購' : '每角色');
        cadTd.append(
          el('div', 'econ-cell-main', item.cadence),
          el('span', scopeCls, scopeTxt)
        );

        // 2. 需要道具／單價（加試算小計）
        const costTd = el('td', 'num-col');
        costTd.append(el('div', 'econ-cell-main', item.costLabel));
        if (subtotal > 0) {
          const suffix = scope === 'server' ? '（固定 ×1）' : mult > 1 ? `（×${mult} 角色）` : '';
          costTd.append(el('div', 'econ-cost-sub', `週計 ${numFmt.format(subtotal)} 金幣${suffix}`));
        }

        // 3. 兌換道具 ＋ 優先度標籤
        const nameTd = el('td');
        const priCls = item.priority === '必拿' ? 'rc-tag is-verified'
          : item.priority === '生活優先' ? 'rc-tag is-draft' : 'rc-tag';
        nameTd.append(
          el('div', 'econ-cell-main', item.name),
          el('span', priCls, item.priority)
        );

        // 4. 城市／NPC
        const npcTd = el('td', 'econ-multiline', item.npc || '—');

        // 5. 說明
        const noteTd = el('td', 'note-text', item.note);

        tr.append(cadTd, costTd, nameTd, npcTd, noteTd);
        tbody.append(tr);
      }

      tbl.append(tbody);
      wrap.append(tbl);
      sheet.append(wrap);
      shopGroupsRoot.append(sheet);
    }

    // B. 貨幣道具類：公會幣／魔物討伐證明／團本與深淵貨幣
    if ((activeShopSection === 'all' || activeShopSection === 'tokens') && typeof TOKEN_EXCHANGE_GROUPS !== 'undefined') {
      for (const group of TOKEN_EXCHANGE_GROUPS) {
        const sheet = el('article', 'econ-sheet is-token');
        const head = el('div', 'econ-sheet-head');
        head.append(
          el('h3', 'econ-sheet-title', group.title),
          el('span', 'econ-sheet-badge', `共 ${group.rows.length} 項`)
        );
        sheet.append(head);

        const wrap = el('div', 'econ-sheet-wrap');
        const tbl = el('table', 'econ-sheet-table is-token-grid');
        const thead = el('thead');
        const hr = el('tr');
        for (const label of ['兌換／貨幣項目', '需要數量／來源', '每週上限／定位', '兌換優先序與說明']) {
          const th = el('th', '', label);
          th.scope = 'col';
          hr.append(th);
        }
        thead.append(hr);
        tbl.append(thead);

        const tbody = el('tbody');
        for (const row of group.rows) {
          const tr = el('tr');
          const itemTd = el('td');
          itemTd.append(el('strong', '', row.item));
          const costTd = el('td', 'num-col', row.cost);
          const limTd = el('td');
          limTd.append(el('span', 'rc-tag is-live', row.limit));
          const noteTd = el('td', 'note-text', row.note);
          tr.append(itemTd, costTd, limTd, noteTd);
          tbody.append(tr);
        }
        tbl.append(tbody);
        wrap.append(tbl);
        sheet.append(wrap);
        shopGroupsRoot.append(sheet);
      }
    }

    // C. 7 大遊戲幣種速查表
    if ((activeShopSection === 'all' || activeShopSection === 'currencies') && typeof CURRENCY_GUIDE_DATA !== 'undefined') {
      const sheet = el('article', 'econ-sheet is-currency');
      const head = el('div', 'econ-sheet-head');
      head.append(
        el('h3', 'econ-sheet-title', '遊戲主要幣種速查（7 大貨幣定位與避坑）'),
        el('span', 'econ-sheet-badge', '新手／回鍋速查')
      );
      sheet.append(head);

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-currency-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['幣種', '主要來源', '用途與避坑提醒']) {
        const th = el('th', '', label);
        th.scope = 'col';
        hr.append(th);
      }
      thead.append(hr);
      tbl.append(thead);

      const tbody = el('tbody');
      for (const c of CURRENCY_GUIDE_DATA) {
        const tr = el('tr');
        const nameTd = el('td');
        nameTd.append(el('strong', '', c.name));
        const srcTd = el('td', '', c.source);
        const noteTd = el('td', 'note-text', c.note);
        tr.append(nameTd, srcTd, noteTd);
        tbody.append(tr);
      }
      tbl.append(tbody);
      wrap.append(tbl);
      sheet.append(wrap);
      shopGroupsRoot.append(sheet);
    }
  }

  function init(ctx) {
    app = ctx;
    searchInput = document.querySelector('#barter-search');
    dirGroup = document.querySelector('#barter-dir-filters');
    townGroup = document.querySelector('#barter-town-filters');
    catGroup = document.querySelector('#barter-cat-filters');
    countEl = document.querySelector('#barter-count');
    tableBody = document.querySelector('#barter-body');
    lifeRoot = document.querySelector('#barter-life-root');
    gatherRoot = document.querySelector('#barter-gather-root');
    multInput = document.querySelector('#shop-multiplier');
    shopFilterGroup = document.querySelector('#shop-section-filters');
    shopGroupsRoot = document.querySelector('#shop-groups-root');
    goldTotalEl = document.querySelector('#shop-gold-total');

    for (const d of dirs) {
      const b = app.el('button', 'filter-chip', d.label);
      b.type = 'button';
      b.dataset.dir = d.id;
      b.setAttribute('aria-pressed', String(d.id === direction));
      b.onclick = () => {
        direction = d.id;
        dirGroup.querySelectorAll('.filter-chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.dir === d.id)));
        renderTable();
      };
      dirGroup.append(b);
    }

    for (const t of towns) {
      const cnt = t === '全部' ? BARTER_DATA.length : BARTER_DATA.filter(x => x.town === t).length;
      const b = app.el('button', 'filter-chip', `${t} (${cnt})`);
      b.type = 'button';
      b.dataset.town = t;
      b.setAttribute('aria-pressed', String(t === activeTown));
      b.onclick = () => {
        activeTown = t;
        townGroup.querySelectorAll('.filter-chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.town === t)));
        renderTable();
      };
      townGroup.append(b);
    }

    for (const c of cats) {
      const b = app.el('button', 'filter-chip', c);
      b.type = 'button';
      b.dataset.cat = c;
      b.setAttribute('aria-pressed', String(c === activeCat));
      b.onclick = () => {
        activeCat = c;
        catGroup.querySelectorAll('.filter-chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cat === c)));
        renderTable();
      };
      catGroup.append(b);
    }

    if (shopFilterGroup) {
      for (const s of shopSections) {
        const b = app.el('button', 'filter-chip', s.label);
        b.type = 'button';
        b.dataset.section = s.id;
        b.setAttribute('aria-pressed', String(s.id === activeShopSection));
        b.onclick = () => {
          activeShopSection = s.id;
          shopFilterGroup.querySelectorAll('.filter-chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.section === s.id)));
          renderShopCalc();
        };
        shopFilterGroup.append(b);
      }
    }

    searchInput.addEventListener('input', renderTable);
    multInput.addEventListener('input', renderShopCalc);

    renderTable();
    renderLifeAndGather();
    renderShopCalc();
  }

  return { init };
})();
