// 模組 1B：符文 10 格試配檢核器（1 武器＋1 徽章＋3 飾品＋5 防具）
// 純前端即時檢核：缺陷與「永恆」抵銷、團本巨神碎片唯一衝突、覺醒套組覆蓋、異常聯動、T0–T2 吻合度與 8★ 飾品符文之語。
window.BuildChecker = (() => {
  const AWAKEN_EMBLEMS = new Set([
    '아득한 빛', '갈라진 땅', '산맥 군주', '부서진 하늘',
    '대마법사', '흩날리는 검', '무자비한 포식자', '녹아내리는 대지'
  ]);
  const AWAKEN_ARMORS = new Set(['압도적인 힘', '섬세한 손놀림']);
  const RAID_UNIQUE_ARMORS = new Set(['창백한 섬광', '일렁이는 불꽃']);

  let app = null;
  let allJobs = [];
  let runePattern = null;
  let safeRunewords = [];
  let getS1Stage = () => 'early';
  let setS1Stage = () => {};
  let openCatalogForSlot = null;

  // DOM 節點
  let builderStageBar, jobSelect, fillT0Btn, hideDefectBtn, clearBtn, copyBtn, shareBtn;
  let slotsGrid, reportBox, previewList;

  let hideDefect = false;
  const perJobAccs = new Map();

  // 狀態：10 格（全部以韓文鍵存值，空字串代表未選）
  const state = {
    job: '魔法師',
    weapon: '',
    emblem: '',
    accessories: ['', '', ''],
    armors: ['', '', '', '', '']
  };

  function isDefectRune(info) {
    return Boolean(info && (info.defect || (info.tierTag || '').includes('缺陷')));
  }

  function getKeysBySlot(slot, jobFilter = null, keepKey = '') {
    return Object.keys(runeInfo).filter(k => {
      const info = runeInfo[k];
      if (info.slot !== slot) return false;
      if (jobFilter && info.job !== jobFilter) return false;
      if (hideDefect && isDefectRune(info) && k !== keepKey) return false;
      return true;
    });
  }

  function getActiveStageTable() {
    const st = getS1Stage();
    if (st === 'early' && typeof runesEarly !== 'undefined') return runesEarly;
    return runes;
  }

  function getStageLabel() {
    return getS1Stage() === 'early' ? 'S1 開季／過渡' : 'S1 季末／終局';
  }

  function renderStageBar() {
    if (!builderStageBar || !app) return;
    const { el } = app;
    const st = getS1Stage();
    builderStageBar.replaceChildren();

    const sw = el('div', 'stage-switch');
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', '切換 10 格試配對照之 S1 階段');
    const opts = [
      { id: 'early', label: 'S1 開季／過渡（台服現況）' },
      { id: 'late', label: 'S1 季末／終局（韓服後期）' }
    ];
    for (const opt of opts) {
      const b = el('button', 'stage-btn', opt.label);
      b.type = 'button';
      b.dataset.builderStage = opt.id;
      b.setAttribute('aria-pressed', String(st === opt.id));
      b.onclick = () => {
        setS1Stage(opt.id);
        renderStageBar();
        renderReport();
      };
      sw.append(b);
    }

    const hint = el(
      'div',
      'stage-hint',
      st === 'early'
        ? '「套用該職 T0 預設」與吻合度對照台服 11/25 開季已實裝符文（不含未開放團本防具）。'
        : '「套用該職 T0 預設」與吻合度對照韓服 S1 季末定裝（含後續塔巴勒塔斯團本唯一防具）。'
    );
    builderStageBar.append(sw, hint);
  }

  function extractTierKeys(job, slotIndex) {
    const res = [[], [], []];
    const tbl = getActiveStageTable();
    const slotTiers = tbl[job][slotIndex];
    slotTiers.forEach((cell, idx) => {
      if (!cell) return;
      const mainOnly = cell.replace(/（[^）]*）/g, '');
      const matches = mainOnly.match(runePattern) || [];
      for (const m of matches) {
        if (!res[idx].includes(m)) res[idx].push(m);
      }
    });
    return res;
  }

  function fillRecommendedT0() {
    const wTiers = extractTierKeys(state.job, 0);
    const eTiers = extractTierKeys(state.job, 1);
    const aTiers = extractTierKeys(state.job, 2);

    state.weapon = wTiers[0][0] || wTiers[1][0] || '';
    state.emblem = eTiers[0][0] || eTiers[1][0] || '';

    state.accessories = [...ClassBuilds.get(state.job, getS1Stage()).keys];

    // 防具優先填滿 5 格，自動避開團本唯一雙裝衝突；開季模式對台服實裝職亦避開未實裝防具
    const isEarlyTwJob = getS1Stage() === 'early' && state.job !== '騎士' && state.job !== '暗黑術士';
    const armPool = [...aTiers[0], ...aTiers[1], ...aTiers[2]];
    const armPicked = [];
    let hasRaidUnique = false;
    for (const k of armPool) {
      if (!runeInfo[k] || runeInfo[k].slot !== '防具' || armPicked.includes(k)) continue;
      if (isEarlyTwJob && runeInfo[k].status !== '台服正式名') continue;
      if (RAID_UNIQUE_ARMORS.has(k)) {
        if (hasRaidUnique) continue;
        hasRaidUnique = true;
      }
      armPicked.push(k);
      if (armPicked.length === 5) break;
    }
    state.armors = [
      armPicked[0] || '', armPicked[1] || '', armPicked[2] || '',
      armPicked[3] || '', armPicked[4] || ''
    ];

    render();
    app.syncHash();
    app.showToast(`已帶入「${state.job}」${getStageLabel()} 建議參考配裝`);
  }

  function clearSlots() {
    state.weapon = '';
    state.emblem = '';
    state.accessories = ['', '', ''];
    state.armors = ['', '', '', '', ''];
    render();
    app.syncHash();
  }

  function makeSelect(options, currentVal, ariaLabel, onChange) {
    const sel = document.createElement('select');
    sel.className = 'slot-select';
    sel.setAttribute('aria-label', ariaLabel);
    sel.append(new Option('— 尚未選擇 —', ''));
    for (const k of options) {
      const info = runeInfo[k];
      const tag = info.tierTag && info.tierTag.includes('神話') ? ' [神話]'
        : info.defect ? ' [缺陷]'
        : info.tierTag && info.tierTag.includes('團本') ? ' [唯一]' : '';
      sel.append(new Option(`${info.zh}（${k}）${tag}`, k, false, k === currentVal));
    }
    sel.onchange = () => {
      onChange(sel.value);
      renderBuild();
      renderReport();
      renderPreviewChips();
      app.syncHash();
    };
    return sel;
  }

  function makeCardHead(titleText, slotName, jobQuery = '') {
    const { el } = app;
    const head = el('div', 'builder-card-head');
    head.append(el('h3', '', titleText));
    if (openCatalogForSlot) {
      const btn = el('button', 'builder-browse-btn', '從圖鑑挑 ↗');
      btn.type = 'button';
      btn.onclick = () => openCatalogForSlot(slotName, jobQuery, hideDefect);
      head.append(btn);
    }
    return head;
  }

  function renderSlots() {
    const { el } = app;
    slotsGrid.replaceChildren();

    // 左上：武器 (1)
    const wCard = el('section', 'builder-card');
    wCard.append(makeCardHead('武器（1 格）', '武器'));
    const wRow = el('div', 'builder-slot-row');
    wRow.append(el('span', 'builder-slot-idx', '主手'));
    wRow.append(makeSelect(getKeysBySlot('武器', null, state.weapon), state.weapon, '選擇武器符文', v => { state.weapon = v; }));
    wCard.append(wRow);
    slotsGrid.append(wCard);

    // 右上：徽章 (1)
    const eCard = el('section', 'builder-card');
    eCard.append(makeCardHead('徽章（1 格）', '徽章'));
    const eRow = el('div', 'builder-slot-row');
    eRow.append(el('span', 'builder-slot-idx', '徽章'));
    eRow.append(makeSelect(getKeysBySlot('徽章', null, state.emblem), state.emblem, '選擇徽章符文', v => { state.emblem = v; }));
    eCard.append(eRow);
    slotsGrid.append(eCard);

    // 左下：飾品 (3)
    const accCard = el('section', 'builder-card');
    accCard.append(makeCardHead(`${state.job} 專屬飾品（3 格）`, '飾品', state.job));
    state.accessories.forEach((val, idx) => {
      const r = el('div', 'builder-slot-row');
      r.append(el('span', 'builder-slot-idx', `飾品 ${idx + 1}`));
      r.append(makeSelect(getKeysBySlot('飾品', state.job, val), val, `選擇飾品 ${idx + 1}`, v => {
        state.accessories[idx] = v;
        perJobAccs.set(state.job, [...state.accessories]);
      }));
      accCard.append(r);
    });
    slotsGrid.append(accCard);

    // 右下：防具 (5)
    const armCard = el('section', 'builder-card');
    armCard.append(makeCardHead('防具（5 格）', '防具'));
    state.armors.forEach((val, idx) => {
      const r = el('div', 'builder-slot-row');
      r.append(el('span', 'builder-slot-idx', `防具 ${idx + 1}`));
      r.append(makeSelect(getKeysBySlot('防具', null, val), val, `選擇防具 ${idx + 1}`, v => { state.armors[idx] = v; }));
      armCard.append(r);
    });
    slotsGrid.append(armCard);
  }

  function renderPreviewChips() {
    const { el } = app;
    previewList.replaceChildren();
    const chosen = [
      state.weapon,
      state.emblem,
      ...state.accessories,
      ...state.armors
    ].filter(Boolean);

    for (const key of chosen) {
      const info = runeInfo[key];
      const chip = el('button', 'rune-chip', `${info.slot}・${info.zh}`);
      chip.type = 'button';
      chip.dataset.rune = key;
      chip.setAttribute('aria-describedby', 'rune-tooltip');
      previewList.append(chip);
    }

    // 空白槽位快捷篩選鈕：點擊直接跳轉反查圖鑑並自動篩好對應部位
    if (openCatalogForSlot) {
      const openSlots = [];
      if (!state.weapon) openSlots.push({ label: '＋ 挑武器', slot: '武器', q: '' });
      if (!state.emblem) openSlots.push({ label: '＋ 挑徽章', slot: '徽章', q: '' });
      const emptyAcc = state.accessories.filter(v => !v).length;
      if (emptyAcc) openSlots.push({ label: `＋ 挑${state.job}飾品 (${emptyAcc})`, slot: '飾品', q: state.job });
      const emptyArm = state.armors.filter(v => !v).length;
      if (emptyArm) openSlots.push({ label: `＋ 挑防具 (${emptyArm})`, slot: '防具', q: '' });
      for (const item of openSlots) {
        const b = el('button', 'builder-empty-slot', item.label);
        b.type = 'button';
        b.onclick = () => openCatalogForSlot(item.slot, item.q, hideDefect);
        previewList.append(b);
      }
    } else if (!chosen.length) {
      previewList.append(el('span', 'note-text', '選擇任一格符文後，這裡會出現可懸停／點擊檢視完整效果的標籤。'));
    }
  }

  // 戰鬥從 0 秒開始。區間平均只計 [start, end)，結束瞬間另列。
  const armorCurves = [
    { key: '땅울림', attack: t => 8 + Math.max(0, 30 - 2 * Math.floor(t / 3)) },
    { key: '주문매듭', attack: () => 24 },
    { key: '저무는 달', attack: t => 6 + 2 * Math.min(10, Math.floor(t / 30)) }
  ];

  function compareArmor(start, end) {
    if (!Number.isInteger(start) || !Number.isInteger(end) ||
        start < 0 || start >= end || end > 3600) return null;
    return armorCurves.map(({ key, attack }) => {
      let sum = 0;
      for (let t = start; t < end; t++) sum += attack(t);
      return { key, average: sum / (end - start), atEnd: attack(end) };
    });
  }

  function armorChecks({ job, weapon, emblem, accessories, armors }) {
    const alerts = [];
    const worn = [...new Set(armors.filter(Boolean))];
    const names = keys => keys.map(k => runeInfo[k].zh).join('、');
    const doubles = worn.filter(k => AWAKEN_ARMORS.has(k));
    const prophet = worn.includes('눈 먼 예언자');
    if (AWAKEN_EMBLEMS.has(emblem)) {
      const seconds = ['갈라진 땅', '흩날리는 검'].includes(emblem) ? 35 : 20;
      const trigger = emblem === '무자비한 포식자' ? '攻擊無防備目標時觸發' : '攻擊時有 50% 機率觸發';
      const parts = [trigger + (prophet ? '。盲眼預言者將冷卻從 90 秒縮至 52 秒。' : '。冷卻 90 秒。')];
      if (doubles.length) parts.push(names(doubles) + '只在覺醒後 20 秒內翻倍。');
      if (doubles.length && seconds === 35) parts.push('後 15 秒防具回到常駐值。');
      alerts.push({ level: 'info', title: runeInfo[emblem].zh + '｜覺醒 ' + seconds + ' 秒', desc: parts.join('') });
    } else if (doubles.length || prophet) {
      const parts = [];
      if (doubles.length) parts.push(names(doubles) + '保留常駐加成，缺少翻倍觸發。');
      if (prophet) parts.push('盲眼預言者沒有可縮短的覺醒冷卻。');
      alerts.push({ level: 'warn', title: '尚未搭配覺醒徽章', desc: parts.join('') });
    }

    const breakRules = {
      '돌격대장': '挑釁敵人',
      '환영': weapon === '밤+' ? '夜晚+施加恐懼持續傷害後再命中' : '命中帶有恐懼持續傷害的敵人，請確認自身（如武器附魔「無意識 ★6」）或隊友能提供',
      '쐐기': '攻擊無防備目標',
      '닫힌 운명': '攻擊命中'
    };
    const breakers = worn.filter(k => breakRules[k]);
    if (breakers.length) {
      alerts.push({
        level: breakers.length > 1 ? 'warn' : 'info',
        title: '防具破壞｜目標受傷 +10%，持續 10 秒',
        desc: breakers.map(k => runeInfo[k].zh + '需' + breakRules[k]).join('。')
          + '。同一目標的防具破壞不重複疊加，隊友也算。其他個人加成仍按各自條件判定。'
      });
    }
    function checkAilment(armor, ailment, bonus, source, specialist, mageRune, num) {
      if (!worn.includes(armor)) return;
      const fire = armor === '들불';
      const sources = [];
      if (weapon === source) sources.push(runeInfo[source].zh + '命中（冷卻 10 秒）');
      if (weapon === '메아리치는 진노') sources.push('迴盪震怒的' + (fire ? '重擊命中' : '連擊命中'));
      if (job === '魔法師') {
        const skill = accessories.includes(mageRune) ? runeInfo[mageRune].zh : runeInfo[mageRune].skill;
        sources.push('元素和諧下的 ' + num + ' 技' + skill);
      }
      if (job === specialist) sources.push('職業技能（確認有持續傷害）');
      if (job === '冰霜術士' && !fire && accessories.includes('수정')) sources.push('水晶+暴擊命中');
      if (job === '舞者' && accessories.includes('전환')) sources.push('轉換+依靈感切換，確認當次狀態');
      if (job === '戰士' && fire && accessories.includes('참격')) sources.push('斬擊+的灼傷，請核對狀態圖示');
      const enchantHint = fire ? '武器附魔「火焰 ★6」' : '武器附魔「寒氣 ★6」';
      const hint = sources.length ? '自身可查' + sources.join('、') + '（亦可用' + enchantHint + '補覆蓋）。'
        : '試配未確認自身來源，可查技能、' + enchantHint + '或搭配' + runeInfo[source].zh + '。';
      alerts.push({
        level: 'info',
        title: runeInfo[armor].zh + '｜確認' + ailment + '來源',
        desc: hint + '隊友也可提供。命中帶有' + ailment + '持續傷害的目標才觸發' + bonus
          + '，持續 5 秒（冷卻 3 秒）。單有屬性傷害不足以判定。'
      });
    }
    checkAilment('들불', '灼燒', '暴擊率 +14%', '불길', '火焰術士', '운석', 2);
    checkAilment('설산', '冰凍', '追擊機率 +16%', '결정', '冰霜術士', '서리가시', 3);
    const timing = [];
    if (worn.includes('땅울림')) timing.push('地鳴常駐攻擊力 +8%，開戰另加 30%，每 3 秒降 2 個百分點，第 45 秒仍有 +8%。');
    if (worn.includes('주문매듭')) timing.push('咒文繩結攻擊力 +24%，絕招量條獲得量 -15%，永恆無法消除此代價。');
    if (worn.includes('저무는 달')) timing.push('西沉之月攻防各 +6%，每 30 秒再加 2%，5 分鐘滿層各 +26%。');
    if (timing.length) alerts.push({ level: 'info', title: '過渡防具｜看戰鬥長度與開大頻率', desc: timing.join('') });
    return alerts;
  }

  let comparison, fromSec, toSec;

  function rangeRows() {
    return compareArmor(fromSec.valueAsNumber, toSec.valueAsNumber);
  }

  function renderComparison() {
    const rows = rangeRows();
    const status = comparison.querySelector('#ac-status');
    const table = comparison.querySelector('table');
    table.hidden = !rows;
    if (!rows) {
      status.textContent = '請輸入 0～3600 的整秒，結束時間要晚於開始時間。';
      return;
    }
    const ref = comparison.querySelector('input:checked').value;
    const base = rows.find(row => row.key === ref);
    status.textContent = '攻擊力加成 · ' + (toSec.valueAsNumber - fromSec.valueAsNumber) + ' 秒平均，與' + runeInfo[ref].zh + '比較';
    const fmt = n => (n > 0 ? '+' : '') + Number(n.toFixed(2));
    rows.forEach(({ key, average, atEnd }, i) => {
      const tr = table.tBodies[0].rows[i];
      tr.querySelector('small').hidden = !state.armors.includes(key);
      tr.cells[1].textContent = fmt(average) + '%';
      tr.cells[2].textContent = fmt(atEnd) + '%';
      tr.cells[3].textContent = key === ref ? '基準' : fmt(average - base.average);
    });
  }

  function initComparison() {
    const { el } = app;
    comparison = document.querySelector('#armor-compare');
    fromSec = comparison.querySelector('#ac-start');
    toSec = comparison.querySelector('#ac-end');
    const update = () => { renderComparison(); app.syncHash(); };
    for (const [i, { key }] of armorCurves.entries()) {
      const info = runeInfo[key];
      const tr = comparison.querySelector('tbody').insertRow();
      const th = el('th');
      th.scope = 'row';
      const label = el('label');
      const radio = el('input');
      radio.type = 'radio';
      radio.name = 'armor-ref';
      radio.value = key;
      radio.checked = i === 0;
      label.append(radio, info.zh);
      th.append(label, el('small', '', '試配中'));
      tr.append(th, el('td'), el('td'), el('td'));
      comparison.querySelector('ul').append(el('li', '', info.zh + '｜' + info.effect));
    }
    for (const seconds of [30, 60, 180, 300]) {
      const btn = el('button', 'tool-btn', seconds + ' 秒');
      btn.type = 'button';
      btn.onclick = () => { fromSec.value = 0; toSec.value = seconds; update(); };
      comparison.querySelector('.ac-presets').append(btn);
    }
    comparison.oninput = update;
    comparison.ontoggle = () => app.syncHash();
    renderComparison();
  }

  function renderReport() {
    renderComparison();
    const { el } = app;
    reportBox.replaceChildren();

    const chosenAcc = state.accessories.filter(Boolean);
    const chosenArm = state.armors.filter(Boolean);
    const allChosen = [state.weapon, state.emblem, ...chosenAcc, ...chosenArm].filter(Boolean);

    if (!allChosen.length) {
      reportBox.append(el('p', 'note-text', '填入符文或點「套用該職 T0 預設」，即可查看聯動與衝突提示。'));
      return;
    }

    const alerts = []; // { level: 'warn' | 'ok' | 'info', title, desc }

    // 1. 重複符文檢查
    const dupAcc = chosenAcc.filter((v, i) => chosenAcc.indexOf(v) !== i);
    const dupArm = chosenArm.filter((v, i) => chosenArm.indexOf(v) !== i);
    if (dupAcc.length || dupArm.length) {
      const names = [...new Set([...dupAcc, ...dupArm])].map(k => runeInfo[k].zh).join('、');
      alerts.push({
        level: 'warn',
        title: '重複裝備相同符文',
        desc: `偵測到重複放入「${names}」，同名符文無法疊加效果，建議替換其中一格。`
      });
    }

    // 只使用逐顆核對過的改造技號。同名重複由上方處理。
    const bySkill = new Map();
    for (const key of new Set(chosenAcc)) {
      const info = runeInfo[key];
      if (!Number.isInteger(info.skillNo)) continue;
      if (!bySkill.has(info.skillNo)) bySkill.set(info.skillNo, []);
      bySkill.get(info.skillNo).push(info);
    }
    for (const [num, items] of bySkill) {
      if (items.length < 2) continue;
      alerts.push({
        level: 'warn',
        title: `兩種飾品都改造 ${num} 技「${[...new Set(items.map(item => item.skill))].join('／')}」`,
        desc: `${items.map(item => item.zh).join('、')} 作用於同一招。建議擇一搭配，實際生效情況請看遊戲內技能說明。`
      });
    }

    // 2. 團本巨神碎片「唯一」防具衝突
    const raidEquipped = [...new Set(chosenArm.filter(k => RAID_UNIQUE_ARMORS.has(k)))];
    if (raidEquipped.length > 1) {
      alerts.push({
        level: 'warn',
        title: '團本「唯一」防具衝突',
        desc: '同時裝備了「蒼白閃光」與「搖曳之火」，兩者屬巨神碎片唯一系列僅能生效 1 顆，請擇一保留。'
      });
    } else if (raidEquipped.length === 1) {
      alerts.push({
        level: 'ok',
        title: `團本過載核心：${runeInfo[raidEquipped[0]].zh}`,
        desc: '已裝備 1 顆巨神碎片唯一防具（無衝突），實戰記得搭配充能附魔觸發過載爆發。'
      });
    }

    // 3. 缺陷裝與神話「永恆」抵銷檢核
    const defectRunes = [...new Set(allChosen.filter(k => runeInfo[k].defect))];
    const hasEternity = chosenArm.includes('영원');
    if (defectRunes.length && hasEternity) {
      alerts.push({
        level: 'ok',
        title: '缺陷流成形（已由「永恆」完全消除負面效果）',
        desc: `神話防具「永恆」已抵銷「${defectRunes.map(k => runeInfo[k].zh).join('、')}」的缺陷，並額外提供技能與普攻傷害 +15%。`
      });
    } else if (defectRunes.length && !hasEternity) {
      const detail = defectRunes.map(k => `${runeInfo[k].zh}（${runeInfo[k].defect}）`).join('；');
      alerts.push({
        level: 'warn',
        title: `含有 ${defectRunes.length} 項缺陷副作用`,
        desc: `${detail}。若欲消除副作用，可在防具格搭配神話符文「永恆」。`
      });
    } else if (hasEternity && !defectRunes.length) {
      alerts.push({
        level: 'info',
        title: '已裝備神話「永恆」，目前無搭配缺陷符文',
        desc: '「永恆」單穿仍有技傷／普攻 +15%，但搭配隱士+、暴君、角鬥士+、古代守護者、近衛兵+、無法者、神殿騎士或執政官可進一步放大上限。'
      });
    }

    // 4. 覺醒、破甲、狀態來源與過渡防具
    alerts.push(...armorChecks(state));

    // 5. 職業推薦吻合度、台服實裝提醒與飾品符文之語命中
    const unreleasedChosen = [...new Set(allChosen.filter(k => runeInfo[k].status !== '台服正式名'))];
    if (unreleasedChosen.length) {
      alerts.push({
        level: 'info',
        title: `含 ${unreleasedChosen.length} 顆台服 11/25 尚未實裝之未來視符文`,
        desc: `${unreleasedChosen.map(k => runeInfo[k].zh).join('、')} 目前尚未收錄於台服 8★ 圖鑑（屬後續塔巴勒塔斯團本或未開放職業），僅供未來視規劃參考。`
      });
    }

    const t0Set = new Set([
      ...extractTierKeys(state.job, 0)[0],
      ...extractTierKeys(state.job, 1)[0],
      ...extractTierKeys(state.job, 2)[0],
      ...extractTierKeys(state.job, 3)[0]
    ]);
    const t12Set = new Set([
      ...extractTierKeys(state.job, 0)[1], ...extractTierKeys(state.job, 0)[2],
      ...extractTierKeys(state.job, 1)[1], ...extractTierKeys(state.job, 1)[2],
      ...extractTierKeys(state.job, 2)[1], ...extractTierKeys(state.job, 2)[2],
      ...extractTierKeys(state.job, 3)[1], ...extractTierKeys(state.job, 3)[2]
    ]);
    const uniqAll = [...new Set(allChosen)];
    const hitT0 = uniqAll.filter(k => t0Set.has(k)).length;
    const hitT12 = uniqAll.filter(k => !t0Set.has(k) && t12Set.has(k)).length;
    alerts.push({
      level: 'info',
      title: `已填入 ${allChosen.length} / 10 格（符合「${state.job}・${getStageLabel()}」T0：${hitT0} 顆、T1／T2：${hitT12} 顆）`,
      desc: `此統計對照「${getStageLabel()}」推薦表，實戰仍可視手邊高星符文靈活混搭。`
    });

    // 8★ 飾品符文之語對照
    if (chosenAcc.length) {
      const chosenAccNames = chosenAcc.map(k => runeInfo[k].zh);
      const rwMatches = safeRunewords
        .filter(rw => rw.family.includes(`（${state.job}）`))
        .map(rw => {
          const hits = rw.runes.filter(rn => chosenAccNames.some(cn => rn.includes(cn) || cn.includes(rn.replace(/（.*）/, ''))));
          return { rw, hits };
        })
        .filter(x => x.hits.length > 0);
      if (rwMatches.length) {
        const desc = rwMatches
          .map(x => `「${x.rw.name}」（${x.rw.bonus}）已含 ${x.hits.length}/5 顆：${x.hits.join('、')}`)
          .join('；');
        alerts.push({
          level: 'ok',
          title: '8★ 飾品符文之語收藏對照',
          desc
        });
      }
    }

    const list = el('div', 'check-list');
    for (const a of alerts) {
      const item = el('div', `check-item is-${a.level}`);
      item.append(el('strong', '', a.title), el('p', '', a.desc));
      list.append(item);
    }
    reportBox.append(list);
  }

  function matchedBuild() {
    return ClassBuilds.matching(state.job, getS1Stage(), state.accessories);
  }

  function applyBuild(build) {
    state.accessories = [...build.keys];
    perJobAccs.set(state.job, [...state.accessories]);
    render();
    app.syncHash();
  }

  function renderBuild() {
    const bar = document.querySelector('#builder-build');
    const build = matchedBuild();
    bar.replaceChildren(ClassBuilds.picker(app, state.job, getS1Stage(), build, next => {
      applyBuild(next);
      bar.querySelector('select').focus({preventScroll: true});
    }));
    if (!build) {
      bar.append(app.el('span', 'build-info', '選流派只更換三件飾品，保留武器、徽章與防具。'));
      return;
    }
    const info = app.el('span', 'build-info', (build.preview ? '韓服前瞻 · ' : '') + build.names.join('、'));
    info.append(document.createElement('br'), '特化　' + build.combos.join(' ／ '));
    const runesBtn = app.el('button', 'tool-btn build-runes', '看符文推薦 →');
    runesBtn.type = 'button';
    runesBtn.onclick = () => {
      RuneCenter.openJob(build.job, null, true, null, build);
      document.querySelector('#panel').scrollIntoView({block: 'start'});
    };
    const actions = app.el('div', 'panel-tools');
    actions.append(ClassBuilds.rotation(app, build), runesBtn);
    bar.append(info, actions);
  }

  function formatPlainSummary() {
    const build = matchedBuild();
    const fmt = k => (k && runeInfo[k]) ? `${runeInfo[k].zh} (${k})` : '—';
    return [
      `【瑪奇 Mobile ${getStageLabel()} 10 格試配｜${state.job}】`,
      ...(build ? [`■ ${build.label}｜特化 ${build.combos.join(' ／ ')}`] : []),
      `■ 武器：${fmt(state.weapon)}`,
      `■ 徽章：${fmt(state.emblem)}`,
      `■ 飾品：${state.accessories.map(fmt).join(' ＋ ')}`,
      `■ 防具：${state.armors.map(fmt).join(' ／ ')}`
    ].join('\n');
  }

  function render() {
    renderStageBar();
    renderBuild();
    jobSelect.value = state.job;
    renderSlots();
    renderPreviewChips();
    renderReport();
  }

  function init(ctx, shared) {
    app = ctx;
    allJobs = shared.allJobs;
    runePattern = shared.runePattern;
    safeRunewords = shared.safeRunewords;
    if (shared.getS1Stage) getS1Stage = shared.getS1Stage;
    if (shared.setS1Stage) setS1Stage = shared.setS1Stage;
    if (shared.openCatalogForSlot) openCatalogForSlot = shared.openCatalogForSlot;

    initComparison();
    builderStageBar = document.querySelector('#builder-stage-bar');
    jobSelect = document.querySelector('#builder-job');
    fillT0Btn = document.querySelector('#builder-fill-t0');
    hideDefectBtn = document.querySelector('#builder-hide-defect');
    clearBtn = document.querySelector('#builder-clear');
    copyBtn = document.querySelector('#builder-copy');
    shareBtn = document.querySelector('#builder-share');
    slotsGrid = document.querySelector('#builder-slots');
    reportBox = document.querySelector('#builder-report');
    previewList = document.querySelector('#builder-preview-chips');

    for (const j of allJobs) {
      jobSelect.append(new Option(j, j, false, j === state.job));
    }
    jobSelect.onchange = () => {
      setJob(jobSelect.value);
      app.syncHash();
    };

    fillT0Btn.onclick = () => {
      fillRecommendedT0();
      perJobAccs.set(state.job, [...state.accessories]);
    };
    if (hideDefectBtn) {
      hideDefectBtn.onclick = () => {
        hideDefect = !hideDefect;
        hideDefectBtn.setAttribute('aria-pressed', String(hideDefect));
        renderSlots();
        renderPreviewChips();
      };
    }
    clearBtn.onclick = () => {
      clearSlots();
      perJobAccs.set(state.job, ['', '', '']);
    };
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(formatPlainSummary());
        app.showToast(`已複製「${state.job}」10 格試配摘要`);
      } catch (_) {
        app.showToast('瀏覽器未允許自動複製，請手動選取');
      }
    };
    shareBtn.onclick = async () => {
      if (comparison.open && !rangeRows()) {
        app.showToast('請先修正比較區間，或收合比較再分享');
        return;
      }
      app.syncHash();
      try {
        await navigator.clipboard.writeText(location.href);
        app.showToast('已複製 10 格試配專屬分享連結');
      } catch (_) {
        app.showToast('已更新網址列，可直接複製網址分享');
      }
    };

    // 讓試配區預覽標籤同樣支援共用懸停效果浮窗
    shared.attachTooltipContainer(previewList);
    render();
  }

  function hasRune(key) {
    return state.weapon === key
      || state.emblem === key
      || state.accessories.includes(key)
      || state.armors.includes(key);
  }

  function setJob(job) {
    if (!allJobs.includes(job) || state.job === job) return;
    perJobAccs.set(state.job, [...state.accessories]);
    state.job = job;
    const saved = perJobAccs.get(job);
    state.accessories = saved ? [...saved] : ['', '', ''];
    render();
  }

  function equipRune(key) {
    const info = runeInfo[key];
    if (!info) return { ok: false, reason: '找不到此符文資料' };
    if (info.slot === '武器') {
      state.weapon = key;
    } else if (info.slot === '徽章') {
      state.emblem = key;
    } else if (info.slot === '飾品') {
      // 已選或滿格會提前返回，切職時先同步畫面與暫存。
      setJob(info.job);
      if (state.accessories.includes(key)) {
        return { ok: true, already: true, msg: `「${info.zh}」已在 ${state.job} 試配中` };
      }
      const emptyIdx = state.accessories.indexOf('');
      if (emptyIdx === -1) {
        return { ok: false, full: true, msg: `${state.job} 飾品 3 格已放滿，請先到 10 格試配調整` };
      }
      state.accessories[emptyIdx] = key;
      perJobAccs.set(state.job, [...state.accessories]);
    } else if (info.slot === '防具') {
      if (state.armors.includes(key)) {
        return { ok: true, already: true, msg: `「${info.zh}」已在 10 格試配中` };
      }
      const emptyIdx = state.armors.indexOf('');
      if (emptyIdx === -1) {
        return { ok: false, full: true, msg: '防具 5 格已放滿，請先到 10 格試配調整' };
      }
      state.armors[emptyIdx] = key;
    } else {
      return { ok: false, reason: '不支援的部位' };
    }
    render();
    return { ok: true, msg: `已加入「${state.job}」10 格試配（${info.slot}：${info.zh}）` };
  }

  return {
    init,
    hasRune,
    equipRune,
    applyBuild,
    syncStageUI() {
      renderStageBar();
      renderBuild();
      renderReport();
    },
    setJob,
    getHashParams() {
      const p = new URLSearchParams();
      if (getS1Stage() === 'late') p.set('stage', 'late');
      p.set('mode', 'builder');
      if (comparison.open && rangeRows()) {
        p.set('time', fromSec.valueAsNumber + '-' + toSec.valueAsNumber);
        p.set('ref', comparison.querySelector('input:checked').value);
      }
      p.set('job', state.job);
      const build = matchedBuild();
      if (build) p.set('build', build.id);
      if (state.weapon) p.set('w', state.weapon);
      if (state.emblem) p.set('e', state.emblem);
      if (state.accessories.some(Boolean)) p.set('acc', state.accessories.join(','));
      if (state.armors.some(Boolean)) p.set('arm', state.armors.join(','));
      return p;
    },
    applyHashParams(params) {
      const span = /^(\d{1,4})-(\d{1,4})$/.exec(params.get('time') || '');
      comparison.open = Boolean(span && compareArmor(+span[1], +span[2]));
      fromSec.value = comparison.open ? +span[1] : 0;
      toSec.value = comparison.open ? +span[2] : 60;
      const refIndex = armorCurves.findIndex(curve => curve.key === params.get('ref'));
      comparison.querySelectorAll('input[type=radio]')[Math.max(0, refIndex)].checked = true;
      const job = params.get('job');
      if (job && allJobs.includes(job)) state.job = job;
      const w = params.get('w');
      state.weapon = (w && runeInfo[w] && runeInfo[w].slot === '武器') ? w : '';
      const e = params.get('e');
      state.emblem = (e && runeInfo[e] && runeInfo[e].slot === '徽章') ? e : '';
      const accRaw = (params.get('acc') || '').split(',');
      state.accessories = [0, 1, 2].map(i => {
        const k = accRaw[i] || '';
        return (k && runeInfo[k] && runeInfo[k].slot === '飾品' && runeInfo[k].job === state.job) ? k : '';
      });
      // 舊網址及手動調整過的槽位優先，只有純流派網址才補三件。
      if (!params.has('acc') && job === state.job && params.has('build')) {
        const build = ClassBuilds.list(job, getS1Stage()).find(b => b.id === params.get('build'));
        if (build) state.accessories = [...build.keys];
      }
      perJobAccs.set(state.job, [...state.accessories]);
      const armRaw = (params.get('arm') || '').split(',');
      state.armors = [0, 1, 2, 3, 4].map(i => {
        const k = armRaw[i] || '';
        return (k && runeInfo[k] && runeInfo[k].slot === '防具') ? k : '';
      });
      render();
    }
  };
})();
