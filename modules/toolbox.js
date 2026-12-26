// 模組 3：社群工具箱分類、常用入口與站內預覽
window.Toolbox = (() => {
  let app = null;
  let activeCategory = '符文與配裝';
  let activeView = 'directory';
  let activeEmbedId = null;

  let wbSelect, wbTitle, wbLink, wbFrame;
  let shortcutsBox, categorySelect, toolCount, toolGrid, viewButtons, views;

  const categories = ['符文與配裝', '即時與黑洞', '物資與製作', '新手與日常', '版本與機率', 'MML 音樂', '桌面工具'];

  function renderFeaturedShortcuts() {
    if (!shortcutsBox || typeof FEATURED_SHORTCUTS === 'undefined') return;
    const { el } = app;
    shortcutsBox.replaceChildren();
    for (const [index, grp] of FEATURED_SHORTCUTS.entries()) {
      const wrap = index === 0 ? el('section', 'shortcut-group') : el('details', 'lookup-detail shortcut-group');
      wrap.append(el(index === 0 ? 'h3' : 'summary', 'shortcut-group-title', grp.group));
      const grid = el('div', `shortcut-grid cols-${grp.items.length}`);
      for (const item of grp.items) {
        const a = el('a', 'shortcut-btn');
        a.href = item.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        a.append(el('strong', '', `${item.title} ↗`), el('span', 'panel-meta', item.source));
        grid.append(a);
      }
      wrap.append(grid);
      shortcutsBox.append(wrap);
    }
  }

  function getEmbeddableTools() {
    return COMMUNITY_TOOLS.filter(t => t.embeddable);
  }

  function loadEmbedTool(toolId) {
    const tools = getEmbeddableTools();
    const tool = tools.find(t => t.id === toolId) || tools[0];
    if (!tool || activeEmbedId === tool.id) return;
    activeEmbedId = tool.id;
    wbSelect.value = tool.id;
    wbTitle.textContent = tool.name;
    wbLink.href = tool.url;
    wbFrame.title = tool.name;
    wbFrame.src = tool.url;
  }

  function setView(view, previewId = activeEmbedId) {
    activeView = Object.hasOwn(views, view) ? view : 'directory';
    for (const [id, panel] of Object.entries(views)) panel.hidden = id !== activeView;
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.toolView === activeView));
    }
    if (activeView === 'preview') loadEmbedTool(previewId);
  }

  function setCategory(category) {
    activeCategory = categories.includes(category) ? category : categories[0];
    categorySelect.value = activeCategory;
    renderDirectory();
  }

  function renderDirectory() {
    const { el } = app;
    const list = COMMUNITY_TOOLS.filter(t => t.category === activeCategory);

    toolCount.textContent = `${list.length} 項工具`;
    toolGrid.replaceChildren();

    const frag = document.createDocumentFragment();
    for (const t of list) {
      const card = el('article', 'tool-directory-row');
      card.dataset.entry=t.id;
      const head = el('div', 'tool-directory-name');
      const openA = el('a', '', `${t.name} ↗`);
      openA.href = t.url;
      openA.target = '_blank';
      openA.rel = 'noopener noreferrer';
      const heading = el('h3', '');
      heading.append(openA);
      head.append(heading);
      if (t.s1Status) head.append(el('span', 'panel-meta', t.s1Status));
      card.append(head, el('p', '', t.desc));

      if (t.embeddable) {
        const prevBtn = el('button', 'tool-btn', '站內預覽');
        prevBtn.type = 'button';
        prevBtn.onclick = () => {
          setView('preview', t.id);
          app.syncHash();
          wbSelect.focus();
        };
        card.append(prevBtn);
      }
      frag.append(card);
    }
    toolGrid.append(frag);
  }

  function init(ctx) {
    app = ctx;
    wbSelect = document.querySelector('#wb-tool');
    wbTitle = document.querySelector('#wb-title');
    wbLink = document.querySelector('#wb-open-link');
    wbFrame = document.querySelector('#wb-frame');
    shortcutsBox = document.querySelector('#featured-shortcuts');
    categorySelect = document.querySelector('#tool-category');
    toolCount = document.querySelector('#tool-count');
    toolGrid = document.querySelector('#tool-grid');

    views = {
      directory: document.querySelector('#tool-directory'),
      featured: document.querySelector('#tool-featured'),
      preview: document.querySelector('#workbench-box')
    };
    viewButtons = document.querySelectorAll('[data-tool-view]');
    for (const button of viewButtons) {
      button.onclick = () => {
        setView(button.dataset.toolView);
        app.syncHash();
      };
    }

    renderFeaturedShortcuts();
    for (const tool of getEmbeddableTools()) {
      const option = app.el('option', '', tool.workbenchLabel || tool.name);
      option.value = tool.id;
      wbSelect.append(option);
    }
    wbSelect.onchange = () => {
      loadEmbedTool(wbSelect.value);
      app.syncHash();
    };
    document.querySelector('#wb-reload').onclick = () => {
      if (activeEmbedId) wbFrame.src = wbLink.href;
    };
    for (const category of categories) {
      const option = app.el('option', '', category);
      option.value = category;
      categorySelect.append(option);
    }
    categorySelect.onchange = () => {
      setCategory(categorySelect.value);
      app.syncHash();
    };
    setCategory(activeCategory);
  }

  return {
    init,
    getHashParams() {
      const params = new URLSearchParams({ tab: 'toolbox', view: activeView });
      if (activeView === 'preview' && activeEmbedId) params.set('tool', activeEmbedId);
      if (activeView === 'directory') params.set('category', activeCategory);
      return params;
    },
    applyHashParams(params) {
      setCategory(params.get('category'));
      setView(params.get('view'), params.get('tool'));
    }
  };
})();
