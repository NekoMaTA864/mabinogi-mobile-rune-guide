// 模組 6：全 21 職業養成指南（S1 Lv.85，2×3 六卡整併台服 16 卷附魔）＋ S1 核心系統攻略（聖騎士／超越刻印／大師徽章）
window.ClassGuide = (() => {
  const allJobs = RuneCenter.allJobs;
  let jobPicker;
  let app = null;
  let currentSub = 'guides'; // 'guides' | 'systems'
  let currentTopic = Object.keys(S1_SYSTEM_GUIDES)[0];
  let currentJob = null;
  let currentSheet = 'loadout';
  let currentBuild = null;
  let selectedBtn = null;
  const jobButtons = new Map();

  // DOM 節點
  let viewGuides, viewSystems, rulesGrid, jobsNav, panel, systemsRoot, topicSelect;

  function makeTagRow(labelText, items, tagClass) {
    const { el } = app;
    const row = el('div', 'growth-kv');
    row.append(el('span', 'growth-k', labelText));
    const tags = el('div', 'tag-row');
    for (const txt of items) {
      tags.append(el('span', `g-tag ${tagClass}`, txt));
    }
    row.append(tags);
    return row;
  }

  const GEM_ITEM_RE = /^#?(元素|強擊|連擊|干擾|生存|輔助|召喚|移動)(傷害|冷卻)(?:（([^（）]+)）)?$/;

  function makeGemCoreRow(labelText, coreTags) {
    const { el } = app;
    const row = el('div', 'growth-kv');
    row.append(el('span', 'growth-k', labelText));
    const tags = el('div', 'tag-row');
    for (const c of coreTags) {
      const chip = el('span', 'gem-core-chip');
      chip.append(el('span', 'gem-core-tag', c.tag.replace(/^#/, '')));
      if (c.meta) chip.append(el('span', 'gem-core-meta', c.meta));
      tags.append(chip);
    }
    row.append(tags);
    return row;
  }

  function makeGemPillRow(labelText, items, tierClass) {
    const { el } = app;
    const row = el('div', 'growth-kv');
    row.append(el('span', 'growth-k', labelText));
    const tags = el('div', 'tag-row');

    // 同階若含相同標籤的傷害與冷卻，自動併入同一顆標籤雙效徽章
    const grouped = [];
    const byTag = new Map();
    for (const raw of items) {
      const m = GEM_ITEM_RE.exec(raw);
      if (!m) {
        grouped.push({ fallback: raw });
        continue;
      }
      const [, baseTag, effect, note] = m;
      let entry = byTag.get(baseTag);
      if (!entry) {
        entry = { tag: baseTag, effects: [] };
        byTag.set(baseTag, entry);
        grouped.push(entry);
      }
      entry.effects.push({ effect, note: note || '' });
    }

    for (const g of grouped) {
      if (g.fallback) {
        tags.append(el('span', `g-tag ${tierClass}`, g.fallback));
        continue;
      }
      const pill = el('span', `gem-pill ${tierClass}`);
      const tagPart = el('span', 'gem-pill-tag', g.tag);
      const effWrap = el('span', 'gem-pill-effects');
      for (const eff of g.effects) {
        const effCls = eff.effect === '冷卻' ? 'is-cd' : 'is-dmg';
        effWrap.append(el('span', `gem-eff ${effCls}`, eff.effect));
        if (eff.note) effWrap.append(el('span', 'gem-eff-note', `· ${eff.note}`));
      }
      pill.append(tagPart, effWrap);
      tags.append(pill);
    }
    row.append(tags);
    return row;
  }

  function makeGemAvoidRow(labelText, items) {
    const { el } = app;
    const row = el('div', 'growth-kv');
    row.append(el('span', 'growth-k', labelText));
    const tags = el('div', 'tag-row');
    for (const raw of items) {
      const clean = raw.replace(/^#/, '');
      tags.append(el('span', 'gem-avoid-pill', clean));
    }
    row.append(tags);
    return row;
  }

  function makeTextRow(labelText, text) {
    const { el } = app;
    const row = el('div', 'growth-kv');
    row.append(el('span', 'growth-k', labelText), el('span', 'growth-inline-txt', text));
    return row;
  }

  function setSubTab(sub, updateHash = true) {
    if (sub !== 'guides' && sub !== 'systems') sub = 'guides';
    currentSub = sub;
    document.querySelectorAll('#tab-growth .mode-tab').forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.growth === sub));
    });
    viewGuides.hidden = sub !== 'guides';
    viewSystems.hidden = sub !== 'systems';
    if (updateHash) app.syncHash();
  }

  function makeSourceLinks(sources) {
    const { el } = app;
    const links = el('div', 'reference-links');
    for (const source of sources) {
      const a = el('a', '', source.label + ' ↗');
      a.href = source.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      links.append(a);
    }
    return links;
  }

  function renderS1Systems() {
    const { el } = app;
    systemsRoot.replaceChildren();
    for (const [key, system] of Object.entries(S1_SYSTEM_GUIDES)) {
      const option = el('option', '', system.title);
      option.value = key;
      topicSelect.append(option);
      const article = el('article', 'lookup-row');
      article.dataset.topic = key;
      const heading = el('div', 'lookup-head');
      heading.append(el('h3', '', system.title), el('span', 'panel-meta', system.status));
      article.append(heading, el('p', '', system.summary));

      const details = el('details', 'lookup-detail');
      details.append(el('summary', '', system.detailLabel));
      const ul = el('ul');
      for (const point of system.points) ul.append(el('li', '', point));
      details.append(ul);
      if (system.costs) {
        const costs = el('dl', 'system-costs');
        for (const cost of system.costs) {
          costs.append(el('dt', '', cost.slot));
          const steps = el('dd');
          steps.append(el('span', '', '傳說＋｜' + cost.plus), el('span', '', '傳說＋＋｜' + cost.plusPlus));
          costs.append(steps);
        }
        details.append(costs);
      }
      if (system.sources.length) details.append(makeSourceLinks(system.sources));
      if (key === 'linkWeapon') GrowthTools.weapon(article);
      article.append(details);
      if (key === 'mastery' && typeof S1_MASTER_BADGE_NOTES !== 'undefined') {
        const entries = Object.entries(S1_MASTER_BADGE_NOTES);
        if (entries.length) {
          const mbDetails = el('details', 'lookup-detail');
          mbDetails.append(el('summary', '', `大師徽章資料與實測（${entries.length} 職）`));
          const list = el('div', 'master-badge-list');
          for (const [jobName, info] of entries) {
            const row = el('div', 'master-badge-item');
            const head = el('div', 'master-badge-head');
            head.append(el('strong', '', jobName), el('span', 'rc-tag', info.status));
            row.append(head, el('p', '', info.effect), el('p', 'cell-sub', `實戰建議：${info.use}`));
            if (info.source) row.append(makeSourceLinks([info.source]));
            list.append(row);
          }
          mbDetails.append(list);
          article.append(mbDetails);
        }
      }
      systemsRoot.append(article);
    }
    topicSelect.onchange = () => {
      setSystemTopic(topicSelect.value);
      app.syncHash();
    };
    setSystemTopic(currentTopic);
  }

  function setSystemTopic(topic) {
    currentTopic = Object.hasOwn(S1_SYSTEM_GUIDES, topic) ? topic : Object.keys(S1_SYSTEM_GUIDES)[0];
    topicSelect.value = currentTopic;
    for (const article of systemsRoot.children) article.hidden = article.dataset.topic !== currentTopic;
  }

  function renderCommunityNotes(notes) {
    const { el } = app;
    const details = el('details', 'rules-collapse community-notes');
    const hasYt = notes.some(n => /youtu(\.be|be\.com)/i.test(n.url || ''));
    const hasBaha = notes.some(n => /gamer\.com\.tw/i.test(n.url || ''));
    const summaryBase = hasYt && hasBaha
      ? '台服 S1 玩家實測與心得'
      : hasYt ? 'YouTube S1 玩家實測心得' : '巴哈 S1 玩家心得';
    details.append(el('summary', '', `${summaryBase}（${notes.length} 篇）`));
    for (const note of notes) {
      const section = el('section', 'community-note');
      const points = el('ul');
      for (const point of note.points) points.append(el('li', '', point));
      const prefix = note.sourcePrefix || (/youtu(\.be|be\.com)/i.test(note.url || '') ? 'YouTube' : '巴哈');
      const source = el('a', 'community-note-source', `${prefix}｜${note.label}`);
      source.href = note.url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      section.append(el('h3', '', note.title), points, source);
      details.append(section);
    }
    return details;
  }

  function renderLoadout(sheet, build) {
    const { el } = app;
    const section = el('section', 'loadout-sheet');
    const table = el('table');
    table.append(el('caption', '', '配裝與替換條件'));
    const header = table.createTHead().insertRow();
    for (const title of ['用途', '配置', '怎麼選']) {
      const th = el('th', '', title);
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    const labels = ['核心飾品', '技能特化', '替換選擇', '實戰備註'];
    const primary = ClassBuilds.get(build.job, build.stage);
    const mainSheet = build.label === CLASS_GROWTH_GUIDES[build.job].skillSpec.runes[0].split('：')[0];
    const rows = [
      [build.names.join('、').replaceAll('+', '＋'), sheet.rows[0][1]],
      [build.combos.join('\n'), sheet.rows[1][1]],
      ...sheet.rows.slice(2)
    ];
    if (!mainSheet) {
      const other = build === primary ? ClassBuilds.list(build.job, build.stage)[1] : primary;
      const skills = build.keys.map(k => runeInfo[k]).map(r => r.skillNo ? r.skillNo + ' ' + r.skill : r.skill);
      rows[0][1] = '依序改造 ' + skills.join('、') + '。';
      rows[1][1] = build.specTip || (build.combos[0].includes('待確認')
        ? '尚無這套的特化實例，先參考下方打法。'
        : '特化是強化選項，按鍵先後請看實戰循環。');
      const diff = (a,b) => a.names.filter(n => !b.names.includes(n)).join('、');
      rows[2] = ['改用' + other.label, '將' + diff(build,other) + '換成' + diff(other,build) + '。'];
      const example = build.lines.find(line => !/^(韓服前瞻|首發複核|共同疊拍)｜/.test(line));
      rows[3] = (example || build.lines[0]).split('｜');
    }
    for (const [index, [items, condition]] of rows.entries()) {
      const row = body.insertRow();
      const th = el('th', '', labels[index]);
      th.scope = 'row';
      row.append(th, el('td', '', items), el('td', '', condition));
    }
    section.append(table);
    if (sheet.note && (mainSheet || build === primary)) section.append(el('p', 'panel-meta', sheet.note));
    const references = CLASS_GROWTH_GUIDES[build.job].skillSpec.sources;
    section.append(makeSourceLinks(mainSheet
      ? [sheet.source, ...references.filter(s => s.showOnLoadout && s.url !== sheet.source.url)]
      : references));
    return section;
  }

  function renderPanel(job, sheet = 'loadout', stage = 'early', id = '') {
    const { el, showToast, syncHash } = app;
    jobPicker.value = job;
    const data = CLASS_GROWTH_GUIDES[job];
    const build = currentBuild = ClassBuilds.get(job, stage, id);
    panel.replaceChildren();
    if (!data) return;

    // 標題與操作列
    const head = el('div', 'panel-head');
    const titleWrap = el('div');
    const titleRow = el('div', 'growth-title-row');
    titleRow.append(el('h2', '', `${job}｜職業養成指南`));
    const stCls = data.status === 'verified'
      ? 'rc-tag is-verified'
      : data.status === 'kr_preview' ? 'rc-tag is-draft' : 'rc-tag';
    titleRow.append(el('span', stCls, data.statusLabel), el('span', 'rc-tag is-live', data.roleTag));
    const intro = el('p', 'panel-meta');
    titleWrap.append(titleRow, intro);

    const tools = el('div', 'panel-tools');
    const jumpRuneBtn = el('button', 'tool-btn is-primary', `查看「${job}」符文配裝 →`);
    jumpRuneBtn.type = 'button';
    jumpRuneBtn.onclick = () => {
      RuneCenter.openJob(job, null, true, null, build);
      document.querySelector('#panel').scrollIntoView({block: 'start'});
    };

    const shareBtn = el('button', 'tool-btn', '複製連結');
    shareBtn.type = 'button';
    shareBtn.onclick = async () => {
      syncHash();
      try {
        await navigator.clipboard.writeText(location.href);
        showToast(`已複製「${job}」養成指南分享連結`);
      } catch (_) {
        showToast('已更新網址列，可直接複製網址分享');
      }
    };
    tools.append(jumpRuneBtn, ClassBuilds.tryButton(app, build), shareBtn);
    head.append(titleWrap, tools);
    panel.append(head);
    const references = document.createDocumentFragment();
    if (data.communityNotes?.length) references.append(renderCommunityNotes(data.communityNotes));

    // 6 大養成模組格線（2×3 對稱卡片）
    const grid = el('div', 'growth-grid');

    // 寶石雕琢（標籤包覆傷害／冷卻雙段式視覺）
    const cGem = el('article', 'growth-card');
    cGem.append(el('h3', '', '寶石雕琢（8 標籤 × 傷／冷 16 池）'));

    if (data.gemCarving.tendency) {
      const t = data.gemCarving.tendency;
      const tCls = t.type === 'cd' ? 'is-cd' : t.type === 'hybrid' ? 'is-hybrid' : 'is-dmg';
      const tBar = el('div', `gem-tendency ${tCls}`);
      tBar.append(
        el('span', 'gem-tendency-badge', t.label),
        el('span', 'gem-tendency-text', t.detail)
      );
      cGem.append(tBar);
    }
    if (Array.isArray(data.gemCarving.coreTags) && data.gemCarving.coreTags.length) {
      cGem.append(makeGemCoreRow('主力標籤', data.gemCarving.coreTags));
    }
    cGem.append(
      makeGemPillRow('T0 必留標籤', data.gemCarving.t0, 'is-t0'),
      makeGemPillRow('T1 次選標籤', data.gemCarving.t1, 'is-t1'),
      makeGemAvoidRow('建議避雷洗掉', data.gemCarving.avoid),
      el('p', 'growth-tip', data.gemCarving.tip)
    );

    // 飾品符文與技能特化
    const cSpec = el('article', 'growth-card');
    cSpec.append(
      el('h3', '', '技能特化與實戰循環'),
      makeTagRow('飾品改造技能', build.keys.map(key => {
        const rune = runeInfo[key];
        return rune.zh + ' · ' + rune.skillNo + ' 技 ' + rune.skill;
      }), 'is-t0')
    );
    const comboRow = el('div', 'growth-kv');
    comboRow.append(el('span', 'growth-k', '對應技能特化'));
    const comboWrap = el('div', 'tag-row');
    for (const c of build.combos) {
      comboWrap.append(el('span', 'g-tag is-spec', c));
    }
    comboRow.append(comboWrap);
    const usageBox = el('div', 'usage-callout');
    const usageSteps = el('dl', 'usage-callout-steps');
    for (const line of build.lines) {
      const [label, instruction] = line.split('｜');
      const detail = el('dd', 'usage-callout-text');
      for (const [index, part] of instruction.split(/(\d(?:\s*→\s*\d)+)/).entries()) {
        detail.append(index % 2 ? el('span', 'usage-callout-combo', part) : part);
      }
      usageSteps.append(el('dt', '', label), detail);
    }
    usageBox.append(el('span', 'usage-callout-label', '實戰循環'), usageSteps);
    const sourceLinks = el('ul', 'usage-callout-sources');
    sourceLinks.setAttribute('aria-label', '實戰攻略來源');
    for (const source of data.skillSpec.sources) {
      const item = el('li', '');
      const link = el('a', '', source.label);
      link.href = source.url;
      item.append(link);
      sourceLinks.append(item);
    }
    usageBox.append(sourceLinks);
    cSpec.append(comboRow, usageBox);

    // 刻印重設
    const cEng = el('article', 'growth-card');
    cEng.append(
      el('h3', '', '刻印重設（輸出 11 池／防禦 3 池）'),
      el('p', 'rc-note', '史詩以上為雙條（同洗不可鎖行）；稀有／菁英為單條。'),
      makeTagRow('輸出 T0（武飾／防徽第 2 條）', data.engravingReset.offenseT0, 'is-t0'),
      makeTagRow('輸出 T1（武飾／防徽第 2 條）', data.engravingReset.offenseT1, 'is-t1'),
      makeTagRow('防禦首選（防徽第 1 條・擇一）', data.engravingReset.defense, 'is-def'),
      makeTagRow('輸出池建議洗掉', data.engravingReset.avoid, 'is-avoid'),
      el('p', 'growth-tip', data.engravingReset.tip)
    );

    // 裝備附魔（台服 S1 現有 16 卷）
    const cEnc = el('article', 'growth-card');
    const enc = data.enchant;
    cEnc.append(el('h3', '', '裝備附魔（台服 S1 現有卷軸）'));
    if (enc) {
      cEnc.append(
        makeTextRow('武器（★6）', enc.weapon),
        makeTextRow('防具（★8）', enc.armor),
        makeTextRow('徽章（★8）', enc.emblem),
        makeTextRow('飾品（★8）', enc.accessory),
        makeTagRow('隨機詞條優先', enc.randomStats, 'is-t1'),
        el('p', 'growth-tip', enc.tip)
      );
    }

    // ⑤ 等級卡（S1 5～85 級配置）
    const cLv = el('article', 'growth-card');
    const statOrderText = data.levelCards.endgameStats.join(' ＞ ');
    const statRow = el('div', 'growth-kv');
    statRow.append(el('span', 'growth-k', '主屬性優先'), el('strong', 'growth-stat-chain', statOrderText));
    cLv.append(
      el('h3', '', '等級卡（S1 1～85 級配置）'),
      statRow
    );
    const milestones = data.levelCards.s1Milestones || [];
    if (milestones.length > 5) {
      const lvBlock = el('div', 'lv-block');
      lvBlock.append(el('span', 'growth-k', '每 5 等特殊卡（Lv.5～85）'));
      const lvGrid = el('div', 'lv-card-grid');
      for (const item of milestones) {
        const m = /^(Lv\.\d+)\s+(.+)$/.exec(item);
        const chip = el('span', 'lv-chip');
        if (m) {
          chip.append(el('span', 'lv-chip-lv', m[1]), el('span', 'lv-chip-name', m[2]));
        } else {
          chip.append(el('span', 'lv-chip-name', item));
        }
        lvGrid.append(chip);
      }
      lvBlock.append(lvGrid);
      cLv.append(lvBlock);
    } else {
      cLv.append(makeTagRow('65～85 特殊卡', milestones, 'is-t1'));
    }
    if (data.levelCards.tip && data.levelCards.tip.trim()) {
      cLv.append(el('p', 'growth-tip', data.levelCards.tip));
    }

    // 進階養成可選項
    const cExtra = el('article', 'growth-card');
    cExtra.append(el('h3', '', '副屬性、強化與寵物'));
    const stack = el('div', 'extras-stack');
    const extraItems = [
      { label: '戰鬥副屬性收益排序', val: data.extras.subStatOrder },
      { label: '裝備強化先後順序', val: data.extras.enhanceOrder },
      { label: '寵物與稱號挑選方向', val: data.extras.petTitle }
    ];
    for (const ex of extraItems) {
      const box = el('div', 'extra-subcard');
      box.append(el('span', 'extra-subcard-label', ex.label), el('p', 'extra-subcard-val', ex.val));
      stack.append(box);
    }
    cExtra.append(stack);

    if (!data.loadoutSheet) {
      grid.append(cGem, cSpec, cEng, cEnc, cLv, cExtra);
      panel.append(references, grid);
      return;
    }

    const rotWrap = el('div', 'growth-rotation-stack');
    rotWrap.append(cSpec);
    if (references.childNodes.length) rotWrap.append(references);

    const levelDetails = el('details', 'rules-collapse');
    levelDetails.append(el('summary', '', '等級卡（Lv.5～85）'), cLv);
    grid.append(cGem, cEng, cEnc, cExtra, levelDetails);

    const noteCount = data.communityNotes?.length || 0;
    const views = new Map([
      ['loadout', ['配裝速查', renderLoadout(data.loadoutSheet, build)]],
      ['rotation', [noteCount ? `實戰・心得(${noteCount})` : '實戰循環', rotWrap]],
      ['training', ['養成・詞條', grid]]
    ]);

    const viewTabs = el('div', 'stage-switch growth-view-tabs');
    viewTabs.setAttribute('role', 'group');
    viewTabs.setAttribute('aria-label', '切換職業指南查看內容');
    const tabBtns = new Map();
    const content = el('div', 'growth-sheet-content');

    const filters = el('div', 'build-bar growth-filters');
    const buildControls = el('div', 'growth-build-controls');
    const phase = el('select', 'tool-select build-stage');
    phase.setAttribute('aria-label', 'S1 配裝階段');
    phase.add(new Option('S1 開季', 'early'));
    phase.add(new Option('S1 季末', 'late'));
    phase.value = stage;
    function update(nextStage, nextId, selector) {
      renderPanel(job, currentSheet, nextStage, nextId);
      app.syncHash();
      panel.querySelector(selector)?.focus({preventScroll: true});
    }
    phase.onchange = () => update(phase.value, '', '.build-stage');
    const picker = ClassBuilds.picker(app, job, stage, build, b => update(stage,b.id,'.build-select'));
    buildControls.append(phase, picker);

    function showSheet(key) {
      currentSheet = views.has(key) ? key : 'loadout';
      intro.textContent = currentSheet === 'training' ? data.summary : build.tip;
      buildControls.hidden = currentSheet === 'training';
      for (const [k, b] of tabBtns) {
        const active = k === currentSheet;
        b.setAttribute('aria-pressed', String(active));
      }
      content.replaceChildren(views.get(currentSheet)[1]);
    }

    for (const [key, [name]] of views) {
      const btn = el('button', 'stage-btn', name);
      btn.type = 'button';
      btn.dataset.sheet = key;
      btn.onclick = () => {
        showSheet(key);
        app.syncHash();
      };
      tabBtns.set(key, btn);
      viewTabs.append(btn);
    }

    filters.append(viewTabs, buildControls);
    panel.append(filters, content);
    showSheet(sheet);
  }

  function openJob(job, updateHash = true, sheet = 'loadout', stage = 'early', id = '') {
    if (!allJobs.includes(job)) return;
    app.setPrimaryTab('growth', false);
    setSubTab('guides', false);
    const btn = jobButtons.get(job);
    if (!btn) return;
    if (selectedBtn) selectedBtn.setAttribute('aria-pressed', 'false');
    selectedBtn = btn;
    currentJob = job;
    btn.setAttribute('aria-pressed', 'true');
    panel.hidden = false;
    renderPanel(job, sheet, stage, id);
    if (updateHash) app.syncHash();
  }

  function choose(button, job) {
    const close = selectedBtn === button;
    if (selectedBtn) selectedBtn.setAttribute('aria-pressed', 'false');
    selectedBtn = close ? null : button;
    currentJob = close ? null : job;
    panel.hidden = close;
    if (close) jobPicker.value = "";
    if (close) {
      panel.replaceChildren();
      app.syncHash();
      return;
    }
    button.setAttribute('aria-pressed', 'true');
    renderPanel(job);
    app.syncHash();
  }

  function init(ctx) {
    app = ctx;
    viewGuides = document.querySelector('#growth-view-guides');
    viewSystems = document.querySelector('#growth-view-systems');
    rulesGrid = document.querySelector('#growth-rules-grid');
    jobsNav = document.querySelector('#growth-jobs');
    panel = document.querySelector('#growth-panel');
    systemsRoot = document.querySelector('#s1-systems-root');
    topicSelect = document.querySelector('#s1-system-topic');

    document.querySelectorAll('#tab-growth .mode-tab').forEach(btn => {
      btn.onclick = () => setSubTab(btn.dataset.growth);
    });

    for (const r of GROWTH_GENERAL_RULES) {
      const card = app.el('div', 'guide-card');
      card.append(app.el('h3', '', r.title));
      const ul = app.el('ul');
      for (const pt of r.points) ul.append(app.el('li', '', pt));
      card.append(ul);
      rulesGrid.append(card);
    }

    jobPicker = RuneCenter.mountJobs(jobsNav, 'growth-panel', jobButtons, choose);
    renderS1Systems();
  }

  return {
    init,
    allJobs,
    openJob,
    setSubTab,
    getHashParams() {
      const p = new URLSearchParams();
      p.set('tab', 'growth');
      if (currentSub !== 'guides') {
        p.set('sub', currentSub);
      p.set('topic', currentTopic);
      } else if (currentJob) {
        p.set('job', currentJob);
        p.set('build', currentBuild.id);
        if (currentBuild.stage === 'late') p.set('stage', 'late');
        if (CLASS_GROWTH_GUIDES[currentJob].loadoutSheet && currentSheet !== 'loadout') p.set('view', currentSheet);
      }
      return p;
    },
    applyHashParams(params) {
      const sub = params.get('sub');
      const job = params.get('job');
      if (sub === 'systems') {
      setSystemTopic(params.get('topic'));
        setSubTab('systems', false);
      } else if (job && allJobs.includes(job)) {
        openJob(job, false, params.get('view'), params.get('stage') === 'late' ? 'late' : 'early', params.get('build'));
      } else {
        setSubTab('guides', false);
      }
    }
  };
})();
