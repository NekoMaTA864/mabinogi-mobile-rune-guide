// 模組 7：副本與團本機制懶人包（2×2 分類卡多選點擊展開｜S1／S0 深淵 ＋ 現行／前瞻團本）
window.DungeonGuide = (() => {
  let app = null;
  let selectedIds = []; // 按點擊順序保留多選已展開的副本 ID

  let navEl, panelEl, countEl, clearBtnEl, cardsEl, emptyEl, activeBarEl;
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

  function getById(id) {
    if (typeof DUNGEON_GUIDES === 'undefined') return null;
    return DUNGEON_GUIDES.find(d => d.id === id) || null;
  }

  function formatCopyBrief(d) {
    const lines = [
      `【${d.name}｜機制速講懶人包】`,
      `■ 門檻：${d.meta.entry}`,
      `■ 配置：${d.meta.party}`,
      ''
    ];
    if (d.chant) {
      lines.push(`★ 30 秒口訣：${d.chant}`, '');
    }
    lines.push('⚠️ 必記滅團點：');
    d.quickCallout.forEach((pt, idx) => {
      lines.push(`${idx + 1}. ${pt}`);
    });
    lines.push('', '📋 分段重點：');
    d.phases.forEach(p => {
      lines.push(`- ${p.stage}：${p.text}`);
    });
    return lines.join('\n');
  }

  function buildShareUrl(id) {
    const base = location.href.split('#')[0];
    const p = new URLSearchParams();
    p.set('tab', 'dungeons');
    if (id) p.set('id', id);
    return `${base}#${p.toString()}`;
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

  function toggleDungeon(id, updateHash = true) {
    const idx = selectedIds.indexOf(id);
    if (idx >= 0) {
      selectedIds.splice(idx, 1);
    } else if (getById(id)) {
      selectedIds.push(id);
    }
    renderPanel();
    if (updateHash) app.syncHash();
  }

  function toggleGroup(group) {
    const allOpen = group.ids.every(id => selectedIds.includes(id));
    if (allOpen) {
      selectedIds = selectedIds.filter(id => !group.ids.includes(id));
    } else {
      for (const id of group.ids) {
        if (!selectedIds.includes(id) && getById(id)) selectedIds.push(id);
      }
    }
    renderPanel();
    app.syncHash();
  }

  function clearAll(updateHash = true) {
    selectedIds = [];
    renderPanel();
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

  function renderPanel() {
    const { el, showToast } = app;
    syncButtonStates();

    const count = selectedIds.length;
    countEl.textContent = count > 0
      ? `已展開 ${count} 個副本（可繼續點選其他副本並排對照）`
      : '尚未展開副本';
    if (emptyEl) emptyEl.hidden = count > 0;
    if (activeBarEl) activeBarEl.hidden = count === 0;
    clearBtnEl.hidden = count === 0;

    if (count === 0) {
      panelEl.hidden = true;
      cardsEl.replaceChildren();
      return;
    }

    panelEl.hidden = false;
    cardsEl.replaceChildren();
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
        el('span', 'rc-tag is-verified', d.typeLabel),
        el('span', 'rc-tag', d.seasonTag)
      );
      headLeft.append(badges, el('h3', 'dg-title', d.name), el('p', 'dg-summary', d.summary));

      const actions = el('div', 'panel-tools');
      const copyBtn = el('button', 'tool-btn is-primary', '複製講解懶人包');
      copyBtn.type = 'button';
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(formatCopyBrief(d));
          showToast(`已複製「${d.shortName}」講解懶人包`);
        } catch (_) {
          showToast('瀏覽器未允許自動複製，請手動選取內容');
        }
      };

      const linkBtn = el('button', 'tool-btn', '複製連結');
      linkBtn.type = 'button';
      linkBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(buildShareUrl(d.id));
          showToast(`已複製「${d.shortName}」直達連結`);
        } catch (_) {
          showToast('瀏覽器未允許自動複製，請手動複製網址');
        }
      };

      const closeBtn = el('button', 'tool-btn', '收合');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', `收合 ${d.shortName}`);
      closeBtn.onclick = () => toggleDungeon(d.id, true);

      actions.append(copyBtn, linkBtn, closeBtn);
      head.append(headLeft, actions);
      card.append(head);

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
      card.append(metaGrid);

      // 一句話 30 秒口訣
      if (d.chant) {
        const chantBox = el('div', 'dg-chant');
        chantBox.append(el('span', 'dg-chant-badge', '速講口訣'), el('span', 'dg-chant-text', d.chant));
        card.append(chantBox);
      }

      // 必記滅團點（開麥前直接唸這裡）
      const wipeBox = el('div', 'dg-wipe-box');
      wipeBox.append(el('span', 'dg-wipe-label', '⚠️ 30 秒速講・必記滅團點'));
      const wipeUl = el('ul', 'dg-wipe-list');
      for (const pt of d.quickCallout) wipeUl.append(el('li', '', pt));
      wipeBox.append(wipeUl);
      card.append(wipeBox);

      // 分階段機制速查
      const phaseBox = el('div', 'dg-phase-box');
      phaseBox.append(el('span', 'dg-phase-label', '分階段機制速查'));
      const dl = el('dl', 'dg-phase-list');
      for (const p of d.phases) {
        dl.append(el('dt', '', p.stage), el('dd', '', p.text));
      }
      phaseBox.append(dl);
      card.append(phaseBox);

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
        card.append(srcRow);
      }

      frag.append(card);
    }
    cardsEl.append(frag);
  }

  function init(ctx) {
    app = ctx;
    navEl = document.querySelector('#dungeon-nav');
    panelEl = document.querySelector('#dungeon-panel');
    countEl = document.querySelector('#dungeon-count');
    clearBtnEl = document.querySelector('#dungeon-clear');
    cardsEl = document.querySelector('#dungeon-cards');
    emptyEl = document.querySelector('#dungeon-empty');
    activeBarEl = document.querySelector('#dungeon-active-bar');

    clearBtnEl.onclick = () => clearAll(true);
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
