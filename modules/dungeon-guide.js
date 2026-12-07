// 模組 7：副本與團本機制懶人包（現行 S1 深淵／團本 ＋ 韓服前瞻 ＋ S0 歷史封存）
window.DungeonGuide = (() => {
  let app = null;
  let activeFilter = 'all'; // 'all' | 'live-abyss' | 'live-raid' | 'upcoming' | 'archived'
  let activeDungeonId = null;

  let filterBarEl, quickNavEl, countEl, cardsEl;

  const filterDefs = [
    { id: 'all', label: '全部副本' },
    { id: 'live-abyss', label: '現行 S1 深淵' },
    { id: 'live-raid', label: '現行團本' },
    { id: 'upcoming', label: '前瞻團本' },
    { id: 'archived', label: '歷史封存（S0）' }
  ];

  function matchesFilter(d, filterId) {
    if (filterId === 'all') return true;
    if (filterId === 'live-abyss') return d.status === 'live' && d.category === 'abyss';
    if (filterId === 'live-raid') return d.status === 'live' && d.category === 'raid';
    if (filterId === 'upcoming') return d.status === 'upcoming';
    if (filterId === 'archived') return d.status === 'archived';
    return true;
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

  function renderFilterBar() {
    const { el } = app;
    filterBarEl.replaceChildren();
    for (const f of filterDefs) {
      const cnt = DUNGEON_GUIDES.filter(d => matchesFilter(d, f.id)).length;
      const b = el('button', 'filter-chip', `${f.label} (${cnt})`);
      b.type = 'button';
      b.dataset.dgFilter = f.id;
      b.setAttribute('aria-pressed', String(activeFilter === f.id));
      b.onclick = () => {
        activeFilter = f.id;
        activeDungeonId = null;
        render();
        app.syncHash();
      };
      filterBarEl.append(b);
    }
  }

  function render() {
    if (typeof DUNGEON_GUIDES === 'undefined') return;
    const { el, showToast } = app;
    renderFilterBar();

    const visible = DUNGEON_GUIDES.filter(d => matchesFilter(d, activeFilter));
    countEl.textContent = `顯示 ${visible.length} / ${DUNGEON_GUIDES.length} 份機制懶人包（點「複製講解懶人包」可直接貼給隊友）`;

    // 頂部快速定位按鈕列
    quickNavEl.replaceChildren();
    for (const d of visible) {
      const b = el('button', 'dg-jump-chip', d.shortName);
      b.type = 'button';
      b.dataset.dgId = d.id;
      b.setAttribute('aria-pressed', String(activeDungeonId === d.id));
      b.onclick = () => {
        activeDungeonId = d.id;
        quickNavEl.querySelectorAll('.dg-jump-chip').forEach(x => {
          x.setAttribute('aria-pressed', String(x.dataset.dgId === d.id));
        });
        cardsEl.querySelectorAll('.dg-card').forEach(card => {
          card.classList.toggle('is-focused', card.dataset.dgId === d.id);
        });
        const targetCard = cardsEl.querySelector(`.dg-card[data-dg-id="${d.id}"]`);
        if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        app.syncHash();
      };
      quickNavEl.append(b);
    }

    cardsEl.replaceChildren();
    const frag = document.createDocumentFragment();
    for (const d of visible) {
      const card = el('article', `dg-card is-${d.status}${activeDungeonId === d.id ? ' is-focused' : ''}`);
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
        activeDungeonId = d.id;
        app.syncHash();
        try {
          await navigator.clipboard.writeText(buildShareUrl(d.id));
          showToast(`已複製「${d.shortName}」直達連結`);
        } catch (_) {
          showToast('已更新網址列，可直接複製網址分享');
        }
      };
      actions.append(copyBtn, linkBtn);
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
    filterBarEl = document.querySelector('#dungeon-filters');
    quickNavEl = document.querySelector('#dungeon-quick-nav');
    countEl = document.querySelector('#dungeon-count');
    cardsEl = document.querySelector('#dungeon-cards');
    render();
  }

  return {
    init,
    getHashParams() {
      const p = new URLSearchParams();
      p.set('tab', 'dungeons');
      if (activeFilter !== 'all') p.set('cat', activeFilter);
      if (activeDungeonId) p.set('id', activeDungeonId);
      return p;
    },
    applyHashParams(params) {
      const cat = params.get('cat');
      const id = params.get('id');
      if (cat && filterDefs.some(f => f.id === cat)) {
        activeFilter = cat;
      } else if (id) {
        activeFilter = 'all';
      }
      activeDungeonId = (id && DUNGEON_GUIDES.some(d => d.id === id)) ? id : null;
      render();
      if (activeDungeonId) {
        const target = cardsEl && cardsEl.querySelector(`.dg-card[data-dg-id="${activeDungeonId}"]`);
        if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      }
    }
  };
})();
