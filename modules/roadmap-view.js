// 模組 5：台韓版本未來視（改版時間軸對照、暗黑術士／騎士預覽、S1→S2 規劃與時裝入口）
window.RoadmapView = (() => {
  let app = null;
  let filterMode = 'current';
  let currentEntry = null;

  let filterBar, entrySelect, timelineEl, classesGrid, tipsList, fashionGrid;

  const filters = [
    { id: 'current', label: '台服近況與下一步' },
    { id: 'history', label: '台服已開放' },
    { id: 'upcoming', label: '台服尚未開放' },
    { id: 'kr-only', label: '韓服最新公告' }
  ];

  function renderTimeline() {
    const { el } = app;
    const list = ROADMAP_MILESTONES.filter(m => {
      if (filterMode === 'current') return m.status === 'current' || m.status === 'upcoming';
      if (filterMode === 'history') return m.status === 'current' || m.status === 'released';
      return m.status === filterMode;
    });
    if (filterMode === 'history') list.reverse();
    entrySelect.replaceChildren();
    for (const m of list) {
      const option = el('option', '', m.menuLabel);
      option.value = m.id;
      entrySelect.append(option);
    }
    currentEntry = list.some(m => m.id === currentEntry) ? currentEntry : list[0].id;
    entrySelect.value = currentEntry;
    renderEntry();
  }

  function renderEntry() {
    const { el } = app;
    const m = ROADMAP_MILESTONES.find(entry => entry.id === currentEntry);
    timelineEl.replaceChildren();
    if (m) {
      const card = el('article', `lookup-row is-${m.status}`);

      const head = el('div', 'rm-head');
      const badgeCls = m.status === 'current'
        ? 'rc-tag is-live'
        : m.status === 'released' ? 'rc-tag is-verified' : 'rc-tag is-draft';
      head.append(
        el('span', badgeCls, m.statusLabel),
        el('span', 'rm-dates', m.status === 'kr-only' ? m.krRef : `台服 ${m.twDate}`)
      );

      const title = el('h3', 'rm-title', m.title);
      const details = el('details', 'lookup-detail');
      details.append(el('summary', '', m.status === 'kr-only' ? '公告與來源' : '版本細節與來源'));
      const ul = el('ul', 'rm-list');
      for (const h of [m.krRef, ...m.highlights.slice(1)]) {
        if (m.status === 'kr-only' && h === m.krRef) continue;
        ul.append(el('li', '', h));
      }

      card.append(head, title, el('p', '', m.highlights[0]));
      details.append(ul);
      if (Array.isArray(m.links) && m.links.length) {
        const actions = el('div', 'reference-links');
        for (const item of m.links) {
          const a = el('a', '', item.label);
          a.href = item.url;
          if (!item.url.startsWith('#')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          actions.append(a);
        }
        details.append(actions);
      }
      card.append(details);
      timelineEl.append(card);
    }
  }

  function init(ctx) {
    app = ctx;
    filterBar = document.querySelector('#roadmap-filters');
    entrySelect = document.querySelector('#roadmap-entry');
    timelineEl = document.querySelector('#roadmap-timeline');
    classesGrid = document.querySelector('#upcoming-classes');
    tipsList = document.querySelector('#s1-to-s2-tips');
    fashionGrid = document.querySelector('#fashion-links');

    for (const f of filters) {
      const b = app.el('button', 'filter-chip', f.label);
      b.type = 'button';
      b.dataset.filter = f.id;
      b.setAttribute('aria-pressed', String(f.id === filterMode));
      b.onclick = () => {
        filterMode = f.id;
        filterBar.querySelectorAll('.filter-chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === f.id)));
        renderTimeline();
        app.syncHash();
      };
      filterBar.append(b);
    }

    // 未來視新職業卡（附一鍵跳轉符文中心 S1 四象限）
    for (const c of UPCOMING_CLASSES) {
      const card = app.el('article', 'rune-card');
      const head = app.el('div', 'rc-head');
      head.append(app.el('h3', 'rc-title', c.job), app.el('span', 'rc-kr', c.krDate));
      const tags = app.el('div', 'rc-tags');
      tags.append(app.el('span', 'rc-tag is-draft', c.family), app.el('span', 'rc-tag', c.role));
      const p = app.el('p', 'rc-effect', c.tip);
      const act = app.el('div', 'tool-card-actions');
      const btn = app.el('button', 'tool-btn is-primary', `查看「${c.job}」S1 推薦配裝`);
      btn.type = 'button';
      btn.onclick = () => {
        RuneCenter.setSeason('s1', false);
        RuneCenter.openJob(c.job, null, true);
      };
      const growthBtn = app.el('button', 'tool-btn', `查看「${c.job}」養成指南`);
      growthBtn.type = 'button';
      growthBtn.onclick = () => {
        if (window.ClassGuide) ClassGuide.openJob(c.job, true);
      };
      act.append(btn, growthBtn);
      card.append(head, tags, p, act);
      classesGrid.append(card);
    }

    for (const tip of S1_TO_S2_TIPS) {
      tipsList.append(app.el('li', '', tip));
    }

    for (const site of FASHION_LINKS) {
      const a = app.el('a', 'quick-link-card');
      a.href = site.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(app.el('strong', '', `${site.name} ↗`), app.el('span', '', site.desc));
      fashionGrid.append(a);
    }

    entrySelect.onchange = () => {
      currentEntry = entrySelect.value;
      renderEntry();
      app.syncHash();
    };
    renderTimeline();
  }

  return {
    init,
    getHashParams() {
      return new URLSearchParams({ tab: 'roadmap', view: filterMode, id: currentEntry });
    },
    applyHashParams(params) {
      const view = params.get('view');
      filterMode = filters.some(filter => filter.id === view) ? view : 'current';
      currentEntry = params.get('id');
      for (const b of filterBar.children) b.setAttribute('aria-pressed', String(b.dataset.filter === filterMode));
      renderTimeline();
    }
  };
})();
