// 模組 4：以物易物雙向快查、生活週常／自動採集跳板、每週必買分組表與貨幣指南（純查表，不存個人進度）
window.BarterFinder = (() => {
  let app = null;
  let activeTown = '全部';
  let activeCat = '全部';
  let direction = 'all'; // 'all' | 'give' | 'get'
  const defaultShopSection = 'weekly';
  let activeShopSection = defaultShopSection;

  let searchInput, dirGroup, townGroup, catGroup, countEl, tableBody;
  let lifeRoot, gatherRoot;
  let multInput, shopFilterGroup, shopGroupsRoot, goldTotalEl, perCharacterGoldEl, serverGoldEl;

  const towns = ['全部', '提爾克納', '杜加德走廊', '杜巴頓', '班克爾', '艾明馬夏', '庫漢'];
  const cats = ['全部', '3 級設計圖', '催化劑與聖水', '生活材料', '戰鬥消耗品'];
  const dirs = [
    { id: 'all', label: '全部欄位' },
    { id: 'give', label: '查投入' },
    { id: 'get', label: '查產物' }
  ];
  const shopSections = [
    { id: 'all', label: '全部' },
    { id: 'weekly', label: '每週必買' },
    { id: 'life-optional', label: '生活與公會選買' },
    { id: 'myhome', label: 'My Home 與解鎖' },
    { id: 'tokens', label: '貨幣與代幣' },
    { id: 'currencies', label: '幣種速查' }
  ];

  const numFmt = new Intl.NumberFormat('zh-Hant');
  const normalizeQuery = text => text.toLowerCase().replace(/煉/g, '鍊');

  function appendSheetTable(wrap, table) {
    // Preserve table semantics when narrow layouts reflow the rows with CSS grid.
    table.setAttribute('role', 'table');
    for (const section of table.children) section.setAttribute('role', 'rowgroup');
    for (const row of table.rows) {
      row.setAttribute('role', 'row');
      for (const cell of row.cells) {
        cell.setAttribute('role', cell.tagName === 'TH' ? 'columnheader' : 'cell');
      }
    }
    wrap.append(table);
  }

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
      head.append(el('h3', 'econ-sheet-title', '生活週常與每日交魚'));
      card.append(head);

      const tip = el('div', 'econ-sheet-callout');
      tip.append(el('strong', '', '每週佈告欄衝等：'), document.createTextNode(LIFE_DAILY_GUIDE.weeklyTip));
      card.append(tip);

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-fisher-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['庫漢漁夫需要魚種', '星期（台北時間）', '推薦釣場', '每日交魚獎勵']) {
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
        tr.append(needTd, dayTd, spotTd, rewTd);
        tbody.append(tr);
      }
      tbl.append(tbody);
      appendSheetTable(wrap, tbl);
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
      head.append(el('h3', 'econ-sheet-title', '自動採集對照表'));
      card.append(head);

      const sub = el('div', 'econ-sheet-sub', AUTO_GATHER_GUIDE.intro);
      card.append(sub);

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-gather-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['目標採集材料', '生活分類', '推薦地圖', '推薦位置', '鎖定指定道具（黃金／稀有）']) {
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
        tr.append(matTd, grpTd, mapTd, spotTd, trigTd);
        tbody.append(tr);
      }
      tbl.append(tbody);
      appendSheetTable(wrap, tbl);
      card.append(wrap);

      const foot = el('div', 'econ-sheet-foot');
      foot.append(el('p', 'cell-sub', AUTO_GATHER_GUIDE.credit));
      card.append(foot);

      gatherRoot.append(card);
    }
  }

  function shopBudget(mult, section) {
    const groupTotals = new Map();
    let perCharGold = 0;
    let serverGold = 0;
    for (const group of NPC_SHOP_GROUPS) {
      for (const item of group.items) {
        const scope = item.scope || 'per-char';
        const effectiveMult = scope === 'per-char' ? mult : 1;
        const subtotal = item.unitGold * item.defaultQty * effectiveMult;
        if (subtotal > 0 && (scope === 'per-char' || scope === 'server')) {
          groupTotals.set(group, (groupTotals.get(group) || 0) + subtotal);
          if (scope === 'per-char') perCharGold += subtotal;
          else if (scope === 'server') serverGold += subtotal;
        }
      }
    }
    const totalGold = perCharGold + serverGold;

    const selected = NPC_SHOP_GROUPS.filter(group => group.filterKey === section);
    const selectedGold = selected.reduce((sum, group) => sum + (groupTotals.get(group) || 0), 0);
    return { groupTotals, perCharGold, serverGold, totalGold, selected, selectedGold };
  }

  function renderShopCalc() {
    const { el } = app;
    const mult = Math.max(1, Math.min(20, parseInt(multInput.value, 10) || 1));

    const { groupTotals, perCharGold, serverGold, totalGold, selected, selectedGold } = shopBudget(mult, activeShopSection);
    const current = document.querySelector('#shop-current-budget');
    current.hidden = activeShopSection === 'all';
    current.textContent = selected.length
      ? '本組每週金幣預算 ' + numFmt.format(selectedGold) + ' 金幣'
      : '本組為兌換速查，不計入金幣預算。';

    goldTotalEl.textContent = `${numFmt.format(totalGold)} 金幣`;
    perCharacterGoldEl.textContent = `${numFmt.format(perCharGold)} 金幣（${mult} 角色）`;
    serverGoldEl.textContent = `${numFmt.format(serverGold)} 金幣`;

    // 分組表格渲染
    shopGroupsRoot.replaceChildren();

    // A. 依目前選擇顯示補貨分組
    for (const group of NPC_SHOP_GROUPS) {
      if (activeShopSection !== 'all' && activeShopSection !== group.filterKey) continue;

      const groupGold = groupTotals.get(group) || 0;

      const sheet = el('article', 'econ-sheet');
      const head = el('div', 'econ-sheet-head');
      head.append(el('h3', 'econ-sheet-title', group.title));

      if (groupGold > 0) {
        head.append(el('span', 'econ-sheet-total', `週計 ${numFmt.format(groupGold)} 金幣`));
      }
      sheet.append(head);

      if (group.subtitle) {
        sheet.append(el('div', 'econ-sheet-sub', group.subtitle));
      }

      const wrap = el('div', 'econ-sheet-wrap');
      const tbl = el('table', 'econ-sheet-table is-shop-grid');
      const thead = el('thead');
      const hr = el('tr');
      for (const label of ['兌換道具', '需要道具／單價', '限購', '城市／NPC', '說明']) {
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
        const scopeTxt = item.scopeLabel || (scope === 'server' ? '伺服器共用' : scope === 'once' ? '單次限購' : '每角色');
        cadTd.append(
          el('div', 'econ-cell-main', item.cadence),
          el('span', 'econ-cell-meta', scopeTxt)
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
        nameTd.append(el('div', 'econ-cell-main', item.name));
        if (item.priority === '必拿') nameTd.append(el('span', 'econ-cell-meta', '必拿'));

        // 4. 城市／NPC
        const npcTd = el('td', 'econ-multiline', item.npc || '—');

        // 5. 說明
        const noteTd = el('td', 'note-text', item.note);

        tr.append(nameTd, costTd, cadTd, npcTd, noteTd);
        tbody.append(tr);
      }

      tbl.append(tbody);
      appendSheetTable(wrap, tbl);
      sheet.append(wrap);
      shopGroupsRoot.append(sheet);
    }

    // B. 貨幣道具類：公會幣／魔物討伐證明／團本與深淵貨幣
    if ((activeShopSection === 'all' || activeShopSection === 'tokens') && typeof TOKEN_EXCHANGE_GROUPS !== 'undefined') {
      for (const group of TOKEN_EXCHANGE_GROUPS) {
        const sheet = el('article', 'econ-sheet is-token');
        const head = el('div', 'econ-sheet-head');
        head.append(el('h3', 'econ-sheet-title', group.title));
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
        appendSheetTable(wrap, tbl);
        sheet.append(wrap);
        shopGroupsRoot.append(sheet);
      }
    }

    // C. 7 大遊戲幣種速查表
    if ((activeShopSection === 'all' || activeShopSection === 'currencies') && typeof CURRENCY_GUIDE_DATA !== 'undefined') {
      const sheet = el('article', 'econ-sheet is-currency');
      const head = el('div', 'econ-sheet-head');
      head.append(el('h3', 'econ-sheet-title', '幣種速查'));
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
      appendSheetTable(wrap, tbl);
      sheet.append(wrap);
      shopGroupsRoot.append(sheet);
    }
  }

  function setShopSection(section) {
    activeShopSection = shopSections.some(item => item.id === section) ? section : defaultShopSection;
    shopFilterGroup.querySelectorAll('.filter-chip').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.section === activeShopSection));
    });
    renderShopCalc();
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
    perCharacterGoldEl = document.querySelector('#shop-gold-per-character');
    serverGoldEl = document.querySelector('#shop-gold-server');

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
          setShopSection(s.id);
          app.syncHash();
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

  function find(query) {
    searchInput.value=query.slice(0,80);
    dirGroup.querySelector('[data-dir="all"]').click();
    for(const group of [townGroup,catGroup]) group.querySelector('button').click();
    renderTable();
  }
  return { init, setShopSection, find, getShopSection: () => activeShopSection };
})();
