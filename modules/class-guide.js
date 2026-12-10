// 模組 6：全 21 職業養成指南（S1 Lv.85，2×3 六卡整併台服 16 卷附魔）＋ S1 核心系統攻略（聖騎士／超越刻印／大師徽章）
window.ClassGuide = (() => {
  const families = {
    戰士系列: ['戰士', '大劍戰士', '劍術士', '騎士'],
    弓手系列: ['弓箭手', '長弓兵', '弩弓手'],
    魔法師系列: ['魔法師', '火焰術士', '冰結術士', '電擊術士'],
    治癒師系列: ['治癒師', '祭司', '修道士', '暗黑術士'],
    吟遊詩人系列: ['吟遊詩人', '舞者', '樂師'],
    盜賊系列: ['盜賊', '雙刀客', '格鬥家']
  };
  const allJobs = Object.values(families).flat();

  let app = null;
  let currentSub = 'guides'; // 'guides' | 'systems'
  let currentTopic = Object.keys(S1_SYSTEM_GUIDES)[0];
  let currentJob = null;
  let currentSheet = 'loadout';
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
      details.append(makeSourceLinks(system.sources));
      article.append(details);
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

  function renderMasterBadge(job, preview) {
    const { el } = app;
    const note = S1_MASTER_BADGE_NOTES[job];
    const box = el('details', 'rules-collapse master-badge');
    const title = el('span', '', '職業大師徽章');
    const summary = el('summary');
    const status = preview ? '台服尚未開放' : note?.status || '台服專屬效果待實機';
    summary.append(title, el('span', 'panel-meta', status));
    box.append(summary);

    const body = el('div', 'master-badge-body');
    if (!preview) {
      body.append(el('p', '', note?.effect || '裝上後可強化或替換該職的一項被動。進階效果可在裝備前後比對職業技能頁。'));
      if (note?.use) body.append(el('p', '', note.use));
      body.append(el('p', 'panel-meta', S1_MASTER_BADGE_UNLOCK));
      body.append(el('p', 'panel-meta', '換裝時先解鎖目標徽章，確認是同職業，並逐項比對性能改善預覽的強化與符文。'));
      body.append(makeSourceLinks(note?.source ? [note.source, S1_UPDATE_SOURCE] : [S1_UPDATE_SOURCE]));
    } else {
      body.append(el('p', '', '台服推出此職業後，再核對被動效果與艾頓商店的兌換。'));
    }
    box.append(body);
    return box;
  }

  function renderCommunityNotes(notes) {
    const { el } = app;
    const details = el('details', 'rules-collapse community-notes');
    const hasYt = notes.some(n => /youtu(\.be|be\.com)/i.test(n.url || ''));
    const hasBaha = notes.some(n => /gamer\.com\.tw/i.test(n.url || ''));
    const summaryLabel = hasYt && hasBaha
      ? '台服 S1 玩家實測與心得'
      : hasYt ? 'YouTube S1 玩家實測心得' : '巴哈 S1 玩家心得';
    details.append(el('summary', '', summaryLabel));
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

  function renderLoadout(sheet) {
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
    for (const [index, [items, condition]] of sheet.rows.entries()) {
      const row = body.insertRow();
      const th = el('th', '', labels[index]);
      th.scope = 'row';
      row.append(th, el('td', '', items), el('td', '', condition));
    }
    section.append(table, el('p', 'panel-meta', sheet.note), makeSourceLinks([sheet.source]));
    return section;
  }

  function renderPanel(job, sheet = 'loadout') {
    const { el, showToast, syncHash } = app;
    const data = CLASS_GROWTH_GUIDES[job];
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
    titleWrap.append(titleRow, el('p', 'panel-meta', data.summary));

    const tools = el('div', 'panel-tools');
    const jumpRuneBtn = el('button', 'tool-btn is-primary', `查看「${job}」符文配裝 →`);
    jumpRuneBtn.type = 'button';
    jumpRuneBtn.onclick = () => {
      if (window.RuneCenter) RuneCenter.openJob(job, null, true);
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
    tools.append(jumpRuneBtn, shareBtn);
    head.append(titleWrap, tools);
    panel.append(head);
    const references = document.createDocumentFragment();
    references.append(renderMasterBadge(job, data.status === 'kr_preview'));
    if (data.communityNotes?.length) references.append(renderCommunityNotes(data.communityNotes));

    // 6 大養成模組格線（2×3 對稱卡片）
    const grid = el('div', 'growth-grid');

    // ① 寶石雕琢（標籤包覆傷害／冷卻雙段式視覺）
    const cGem = el('article', 'growth-card');
    cGem.append(el('h3', '', '① 寶石雕琢（8 標籤 × 傷／冷 16 池）'));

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

    // ② 飾品符文與技能特化
    const cSpec = el('article', 'growth-card');
    cSpec.append(
      el('h3', '', '② 技能特化（飾品符文對應與用法）'),
      makeTagRow('搭配飾品符文', data.skillSpec.runes, 'is-t0')
    );
    const comboRow = el('div', 'growth-kv');
    comboRow.append(el('span', 'growth-k', '對應技能特化'));
    const comboWrap = el('div', 'tag-row');
    for (const c of data.skillSpec.specCombos) {
      comboWrap.append(el('span', 'g-tag is-spec', c));
    }
    comboRow.append(comboWrap);
    const usageBox = el('div', 'usage-callout');
    const usageSteps = el('dl', 'usage-callout-steps');
    for (const line of data.skillSpec.usage.split('\n')) {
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

    // ③ 刻印重設
    const cEng = el('article', 'growth-card');
    cEng.append(
      el('h3', '', '③ 刻印重設（輸出 11 池／防禦 3 池）'),
      el('p', 'rc-note', '史詩以上為雙條（同洗不可鎖行）；稀有／菁英為單條。'),
      makeTagRow('輸出 T0（武飾／防徽第 2 條）', data.engravingReset.offenseT0, 'is-t0'),
      makeTagRow('輸出 T1（武飾／防徽第 2 條）', data.engravingReset.offenseT1, 'is-t1'),
      makeTagRow('防禦首選（防徽第 1 條・擇一）', data.engravingReset.defense, 'is-def'),
      makeTagRow('輸出池建議洗掉', data.engravingReset.avoid, 'is-avoid'),
      el('p', 'growth-tip', data.engravingReset.tip)
    );

    // ④ 裝備附魔（台服 S1 現有 16 卷）
    const cEnc = el('article', 'growth-card');
    const enc = data.enchant;
    cEnc.append(el('h3', '', '④ 裝備附魔（台服 S1 現有卷軸）'));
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
      el('h3', '', '⑤ 等級卡（S1 1～85 級配置）'),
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

    // ⑥ 進階養成可選項
    const cExtra = el('article', 'growth-card');
    cExtra.append(el('h3', '', '⑥ 進階養成可選項（副屬性／強化／寵物）'));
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

    const label = el('label', 'growth-sheet-picker', '查看內容');
    const select = el('select', 'tool-select');
    const views = new Map([
      ['loadout', ['配裝速查', renderLoadout(data.loadoutSheet)]],
      ['rotation', ['實戰循環', cSpec]],
      ['training', ['養成與徽章', grid]]
    ]);
    const levelDetails = el('details', 'rules-collapse');
    levelDetails.append(el('summary', '', '等級卡（Lv.5～85）'), cLv);
    grid.append(cGem, cEng, cEnc, cExtra, levelDetails, references);
    const content = el('div', 'growth-sheet-content');
    for (const [key, [name]] of views) select.add(new Option(name, key));
    function showSheet(key) {
      currentSheet = views.has(key) ? key : 'loadout';
      select.value = currentSheet;
      content.replaceChildren(views.get(currentSheet)[1]);
    }
    select.onchange = () => {
      showSheet(select.value);
      app.syncHash();
    };
    label.append(select);
    panel.append(label, content);
    showSheet(sheet);
  }

  function openJob(job, updateHash = true, sheet = 'loadout') {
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
    renderPanel(job, sheet);
    if (updateHash) app.syncHash();
  }

  function choose(button, job) {
    const close = selectedBtn === button;
    if (selectedBtn) selectedBtn.setAttribute('aria-pressed', 'false');
    selectedBtn = close ? null : button;
    currentJob = close ? null : job;
    panel.hidden = close;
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

    for (const [family, names] of Object.entries(families)) {
      const group = app.el('section', 'family');
      group.append(app.el('h2', '', family));
      const row = app.el('div', 'job-btn-row');
      for (const name of names) {
        const b = app.el('button', '', name);
        b.type = 'button';
        b.setAttribute('aria-controls', 'growth-panel');
        b.setAttribute('aria-pressed', 'false');
        b.onclick = () => choose(b, name);
        jobButtons.set(name, b);
        row.append(b);
      }
      group.append(row);
      jobsNav.append(group);
    }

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
        openJob(job, false, params.get('view'));
      } else {
        setSubTab('guides', false);
      }
    }
  };
})();
