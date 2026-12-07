// 模組 4：以物易物雙向快查與 NPC 限購金幣試算（純查詢工具，不存個人庫存與進度）
window.BarterFinder = (() => {
  let app = null;
  let activeTown = '全部';
  let activeCat = '全部';
  let direction = 'all'; // 'all' | 'give' | 'get'

  let searchInput, dirGroup, townGroup, catGroup, countEl, tableBody;
  let multInput, shopBody, goldTotalEl;

  const towns = ['全部', '提爾克納', '杜巴頓'];
  const cats = ['全部', '3 級設計圖', '催化劑與聖水', '生活材料', '戰鬥消耗品'];
  const dirs = [
    { id: 'all', label: '搜尋全部欄位' },
    { id: 'give', label: '手上有材料（查投入）' },
    { id: 'get', label: '想換此產物（查目標）' }
  ];

  const numFmt = new Intl.NumberFormat('zh-Hant');
  const normalizeQuery = text => text.toLowerCase().replace(/煉/g, '鍊');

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

    countEl.textContent = `符合 ${list.length} / ${BARTER_DATA.length} 條常用交換路線（更多冷門城鎮路線可點右側開啟完整外部手冊）`;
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

  function renderShopCalc() {
    const { el } = app;
    const mult = Math.max(1, Math.min(20, parseInt(multInput.value, 10) || 1));
    shopBody.replaceChildren();
    let perCharGold = 0;
    let serverGold = 0;

    for (const item of NPC_SHOP_CHECKLIST) {
      const scope = item.scope || 'per-char';
      const effectiveMult = scope === 'per-char' ? mult : 1;
      const qty = item.defaultQty * effectiveMult;
      const subtotal = item.unitGold * qty;
      if (subtotal > 0) {
        if (scope === 'per-char') perCharGold += subtotal;
        else if (scope === 'server') serverGold += subtotal;
      }

      const tr = shopBody.insertRow();
      const nameTd = el('td');
      nameTd.append(el('strong', '', item.name), el('div', 'cell-sub', item.note));

      const priTd = el('td');
      const priCls = item.priority === '必拿' ? 'rc-tag is-verified'
        : item.priority === '生活優先' ? 'rc-tag is-draft' : 'rc-tag';
      priTd.append(el('span', priCls, item.priority));

      const scopeTd = el('td');
      const scopeCls = scope === 'per-char' ? 'rc-tag is-live'
        : scope === 'server' ? 'rc-tag is-draft' : 'rc-tag';
      scopeTd.append(el('span', scopeCls, item.scopeLabel || (scope === 'server' ? '同伺服器共用' : scope === 'once' ? '單次限購' : '每角色')));

      const cadTd = el('td', '', item.cadence);
      let costText = item.costLabel;
      if (subtotal > 0) {
        const suffix = scope === 'server' ? '（固定 ×1）' : '';
        costText = `${numFmt.format(qty)} 個 ≈ ${numFmt.format(subtotal)} 金幣${suffix}`;
      }
      const costTd = el('td', 'num-col', costText);
      tr.append(nameTd, priTd, scopeTd, cadTd, costTd);
    }

    const totalGold = perCharGold + serverGold;
    goldTotalEl.textContent =
      `以 ${mult} 角色試算每週已知金幣預算：每角色限購 ${numFmt.format(perCharGold)} ＋ 同伺服器共用 ${numFmt.format(serverGold)} ＝ 合計 ${numFmt.format(totalGold)} 金幣（同伺服器共用固定 ×1 不倍增，單次限購與浮動標價項目不計入週常合計）。`;
  }

  function init(ctx) {
    app = ctx;
    searchInput = document.querySelector('#barter-search');
    dirGroup = document.querySelector('#barter-dir-filters');
    townGroup = document.querySelector('#barter-town-filters');
    catGroup = document.querySelector('#barter-cat-filters');
    countEl = document.querySelector('#barter-count');
    tableBody = document.querySelector('#barter-body');
    multInput = document.querySelector('#shop-multiplier');
    shopBody = document.querySelector('#shop-body');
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

    searchInput.addEventListener('input', renderTable);
    multInput.addEventListener('input', renderShopCalc);

    renderTable();
    renderShopCalc();
  }

  return { init };
})();
