// 模組 7：副本與團本機制懶人包（2×2 分類卡多選點擊展開｜S1／S0 深淵 ＋ 現行／前瞻團本）
window.DungeonGuide = (() => {
  let app = null;
  let selectedIds = []; // 按點擊順序保留多選已展開的副本 ID

  let navEl, panelEl, countEl, clearBtnEl, jumpNavBtnEl, cardsEl, emptyEl, activeBarEl;
  const buttonMap = new Map();
  const groupToggleMap = new Map();

  // 對齊「符文中心／職業養成」的 2×2 分類卡片結構（預設收合，點選才展開）
  const groupDefs = [
    {
      id: 's1-abyss',
      title: '深淵副本｜S1 賽季（巴里深淵）',
      badge: '現行',
      badgeCls: 'rc-tag is-live',
      ids: ['bari-cavern', 'bari-temple', 'bari-altar']
    },
    {
      id: 'live-raid',
      title: '團隊副本（現行）',
      badge: '現行',
      badgeCls: 'rc-tag is-live',
      ids: ['glas-raid', 'white-succubus']
    },
    {
      id: 's0-abyss',
      title: '深淵副本｜S0 賽季（瑪斯深淵）',
      badge: '封存',
      badgeCls: 'rc-tag',
      ids: ['math-ruins', 'math-altar', 'math-hall']
    },
    {
      id: 'upcoming-raid',
      title: '團隊副本｜韓服前瞻',
      badge: '前瞻',
      badgeCls: 'rc-tag is-draft',
      ids: ['tabartas-raid']
    }
  ];

  // 9 篇副本各自對應專屬水墨貓又姿勢（桌機展開卡右上角顯示，多選並排不重複；flip 讓貓面朝左望向標題）
  const CAT_VER = '20261209-01';
  const DUNGEON_CATS = {
    'bari-cavern': { file: 'nekomata-stretch.png', flip: true },
    'bari-temple': { file: 'nekomata-crouch.png', flip: true },
    'bari-altar': { file: 'nekomata-arched.png', flip: true },
    'glas-raid': { file: 'nekomata-play.png', flip: true },
    'white-succubus': { file: 'nekomata-lookback.png', flip: true },
    'tabartas-raid': { file: 'nekomata-groom.png', flip: true },
    'math-ruins': { file: 'nekomata-walk.png', flip: true },
    'math-altar': { file: 'nekomata-belly.png', flip: false },
    'math-hall': { file: 'nekomata-a5.png', flip: true }
  };

  function getById(id) {
    if (typeof DUNGEON_GUIDES === 'undefined') return null;
    return DUNGEON_GUIDES.find(d => d.id === id) || null;
  }

  function syncButtonStates() {
    for (const [id, btn] of buttonMap.entries()) {
      btn.setAttribute('aria-pressed', String(selectedIds.includes(id)));
    }
    for (const g of groupDefs) {
      const toggleBtn = groupToggleMap.get(g.id);
      if (!toggleBtn) continue;
      const allOpen = g.ids.every(id => selectedIds.includes(id));
      toggleBtn.textContent = allOpen ? '收合本組' : '全選本組';
      toggleBtn.setAttribute('aria-pressed', String(allOpen));
    }
  }

  function scrollTopIfOutOfView(cardId) {
    const target = (cardId && document.getElementById(`dg-${cardId}`)) || activeBarEl || panelEl;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (rect.top < 12 || rect.top > window.innerHeight - 120) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function focusAndRevealButton(id) {
    const btn = (id && buttonMap.get(id)) || buttonMap.values().next().value;
    if (!btn) return;
    btn.focus({ preventScroll: true });
    const rect = btn.getBoundingClientRect();
    if (rect.top < 16 || rect.bottom > window.innerHeight - 16) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function jumpToSelector() {
    if (!navEl) return;
    navEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstBtn = buttonMap.values().next().value;
    if (firstBtn) firstBtn.focus({ preventScroll: true });
  }

  function toggleDungeon(id, updateHash = true, opts = {}) {
    const idx = selectedIds.indexOf(id);
    let opened = false;
    if (idx >= 0) {
      selectedIds.splice(idx, 1);
    } else if (getById(id)) {
      selectedIds.push(id);
      opened = true;
    }
    renderPanel();
    if (opened && updateHash) {
      scrollTopIfOutOfView(id);
    } else if (!opened && opts.restoreFocus) {
      focusAndRevealButton(id);
    }
    if (updateHash) app.syncHash();
  }

  function toggleGroup(group) {
    const allOpen = group.ids.every(id => selectedIds.includes(id));
    let openedFirst = null;
    if (allOpen) {
      selectedIds = selectedIds.filter(id => !group.ids.includes(id));
    } else {
      for (const id of group.ids) {
        if (!selectedIds.includes(id) && getById(id)) {
          if (!openedFirst) openedFirst = id;
          selectedIds.push(id);
        }
      }
    }
    renderPanel();
    if (openedFirst) scrollTopIfOutOfView(openedFirst);
    app.syncHash();
  }

  function clearAll(updateHash = true, opts = {}) {
    const firstId = selectedIds[0];
    selectedIds = [];
    renderPanel();
    if (opts.restoreFocus) focusAndRevealButton(firstId);
    if (updateHash) app.syncHash();
  }

  function buildNav() {
    const { el } = app;
    navEl.replaceChildren();
    buttonMap.clear();
    groupToggleMap.clear();

    for (const g of groupDefs) {
      const box = el('section', 'family dg-group');
      const head = el('div', 'dg-group-head');
      const titleWrap = el('div', 'dg-group-title');
      titleWrap.append(el('h2', '', g.title), el('span', g.badgeCls, g.badge));
      head.append(titleWrap);

      if (g.ids.length > 1) {
        const allBtn = el('button', 'dg-group-toggle', '全選本組');
        allBtn.type = 'button';
        allBtn.setAttribute('aria-pressed', 'false');
        allBtn.onclick = () => toggleGroup(g);
        groupToggleMap.set(g.id, allBtn);
        head.append(allBtn);
      }
      box.append(head);

      const row = el('div', `dg-btn-row cols-${Math.min(g.ids.length, 3)}`);
      for (const id of g.ids) {
        const d = getById(id);
        if (!d) continue;
        const btn = el('button', d.status === 'upcoming' ? 'dg-btn is-upcoming-btn' : 'dg-btn');
        btn.type = 'button';
        btn.dataset.dgId = d.id;
        btn.setAttribute('aria-controls', 'dungeon-panel');
        btn.setAttribute('aria-pressed', 'false');
        btn.append(el('span', 'dg-btn-name', d.shortName));
        if (d.bossLabel) btn.append(el('span', 'dg-btn-sub', d.bossLabel));
        btn.onclick = () => toggleDungeon(d.id, true);
        buttonMap.set(d.id, btn);
        row.append(btn);
      }
      box.append(row);
      navEl.append(box);
    }
  }

  function renderQuickTable(d) {
    const { el } = app;
    const table = el('table', 'dg-quick-table');
    table.setAttribute('role', 'table');
    table.append(el('caption', '', '三房速查'));
    const head = el('thead');
    head.setAttribute('role', 'rowgroup');
    const headings = el('tr');
    headings.setAttribute('role', 'row');
    for (const label of ['房間', '看到什麼', '立刻做什麼']) {
      const th = el('th', '', label);
      th.scope = 'col';
      th.setAttribute('role', 'columnheader');
      headings.append(th);
    }
    head.append(headings);
    table.append(head);

    const body = el('tbody');
    body.setAttribute('role', 'rowgroup');
    for (const { room, cue, action } of d.quickRows) {
      const row = el('tr', room === '王房' ? 'is-boss' : '');
      row.setAttribute('role', 'row');
      const cells = [
        el('td', 'dg-quick-room'),
        el('td', 'dg-quick-cue', cue),
        el('td', 'dg-quick-action', action)
      ];
      cells[0].append(el('span', '', room));
      for (const cell of cells) cell.setAttribute('role', 'cell');
      row.append(...cells);
      body.append(row);
    }
    table.append(body);
    return table;
  }

  function addDisclosure(card, key, label, wasOpen) {
    const { el } = app;
    const details = el('details', 'dg-detail');
    details.dataset.detail = key;
    details.open = wasOpen;
    const content = el('div', 'dg-detail-content');
    details.append(el('summary', '', label), content);
    card.append(details);
    return content;
  }

  function renderPanel() {
    const { el } = app;
    syncButtonStates();

    const count = selectedIds.length;
    countEl.textContent = count > 0
      ? `已展開 ${count} 個副本（可繼續點選其他副本並排對照）`
      : '尚未展開副本';
    if (emptyEl) emptyEl.hidden = count > 0;
    if (activeBarEl) activeBarEl.hidden = count === 0;
    if (jumpNavBtnEl) jumpNavBtnEl.hidden = count === 0;
    clearBtnEl.hidden = count === 0;

    if (count === 0) {
      panelEl.hidden = true;
      cardsEl.replaceChildren();
      return;
    }

    panelEl.hidden = false;
    const openDetails = new Set(Array.from(cardsEl.querySelectorAll('.dg-detail[open]'),
      details => `${details.closest('.dg-card').id}/${details.dataset.detail}`));
    const frag = document.createDocumentFragment();

    for (const id of selectedIds) {
      const d = getById(id);
      if (!d) continue;

      const card = el('article', `dg-card is-${d.status}`);
      card.dataset.dgId = d.id;
      card.id = `dg-${d.id}`;

      // 卡片標題與操作鈕
      const head = el('div', 'dg-card-head');
      const headLeft = el('div', 'dg-head-main');
      const badges = el('div', 'rc-tags');
      const stCls = d.status === 'live'
        ? 'rc-tag is-live'
        : d.status === 'upcoming' ? 'rc-tag is-draft' : 'rc-tag';
      badges.append(
        el('span', stCls, d.statusLabel),
        el('span', 'rc-tag is-verified', d.typeLabel)
      );
      if (!d.quickRows) badges.append(el('span', 'rc-tag', d.seasonTag));
      headLeft.append(badges, el('h3', 'dg-title', d.quickTitle || d.name));
      if (!d.quickRows) headLeft.append(el('p', 'dg-summary', d.summary));

      const aside = el('div', 'dg-head-aside');
      const catSpec = DUNGEON_CATS[d.id] || { file: 'nekomata-stretch.png', flip: true };
      const catImg = el('img', catSpec.flip ? 'dg-card-cat is-flipped' : 'dg-card-cat');
      catImg.src = `assets/${catSpec.file}?v=${CAT_VER}`;
      catImg.width = 80;
      catImg.height = 80;
      catImg.alt = '';
      catImg.setAttribute('aria-hidden', 'true');

      const closeBtn = el('button', 'tool-btn dg-close-btn', '收合');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', `收合 ${d.shortName}`);
      closeBtn.onclick = () => toggleDungeon(d.id, true, { restoreFocus: true });

      aside.append(catImg, closeBtn);
      head.append(headLeft, aside);
      card.append(head);

      let entryContent = card;
      let guideContent = card;
      if (d.quickRows) {
        card.append(renderQuickTable(d));
        entryContent = addDisclosure(card, 'entry', '入場門檻與獎勵', openDetails.has(`${card.id}/entry`));
        guideContent = addDisclosure(card, 'guide', '完整機制與參考來源', openDetails.has(`${card.id}/guide`));
        entryContent.append(el('p', 'dg-summary', d.seasonTag));
        guideContent.append(el('p', 'dg-summary', d.summary));
      }

      // 4 格門檻與配置 KPI
      const metaGrid = el('div', 'dg-meta-grid');
      const metaItems = [
        { k: '入場與戰力門檻', v: d.meta.entry },
        { k: '限時與復活', v: d.meta.limits },
        { k: '組隊建議', v: d.meta.party },
        { k: '主要產出', v: d.meta.rewards }
      ];
      for (const m of metaItems) {
        const cell = el('div', 'dg-meta-cell');
        cell.append(el('span', 'dg-meta-k', m.k), el('span', 'dg-meta-v', m.v));
        metaGrid.append(cell);
      }
      entryContent.append(metaGrid);

      // 一句話 30 秒口訣
      if (d.chant) {
        const chantBox = el('div', 'dg-chant');
        chantBox.append(el('span', 'dg-chant-badge', '速講口訣'), el('span', 'dg-chant-text', d.chant));
        guideContent.append(chantBox);
      }

      // 必記滅團點（開麥前直接唸這裡）
      const wipeBox = el('div', 'dg-wipe-box');
      wipeBox.append(el('span', 'dg-wipe-label', '⚠️ 30 秒速講・必記滅團點'));
      const wipeUl = el('ul', 'dg-wipe-list');
      for (const pt of d.quickCallout) wipeUl.append(el('li', '', pt));
      wipeBox.append(wipeUl);
      guideContent.append(wipeBox);

      // 分階段機制速查
      const phaseBox = el('div', 'dg-phase-box');
      phaseBox.append(el('span', 'dg-phase-label', '分階段機制速查'));
      const dl = el('dl', 'dg-phase-list');
      for (const p of d.phases) {
        dl.append(el('dt', '', p.stage), el('dd', '', p.text));
      }
      phaseBox.append(dl);
      guideContent.append(phaseBox);

      // 來源列
      if (Array.isArray(d.sources) && d.sources.length) {
        const srcRow = el('div', 'dg-sources');
        srcRow.append(el('span', 'dg-src-label', '參考來源：'));
        for (const s of d.sources) {
          const a = el('a', 'dg-src-link', `${s.label} ↗`);
          a.href = s.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          srcRow.append(a);
        }
        guideContent.append(srcRow);
      }

      frag.append(card);
    }
    cardsEl.replaceChildren(frag);
  }

  function init(ctx) {
    app = ctx;
    navEl = document.querySelector('#dungeon-nav');
    panelEl = document.querySelector('#dungeon-panel');
    countEl = document.querySelector('#dungeon-count');
    jumpNavBtnEl = document.querySelector('#dungeon-jump-nav');
    clearBtnEl = document.querySelector('#dungeon-clear');
    cardsEl = document.querySelector('#dungeon-cards');
    emptyEl = document.querySelector('#dungeon-empty');
    activeBarEl = document.querySelector('#dungeon-active-bar');

    if (jumpNavBtnEl) jumpNavBtnEl.onclick = () => jumpToSelector();
    clearBtnEl.onclick = () => clearAll(true, { restoreFocus: true });
    buildNav();
    renderPanel();
  }

  return {
    init,
    getHashParams() {
      const p = new URLSearchParams();
      p.set('tab', 'dungeons');
      if (selectedIds.length === 1) {
        p.set('id', selectedIds[0]);
      } else if (selectedIds.length > 1) {
        p.set('ids', selectedIds.join(','));
      }
      return p;
    },
    applyHashParams(params) {
      const idsParam = params.get('ids');
      const idParam = params.get('id');
      const next = [];

      const pushValid = rawId => {
        if (rawId === 'math-abyss') {
          for (const mid of ['math-ruins', 'math-altar', 'math-hall']) {
            if (!next.includes(mid) && getById(mid)) next.push(mid);
          }
          return;
        }
        if (rawId && !next.includes(rawId) && getById(rawId)) next.push(rawId);
      };

      if (idsParam) {
        idsParam.split(',').forEach(s => pushValid(s.trim()));
      } else if (idParam) {
        pushValid(idParam.trim());
      }

      selectedIds = next;
      renderPanel();
      if (selectedIds.length === 1) {
        const target = cardsEl && cardsEl.querySelector(`.dg-card[data-dg-id="${selectedIds[0]}"]`);
        if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      }
    }
  };
})();
