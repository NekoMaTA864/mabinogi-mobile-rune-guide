// 模組 1B：符文 10 格試配檢核器（1 武器＋1 徽章＋3 飾品＋5 防具）
// 純前端即時檢核：缺陷與「永恆」抵銷、團本巨神碎片唯一衝突、覺醒套組覆蓋、異常聯動、T0–T2 吻合度與 8★ 飾品符文之語。
window.BuildChecker = (() => {
  const AWAKEN_EMBLEMS = new Set([
    '아득한 빛', '갈라진 땅', '산맥 군주', '부서진 하늘',
    '대마법사', '흩날리는 검', '무자비한 포식자', '녹아내리는 대지'
  ]);
  const AWAKEN_ARMORS = new Set(['압도적인 힘', '섬세한 손놀림']);
  const RAID_UNIQUE_ARMORS = new Set(['창백한 섬광', '일렁이는 불꽃']);

  let app = null, reserve;
  let allJobs = [];
  let runePattern = null;
  let safeRunewords = [];
  let getS1Stage = () => 'early';
  let setS1Stage = () => {};
  let openCatalogForSlot = null;

  // DOM 節點
  let builderStageBar, jobSelect, fillT0Btn, hideDefectBtn, clearBtn, copyBtn, copyMdBtn, cardBtn, shareBtn;
  let slotsGrid, reportBox, previewList;
  let cardDialog, cardCanvas, cardStatus, cardThemeBtn, cardCopyBtn, cardDownloadBtn, cardShareBtn, cardCloseBtn;
  let cardDark = false;
  let cardOpener = null;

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
        ? '「套用該職 T0 預設」與吻合度對照台服 12/16 圖鑑收錄符文（不含未開放團本防具）。'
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

  function targetGear(job, build) {
    const target = {};
    const wTiers = extractTierKeys(job, 0);
    const eTiers = extractTierKeys(job, 1);
    const aTiers = extractTierKeys(job, 2);

    target.weapon = wTiers[0][0] || wTiers[1][0] || '';
    target.emblem = eTiers[0][0] || eTiers[1][0] || '';

    target.accessories = [...build.keys];

    // 防具優先填滿 5 格，自動避開團本唯一雙裝衝突；開季模式對台服實裝職亦避開未實裝防具
    const isEarlyTwJob = getS1Stage() === 'early' && job !== '騎士';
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
    target.armors = [
      armPicked[0] || '', armPicked[1] || '', armPicked[2] || '',
      armPicked[3] || '', armPicked[4] || ''
    ];

    return target;
  }

  function fillRecommendedT0() {
    Object.assign(state,targetGear(state.job,ClassBuilds.get(state.job,getS1Stage())));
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
      const pos=ariaLabel.startsWith('選擇防具 ')? Number(ariaLabel.slice(-1))-1 : -1;
      if (reserve && k!==currentVal && !reserve.allowed(k,pos)) continue;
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
      r.append(el('span', 'builder-slot-idx', ['頭盔','上衣','下著','手套','鞋子'][idx]));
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

  // 開戰為 0 秒，平均採 [start, end)，另列 end 瞬間。
  const armorCurves = [
    { key: '땅울림', attack: t => 8 + Math.max(0, 30 - 2 * Math.floor(t / 3)) },
    { key: '주문매듭', attack: () => 24 },
    { key: '저무는 달', attack: t => 6 + 2 * Math.min(10, Math.floor(t / 30)) },
    { key: '여명', field: 'dawn', rate: 3.5 },
    { key: '바위 감시자', field: 'rock', rate: 0.22 },
    { key: '지휘관', field: 'cmd', rate: 4.5 },
    { key: '불안정한 힘', field: 'down', damage: 22 },
    { key: '분쇄', field: 'hit', damage: 28 }
  ];

  // 可填有效時間占比，或開戰後發動的秒數。跨起點截取，重疊只計一次。
  function effectShare(value, duration, start, end) {
    const text = String(value).trim().replaceAll('％', '%');
    if (!text) return 0;
    if (/^\d+(?:\.\d+)?%$/.test(text)) {
      const percent = Number(text.slice(0, -1));
      return percent <= 100 ? percent / 100 : null;
    }
    const times = text.split(/[,，、\s]+/);
    if (times.some(t => !/^\d+$/.test(t) || Number(t) > 3600)) return null;
    let seconds = 0, until = start;
    for (const t of times.map(Number).sort((a,b) => a-b)) {
      const stop = Math.min(end, t + duration);
      seconds += Math.max(0, stop - Math.max(until, t));
      until = Math.max(stop, until);
    }
    return seconds / (end - start);
  }

  // 副詞條只計點數。另有獨立實測倍率時，才納入輸出比較。
  function starComparison(oldAtk, oldDmg, atk, dmg, candidate, gain) {
    if (![oldAtk,oldDmg,atk,dmg,candidate,gain].every(Number.isFinite)
        || oldAtk < 0 || oldAtk > 100 || oldDmg < 0 || oldDmg > 100
        || gain < -100 || gain > 100 || candidate <= 0) return null;
    const factor = (1 + oldAtk / (100 + atk)) * (1 + oldDmg / (100 + dmg));
    return { factor, ratio: candidate / factor * (1 + gain / 100), threshold: (factor / candidate - 1) * 100 };
  }

  function compareArmor(start, end, inputs = {}) {
    if (!Number.isInteger(start) || !Number.isInteger(end) ||
        start < 0 || start >= end || end > 3600) return null;
    const params = { atk: 0, dmg: 0, dawn: 6, rock: 100, cmd: 4, down: '', hit: '', ...inputs };
    for (const [key, max] of Object.entries({ atk: 1000, dmg: 1000, dawn: 6, rock: 100, cmd: 5 })) {
      if (!Number.isFinite(params[key]) || params[key] < 0 || params[key] > max) return null;
    }
    const down = effectShare(params.down, 30, start, end);
    const hit = effectShare(params.hit, 10, start, end);
    if (down === null || hit === null) return null;
    return armorCurves.map(({ key, attack, field, rate, damage }) => {
      let average, atEnd = null, dmg = 0, coverage = null;
      if (attack) {
        let sum = 0;
        for (let t = start; t < end; t++) sum += attack(t);
        average = sum / (end - start);
        atEnd = attack(end);
      } else if (damage) {
        average = atEnd = field === 'hit' ? 6 : 0;
        coverage = field === 'hit' ? hit : 1 - down;
        dmg = damage * coverage;
      } else {
        average = rate * params[field];
      }
      // 兩類加成各自相加、兩類之間相乘的假設；混合型粉碎的攻擊為常數。
      const factor = (1 + average / (100 + params.atk)) * (1 + dmg / (100 + params.dmg));
      return { key, average, atEnd, dmg, coverage, factor };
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

  let comparison, fromSec, toSec, refSelect, altSelect, showAll;
  const conditions = {
    dawn: ['黎明＋平均層數', '6', '每層 10 秒。預設滿層示例，請填平均 0～6 層。'],
    rock: ['岩石監視者覆蓋 %', '100', '重擊命中 7 次後提升 6 秒。預設全程生效，請填實際覆蓋 0～100。'],
    cmd: ['指揮官平均層數', '4', '五種判定各維持 8 秒。填 0～5，預設以 4 層示例。'],
    down: ['不穩之力失效', '', '自身被破防後停用 30 秒。填失效起點（如 5,42）或失效占比（如 25%）。空白視為未失效。'],
    hit: ['粉碎＋觸發', '', '命中無防備後增傷 10 秒。填發動時點（如 5,32）或增傷覆蓋（如 25%）。空白視為未觸發。']
  };
  const acInput = key => comparison.querySelector('#ac-' + key);
  const crossStar = () => acInput('cross').checked;
  const oldProfiles = {
    giant: [20,0,'岩石巨人以 20% 攻擊全程生效示例，請依實際平均調低。'],
    mana: [14,0,'魔力激流以 4 層示例，每層攻擊 3.5%。'],
    plain: [0,12,'平原流浪者以移動技全程覆蓋示例，未計跑速。'],
    crystal: [0,12,'共鳴水晶以平均 6 層示例，每層增傷 2%，有毀滅烙印時每層 2.6%。另計失去連動的代價。'],
    custom: [0,0,'請輸入六星符文在所選時段的平均加成。未填入的攻速、冷卻或額外傷害不計。']
  };
  const starDefaults = {old:'giant',oldAtk:'20',oldDmg:'0',gain:''};
  function setupLines() {
    const grid = acInput('lines');
    for (const text of ['刻印','★6 現有','★8 預覽']) grid.append(app.el('strong','',text));
    for (const [key,label,options,pair] of [
      ['def','防禦',null,['','']],
      ['guard','第一條',['傷害減少','要害迴避','恢復力'],['306','401']],
      ['power','第二條',['暴擊','追擊','破防','強擊強化','連擊強化','連段強化','技能威力','快速技能','快速攻擊','廣域強化','絕招'],['204','268']]
    ]) {
      if (options) {
        grid.append(app.el('span','',label));
        for (const star of [6,8]) {
          const id = key+'Type'+star;
          const select = app.el('select','tool-select');
          select.id='ac-'+id;
          select.setAttribute('aria-label',star+'星'+label+'種類');
          for (const name of ['未指定',...options]) select.add(new Option(name,name));
          starDefaults[id]='未指定';
          grid.append(select);
        }
      }
      grid.append(app.el('span','',options?'點數':label));
      for (const [i,star] of [6,8].entries()) {
        const id=key+star;
        const input=app.el('input','num-input');
        Object.assign(input,{id:'ac-'+id,type:'number',min:0,max:99999,step:1,inputMode:'numeric',placeholder:'選填',value:pair[i]});
        input.setAttribute('aria-label',star+'星'+label+'數值');
        starDefaults[id]=pair[i];
        grid.append(input);
      }
    }
  }

  function pointSummary(fmt) {
    const sample = ['guard6','guard8','power6','power8'].every(id => acInput(id).value === starDefaults[id]);
    return (sample ? '傳說 +11 範例 · ' : '') + ['def','guard','power'].map((key,i)=>{
      const a=acInput(key+6), b=acInput(key+8);
      const label=['防禦','第一條','第二條'][i];
      if(!a.value || !b.value) return label+'未比較';
      if(i) {
        const x=acInput(key+'Type6').value, y=acInput(key+'Type8').value;
        if(x!==y) return x+' '+a.value+' → '+y+' '+b.value;
        if(x!=='未指定') return x+' '+fmt(b.valueAsNumber-a.valueAsNumber);
      }
      return label+(i?'（同類時）':'')+' '+fmt(b.valueAsNumber-a.valueAsNumber);
    }).join(' · ');
  }

  const selectedCurve = key => showAll.checked || (!crossStar() && key === refSelect.value) || key === altSelect.value;

  let modelError = '';
  function rangeRows() {
    modelError = '';
    const inputs = {};
    for (const key of ['atk','dmg']) {
      const input = acInput(key);
      inputs[key] = !input.value && !input.validity.badInput ? 0 : input.valueAsNumber;
    }
    for (const {key, field, rate} of armorCurves) {
      if (!field || !selectedCurve(key)) continue;
      const input = acInput(field);
      inputs[field] = rate ? input.valueAsNumber : input.value;
    }
    const rows = compareArmor(fromSec.valueAsNumber, toSec.valueAsNumber, inputs);
    if (!crossStar() || !rows) return rows;
    if (acInput('stars').querySelector(':invalid')) return null;
    const average = acInput('oldAtk').valueAsNumber;
    const dmg = acInput('oldDmg').valueAsNumber;
    let gain = Number(acInput('gain').value);
    let raw = null;
    if (acInput('auto').checked) {
      const stats = Object.fromEntries(ArmorStats.fields.map(([key])=>[key,acInput(key).disabled ? '' : acInput(key).value]));
      const result = ArmorStats.estimate(stats,acInput('powerType6').value,acInput('powerType8').value,
        acInput('power6').valueAsNumber,acInput('power8').valueAsNumber);
      if (result.error) {
        modelError = result.error;
        return null;
      }
      const d = 100 + inputs.dmg;
      const old = d + dmg + result.skillOld;
      const oldAttack = 1 + average/(100+inputs.atk);
      for (const row of rows) {
        const factor = 1 + row.average/(100+inputs.atk);
        const plain = (d + row.dmg + result.skillOld) / old;
        row.rawRatio = factor / oldAttack * plain;
        row.lineRatio = result.ratio * (d+row.dmg+result.skillNew)/(d+row.dmg+result.skillOld);
        row.factor = row.rawRatio * row.lineRatio * oldAttack * old/d;
      }
      raw = rows.find(r=>r.key===altSelect.value);
      rows.unshift({key:'old',average,dmg,coverage:null,atEnd:null,factor:oldAttack*old/d,
        ratio:raw.rawRatio*raw.lineRatio,threshold:(1/raw.rawRatio-1)*100,autoGain:(raw.lineRatio-1)*100});
      return rows;
    }
    const result = starComparison(average,dmg,inputs.atk,inputs.dmg,rows.find(r=>r.key===altSelect.value).factor,gain);
    if (!result) return null;
    for (const row of rows) row.factor *= 1 + gain / 100;
    rows.unshift({key:'old', average,dmg, coverage:null,atEnd:null,...result});
    return rows;
  }

  function renderComparison() {
    const { el } = app;
    const cross = crossStar();
    refSelect.parentElement.hidden = acInput('swap').hidden = cross;
    acInput('old-label').hidden = acInput('stars').hidden = !cross;
    acInput('stars').querySelectorAll('input,select').forEach(i=>i.disabled=!cross);
    const auto = acInput('auto').checked;
    acInput('manual').hidden = auto;
    acInput('gain').disabled = !cross || auto;
    acInput('model').hidden = !auto;
    const needed = ArmorStats.needed(acInput('powerType6').value,acInput('powerType8').value);
    for (const [key] of ArmorStats.fields) {
      const field = acInput(key);
      field.parentElement.hidden = !needed.has(key);
      field.disabled = !cross || !auto || !needed.has(key);
    }
    acInput('example').textContent = oldProfiles[acInput('old').value][2];
    acInput('points').textContent = '';
    const status = acInput('status');
    const table = comparison.querySelector('table');
    const body = table.tBodies[0];
    body.replaceChildren();
    const notes = comparison.querySelector('ul');
    notes.replaceChildren();
    acInput('endpoint').textContent = '';
    for (const {key,field} of armorCurves) {
      if (field) acInput(field).parentElement.hidden = !selectedCurve(key);
      if (selectedCurve(key)) notes.append(el('li', '', runeInfo[key].zh + '｜' + runeInfo[key].effect));
    }
    const atk = acInput('atk').value;
    const dmg = acInput('dmg').value;
    comparison.querySelector('.ac-base summary').textContent = atk || dmg
      ? '已有加成 · 攻擊 ' + (atk || '0') + '%／傷害 ' + (dmg || '0') + '%'
      : '已有加成（選填）';
    const rows = rangeRows();
    table.hidden = !rows;
    status.replaceChildren();
    if (!rows) {
      if (modelError) {
        acInput('preview').open = true;
        status.textContent = modelError;
        return;
      }
      const bad = [...comparison.querySelectorAll('input')].find(i => !i.parentElement.hidden && !i.validity.valid);
      if (bad?.closest('#ac-preview')) acInput('preview').open = true;
      if (bad?.closest('.ac-base')) bad.closest('.ac-base').open = true;
      status.textContent = bad ? '請檢查「' + (bad.getAttribute('aria-label') || bad.parentElement.firstChild.textContent.trim()) + '」的輸入範圍。'
        : compareArmor(fromSec.valueAsNumber, toSec.valueAsNumber) ? '請填 0～3600 的發動秒數，或 0%～100% 的比例。' : '結束秒數須大於起點，請填 0～3600 的整秒。';
      return;
    }
    const base = cross ? rows[0] : rows.find(row => row.key === refSelect.value);
    const alt = rows.find(row => row.key === altSelect.value);
    const fmt = n => {
      const v = Number(n.toFixed(2));
      return (v > 0 ? '+' : '') + v;
    };
    const delta = row => fmt(((cross && row === alt ? base.ratio : row.factor / base.factor) - 1) * 100) + '%';
    const baseName = cross ? acInput('old').selectedOptions[0].text : runeInfo[base.key].zh;
    status.append(el('strong', '', baseName + ' → ' + runeInfo[alt.key].zh + '　估計 ' + delta(alt)),
      el('span', '', '平均攻擊差 ' + fmt(alt.average-base.average) + '、增傷差 ' + fmt(alt.dmg-base.dmg) + '（百分點）'));
    if (cross) {
      acInput('points').textContent = pointSummary(fmt);
      const gap = base.threshold > 0.000001
        ? '八星另需 ' + Number(base.threshold.toFixed(3)) + '% 輸出才打平'
        : '光看符文效果已打平或超過六星';
      status.append(el('span','','單看符文 ' + fmt((1/(1+base.threshold/100)-1)*100) + '% · ' + gap),
        el('span','', auto ? '第二條估計 ' + fmt(base.autoGain) + '% · 依韓服社群公式，未計防禦收益。' : '八星額外輸出假設 ' + fmt(Number(acInput('gain').value)) + '%，套用至所有八星候選。'));
    }
    const endpoints = [];
    const visible = [base, alt];
    if (showAll.checked) visible.push(...rows.filter(row => row !== base && row !== alt));
    for (const row of visible) {
      const tr = body.insertRow();
      const th = el('th', '', row === base ? baseName : runeInfo[row.key].zh);
      th.scope = 'row';
      if (state.armors.includes(row.key)) th.append(el('small', '', '試配中'));
      if (row.coverage !== null) th.append(el('small', '', '有效 ' + Number((row.coverage*100).toFixed(1)) + '%'));
      if (row === base) tr.className = 'ac-reference';
      tr.append(th, el('td','',fmt(row.average)+'%'), el('td','',fmt(row.dmg)+'%'), el('td','',row === base ? '基準' : delta(row)));
      if (row.atEnd !== null && row.key !== '분쇄' && row.key !== '불안정한 힘') endpoints.push(runeInfo[row.key].zh + ' ' + fmt(row.atEnd) + '%');
    }
    acInput('endpoint').textContent = endpoints.length ? '第 ' + toSec.value + ' 秒瞬間攻擊　' + endpoints.join('、') : '';
    acInput('endpoint').hidden = !endpoints.length;
  }

  function initComparison() {
    const { el } = app;
    comparison = document.querySelector('#armor-compare');
    fromSec = acInput('start');
    toSec = acInput('end');
    refSelect = acInput('ref');
    altSelect = acInput('alt');
    showAll = acInput('all');
    setupLines();
    for (const [key,name,max] of ArmorStats.fields) {
      const label=app.el('label','',name);
      const input=app.el('input','num-input');
      Object.assign(input,{id:'ac-'+key,type:'number',min:0,max,step:max===99999?1:'any',inputMode:'decimal'});
      label.append(input);
      acInput('stats').append(label);
      starDefaults[key]='';
    }
    fromSec.required = toSec.required = true;
    const update = () => { renderComparison(); app.syncHash(); };
    for (const {key, field, rate} of armorCurves) {
      for (const sel of [refSelect, altSelect]) sel.add(new Option(runeInfo[key].zh, key));
      if (!field) continue;
      const [title, value, help] = conditions[field];
      const label = el('label', 'ac-field', title);
      const input = el('input', 'num-input');
      input.id = 'ac-' + field;
      input.value = value;
      if (rate) {
        Object.assign(input, {type:'number', min:0, max:{dawn:6,rock:100,cmd:5}[field], required:true, step:'any', inputMode:'decimal'});
      } else {
        input.placeholder = '秒數或比例';
        input.maxLength = 160;
      }
      label.append(input, el('span', '', help));
      acInput('fields').append(label);
    }
    altSelect.selectedIndex = 1;
    for (const seconds of [30, 60, 180, 300]) {
      const btn = el('button', 'tool-btn', seconds + ' 秒');
      btn.type = 'button';
      btn.onclick = () => { fromSec.value = 0; toSec.value = seconds; update(); };
      comparison.querySelector('.ac-presets').append(btn);
    }
    acInput('swap').onclick = () => {
      [refSelect.value, altSelect.value] = [altSelect.value, refSelect.value];
      update();
    };
    acInput('reset').onclick = () => { restoreComparison(new URLSearchParams('time=0-60&alt=주문매듭')); update(); };
    comparison.oninput = e => {
      if (e.target === acInput('old')) {
        const [atk,dmg] = oldProfiles[e.target.value];
        acInput('oldAtk').value = atk;
        acInput('oldDmg').value = dmg;
      }
      if (refSelect.value === altSelect.value) {
        const other = e.target === refSelect ? altSelect : refSelect;
        other.selectedIndex = other.selectedIndex === 0 ? 1 : 0;
      }
      update();
    };
    comparison.ontoggle = () => app.syncHash();
    renderComparison();
  }

  function restoreComparison(params) {
    const span = /^(\d{1,4})-(\d{1,4})$/.exec(params.get('time') || '');
    comparison.open = Boolean(span && compareArmor(+span[1], +span[2]));
    fromSec.value = comparison.open ? +span[1] : 0;
    toSec.value = comparison.open ? +span[2] : 60;
    refSelect.value = params.get('ref');
    if (!refSelect.value) refSelect.selectedIndex = 0;
    altSelect.value = params.get('alt');
    if (params.get('cross') === '1' && altSelect.value === refSelect.value) refSelect.selectedIndex = altSelect.selectedIndex === 0 ? 1 : 0;
    if (!altSelect.value || altSelect.value === refSelect.value) altSelect.selectedIndex = refSelect.selectedIndex === 0 ? 1 : 0;
    acInput('cross').checked = params.get('cross') === '1';
    for (const [key,fallback] of Object.entries(starDefaults)) {
      const field = acInput(key);
      field.disabled = false;
      const value = params.get(key) ?? fallback;
      field.value = value;
      if (!field.validity.valid || (!field.value && value)) field.value = fallback;
    }
    acInput('auto').checked = params.get('autoLine') === '1';
    acInput('preview').open = acInput('auto').checked;
    showAll.checked = params.get('all8') === '1' || (comparison.open && !params.has('alt'));
    for (const field of ['atk','dmg',...Object.keys(conditions)]) {
      const input = acInput(field);
      const fallback = conditions[field]?.[1] || '';
      const raw = params.get(field) ?? fallback;
      input.value = raw.length <= 160 ? raw : fallback;
      if (!input.validity.valid || (input.type === 'text' && effectShare(input.value, 10, 0, 60) === null)) input.value = fallback;
    }
    comparison.querySelector('.ac-base').open = Boolean(acInput('atk').value || acInput('dmg').value);
  }

  let previews=new Map(), fileToken=0;
  function loadPreview(doc) {
    if(doc?.schemaVersion!==2 || !doc.characters || Array.isArray(doc.characters)) throw Error();
    const chars=new Map(), clean=s=>s.trim().replaceAll('＋','+').replace(/^兇星\+$/,'凶星+');
    const entries=Object.entries(runeInfo);
    const slots=['101','111','108','109','110','102','104','103','106','107'];
    for (const [id,c] of Object.entries(doc.characters)) {
      if(!/^C0[1-6]$/.test(id) || c?.charId!==id || !allJobs.includes(c.currentJob)) continue;
      const eq=c.sections?.equipment, mem=c.sections?.runeMemory;
      if(!['OK','PARTIAL'].includes(eq?.status) || eq.fallbackUsed!==false || !eq.data?.slots || !Number.isFinite(Date.parse(eq.observedAt))) continue;
      const resolve=(r,slot,worn=true)=>{
        if(r?.stars!==8 || typeof r.name!=='string' || r.name.length>80) return '';
        const hits=entries.filter(([,v])=>v.slot===slot && (!worn || !v.job || v.job===c.currentJob) &&
          v.status==='台服正式名' && clean(v.zh)===clean(r.name));
        return hits.length===1 ? hits[0][0] : '';
      };
      const keys=slots.map((s,i)=>resolve(eq.data.slots[s]?.appliedRune,i===0?'武器':i===1?'徽章':i<5?'飾品':'防具'));
      if(!keys.some(Boolean)) continue;
      const collected=mem?.status==='OK' && mem.fallbackUsed===false && Number.isFinite(Date.parse(mem.observedAt)) ? mem.data?.collectedByCategory : null;
      // The memory library spans jobs. Only equipped gear is scoped to currentJob.
      const rows=[];
      for(const [group,list] of Object.entries(collected||{})){
        if(!Array.isArray(list) || rows.length+list.length>600) throw Error();
        const slot=group.replace(/符文$/,'');
        for(const r of list) rows.push(resolve(r,slot,false));
      }
      const items=rows.filter(Boolean).map(key=>({key,kind:'memory'}));
      const date=s=>new Date(s).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'});
      chars.set(id,{job:c.currentJob,weapon:keys[0],emblem:keys[1],accessories:keys.slice(2,5),armors:keys.slice(5),items,
        note:id+' · '+c.currentJob+' ｜ 裝備 '+date(eq.observedAt)+'（辨識 '+keys.filter(Boolean).length+'/10）　'+
          (collected?'記憶 '+date(mem.observedAt)+'（跨職辨識 '+items.length+'/'+rows.length+'）':'記憶未完整同步，略過')+'。僅比較效果，基底與備用實體裝未知。'});
    }
    if(!chars.size) throw Error();
    return chars;
  }
  function initPreview() {
    const file=document.querySelector('#goal-file'), from=document.querySelector('#goal-from'), status=document.querySelector('#goal-status');
    const clear=()=>{
      ++fileToken;
      previews.clear();
      file.value='';
      status.textContent='';
      from.replaceChildren(new Option('目前試配',''));
      renderGoal();
    };
    document.querySelector('#goal-clear').onclick=clear;
    const goalJob=document.querySelector('#goal-job');
    for(const job of allJobs) goalJob.add(new Option(job==='騎士'?'騎士（韓服前瞻）':job,job));
    goalJob.onchange=renderGoal;
    from.onchange=renderGoal;
    file.onchange=async()=>{
      const f=file.files[0];
      if(!f) return;
      clear();
      const token=fileToken;
      try {
        if(f.size>4*1024*1024) throw Error();
        const text=await f.text();
        if(token!==fileToken) return;
        previews=loadPreview(JSON.parse(text));
        for(const [id,c] of previews) from.add(new Option(id+' · '+c.job,id));
        from.selectedIndex=1;
        status.textContent='可預覽 '+previews.size+' 位角色。僅此頁暫存，沒有更新試配、網址或存檔。';
        renderGoal();
      } catch {
        if(token===fileToken) status.textContent='未載入。請確認為 4 MB 內的第 2 版事實 JSON，且有可辨識的八星裝備。';
      }
    };
  }

  function renderGoal() {
    const panel=document.querySelector('#goal-panel');
    if (!panel?.open) return;
    const {el}=app, select=document.querySelector('#goal-route'), result=document.querySelector('#goal-result');
    const source=previews.get(document.querySelector('#goal-from').value)||state, job=document.querySelector('#goal-job').value||source.job;
    const choices=ClassBuilds.list(job,getS1Stage());
    const prior=select.dataset.job===job ? select.value : ClassBuilds.matching(job,getS1Stage(),source.accessories)?.id;
    select.dataset.job=job;
    select.replaceChildren(...choices.map(b=>new Option(b.label,b.id,false,b.id===prior)));
    const build=ClassBuilds.get(job,getS1Stage(),select.value);
    const keys=o=>[o.weapon,o.emblem,...o.accessories,...o.armors];
    const transfer=source.job!==job;
    const active=new Set((transfer?source.armors:keys(source)).filter(Boolean));
    const items=source.items||reserve.save().items;
    const list=el('div','goal-list');
    const counts=[0,0,0,0], candidates=[], missingAcc=[];
    const names=[source===state?'試配已有':'快照已套用','庫存候選','未登記','待核對'];
    for(const [i,k] of keys(targetGear(job,build)).entries()) {
      const info=runeInfo[k], row=el('div','goal-row');
      const slotType=info?.slot;
      const held=items.filter(x=>x.key===k && (!transfer || x.kind==='memory' || slotType==='防具'));
      const status=!info?3:active.has(k)?0:held.length?1:2;
      counts[status]++;
      if(status===1) candidates.push({k,slotType});
      if(i>=2 && i<5 && status===2 && info.status==='台服正式名') missingAcc.push(info.zh);
      const slot=i===0?'武器':i===1?'徽章':i<5?'飾品':'防具';
      const hint=held.some(x=>x.kind==='physical')?'實體':'記憶';
      row.append(el('span','',slot),el('strong','',(info?.zh||'尚無預設')+(info && info.status!=='台服正式名'?' · 前瞻':'')),
        el('span','',status===1?hint+'候選':names[status]));
      list.append(row);
    }
    const next=el('div','goal-next');
    if(candidates.length){
      const locked=({k})=>(AWAKEN_ARMORS.has(k) || k==='눈 먼 예언자') &&
        (transfer || !AWAKEN_EMBLEMS.has(source.emblem));
      const ready=candidates.filter(x=>!locked(x));
      const first=ready.find(x=>x.slotType==='飾品')||ready[0];
      if(first) next.append(el('p','', '先核對「'+runeInfo[first.k].zh+'」'+
        (first.slotType==='飾品'?'，確認流派改招與特化後再換。':'，先確認可用基底與觸發條件。')));
      if(ready.length!==candidates.length) next.append(el('p','','覺醒聯動待確認。先核對目標職業的徽章，再評估盲眼縮時或防具翻倍。'));
    }
    if(missingAcc.length) next.append(el('p','','流派飾品待查　'+missingAcc.join('、')+'。先查背包和記憶庫，再決定是否兌換。'));
    if(build.preview) next.append(el('p','','前瞻配裝僅供規劃，先保留未開放部位的兌換資源。'));
    if(counts[0]===10) next.append(el('p','','十槽符合這套參考配置，接著核對特化與實戰觸發條件。'));
    const summary=el('div','gt-output goal-summary');
    summary.append(el('strong','',job+' · '+build.label));
    counts.forEach((v,i)=>summary.append(el('span','',names[i]+' '+v)));
    result.replaceChildren(...(transfer?[el('p','note-text',source.job+' → '+job+'　僅防具按原裝沿用。其他部位請另備目標職裝備，記憶候選須確認可刻印。')]:[]),...(source.note?[el('p','note-text',source.note)]:[]),summary,next,list,
      el('p','note-text','特化參考　'+build.combos.join(' ／ ')+'。未登記不代表未持有，換裝前請在試配檢查聯動與衝突。'));
  }

  function collectReportData() {
    const chosenAcc = state.accessories.filter(Boolean);
    const chosenArm = state.armors.filter(Boolean);
    const allChosen = [state.weapon, state.emblem, ...chosenAcc, ...chosenArm].filter(Boolean);
    const alerts = []; // { level: 'warn' | 'ok' | 'info', title, desc }

    if (!allChosen.length) {
      return { chosenAcc, chosenArm, allChosen, alerts, hitT0: 0, hitT12: 0, rwMatches: [] };
    }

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
        title: `含 ${unreleasedChosen.length} 顆台服 12/16 圖鑑未收錄之未來視符文`,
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
    let rwMatches = [];
    if (chosenAcc.length) {
      const chosenAccNames = chosenAcc.map(k => runeInfo[k].zh);
      rwMatches = safeRunewords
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

    return { chosenAcc, chosenArm, allChosen, alerts, hitT0, hitT12, rwMatches };
  }

  function renderReport() {
    renderGoal();
    renderComparison();
    reserve?.refresh();
    const { el } = app;
    reportBox.replaceChildren();

    const data = collectReportData();
    if (!data.allChosen.length) {
      reportBox.append(el('p', 'note-text', '填入符文或點「套用該職 T0 預設」，即可查看聯動與衝突提示。'));
      return;
    }

    const list = el('div', 'check-list');
    for (const a of data.alerts) {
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

  // R22：嚴格公開白名單，絕不讀取個人名稱、戰力面板、備註、備用庫或 MMH 預覽資料
  function buildCardPayload() {
    const build = matchedBuild();
    const report = collectReportData();
    const slotDefs = [
      ['武器', state.weapon],
      ['徽章', state.emblem],
      ['飾品 1', state.accessories[0]],
      ['飾品 2', state.accessories[1]],
      ['飾品 3', state.accessories[2]],
      ['頭盔', state.armors[0]],
      ['上衣', state.armors[1]],
      ['下著', state.armors[2]],
      ['手套', state.armors[3]],
      ['鞋子', state.armors[4]],
    ];
    const slots = slotDefs.map(([slotLabel, key]) => {
      const info = key && runeInfo[key] ? runeInfo[key] : null;
      return {
        slotLabel,
        key: info ? key : '',
        zh: info ? info.zh : '未選擇',
        tierTag: info ? (info.tierTag || info.slot || '') : '',
        defect: Boolean(info && isDefectRune(info)),
      };
    });
    const highlights = report.alerts
      .filter(a => !a.title.startsWith('已填入 ') && a.title !== '8★ 飾品符文之語收藏對照')
      .slice(0, 4)
      .map(a => ({ level: a.level, title: a.title, desc: a.desc }));
    const runewords = report.rwMatches
      .slice(0, 2)
      .map(x => `「${x.rw.name}」${x.hits.length}/5 顆（${x.hits.join('、')}）`);
    return {
      job: state.job,
      stageLabel: getStageLabel(),
      filledCount: report.allChosen.length,
      hitT0: report.hitT0,
      hitT12: report.hitT12,
      build: build ? { label: build.label, preview: Boolean(build.preview), combos: [...build.combos] } : null,
      slots,
      runewords,
      highlights,
      dateStr: new Date().toISOString().slice(0, 10),
    };
  }

  function formatMarkdownSummary() {
    const p = buildCardPayload();
    const lines = [
      `### ${p.job}｜${p.stageLabel} 10 格純配裝健檢`,
      ...(p.build ? [`- **流派**：${p.build.preview ? '（韓服前瞻）' : ''}${p.build.label}｜**特化**：${p.build.combos.join(' ／ ')}`] : []),
      `- **對照進度**：已填 ${p.filledCount}/10 格（T0：${p.hitT0}、T1/T2：${p.hitT12}）`,
      '',
      '| 部位 | 符文 | 品階／狀態 |',
      '| :--- | :--- | :--- |',
      ...p.slots.map(s => `| ${s.slotLabel} | ${s.zh} | ${s.key ? (s.defect ? `${s.tierTag || '缺陷'}（缺陷）` : (s.tierTag || '—')) : '空槽'} |`),
    ];
    if (p.runewords.length) lines.push('', `- **符文之語**：${p.runewords.join('；')}`);
    if (p.highlights.length) lines.push(`- **關鍵提醒**：${p.highlights.map(h => h.title).join('；')}`);
    lines.push('', `> 來源：瑪奇 Mobile 多功能工具站（${p.dateStr}）`);
    return lines.join('\n');
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const src = String(text || '');
    if (!src) return [];
    const lines = [];
    let cur = '';
    for (const ch of src) {
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (lines.length === maxLines) break;
        continue;
      }
      const next = cur + ch;
      if (ctx.measureText(next).width > maxWidth && cur) {
        lines.push(cur);
        if (lines.length === maxLines) {
          let last = lines[lines.length - 1];
          while (last.length > 0 && ctx.measureText(last + '…').width > maxWidth) {
            last = last.slice(0, -1);
          }
          lines[lines.length - 1] = last + '…';
          return lines;
        }
        cur = ch;
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  async function renderBuildCardCanvas(canvas, payload, darkCard) {
    if (!canvas) return;
    const ready = (typeof document !== 'undefined' && document.fonts && document.fonts.ready)
      ? document.fonts.ready
      : Promise.resolve();
    await Promise.race([ready, new Promise(r => setTimeout(r, 1200))]);

    const W = 1080, H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';
    const pal = darkCard
      ? {
          bg: '#141920', card: '#1d242e', cardEmpty: '#181e26',
          border: '#323d4c', text: '#eef2f6', muted: '#9aa6b5',
          accent: '#6fa8ff', warn: '#f08b8b', ok: '#7ad39c',
          chipBg: '#273242', headerBg: '#19202a', warnBg: '#2d1e22', okBg: '#192b24', infoBg: '#1c2633',
        }
      : {
          bg: '#f6f3ec', card: '#ffffff', cardEmpty: '#efebe2',
          border: '#d6cfc2', text: '#1d2228', muted: '#5d656f',
          accent: '#2359a8', warn: '#b23636', ok: '#226f48',
          chipBg: '#e7e2d7', headerBg: '#ece7dc', warnBg: '#faebeb', okBg: '#eaf5ee', infoBg: '#ebf1fa',
        };

    // 背景
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, 0, W, 10);

    // 頂部標題區
    roundRect(ctx, 52, 44, W - 104, 178, 22);
    ctx.fillStyle = pal.headerBg;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = `500 22px ${font}`;
    ctx.fillText('瑪奇 MOBILE · 10 格純配裝健檢圖卡', 84, 92);

    ctx.fillStyle = pal.text;
    ctx.font = `700 54px ${font}`;
    ctx.fillText(payload.job, 84, 158);

    // 階段膠囊
    const stageText = payload.stageLabel;
    ctx.font = `700 24px ${font}`;
    const stW = Math.ceil(ctx.measureText(stageText).width) + 42;
    roundRect(ctx, W - 84 - stW, 68, stW, 46, 23);
    ctx.fillStyle = pal.chipBg;
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.fillText(stageText, W - 84 - stW + 21, 99);

    ctx.fillStyle = pal.muted;
    ctx.font = `500 23px ${font}`;
    const statText = `已填 ${payload.filledCount}/10 格  ·  T0 ${payload.hitT0}  ·  T1/T2 ${payload.hitT12}`;
    const statW = ctx.measureText(statText).width;
    ctx.fillText(statText, W - 84 - statW, 160);

    ctx.fillStyle = pal.muted;
    ctx.font = `400 20px ${font}`;
    const bText = payload.build
      ? `${payload.build.preview ? '[韓服前瞻] ' : ''}${payload.build.label}｜特化：${payload.build.combos.join(' ／ ')}`
      : '自由配裝（未套用固定流派）｜僅含公開符文，不含個人面板與備註';
    const bLines = wrapLines(ctx, bText, W - 168, 1);
    ctx.fillText(bLines[0] || '', 84, 198);

    // 10 格符文卡（2 欄 × 5 列）
    const startY = 250;
    const colGap = 24, rowGap = 18;
    const cardW = (W - 104 - colGap) / 2;
    const cardH = 114;
    payload.slots.forEach((s, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 52 + col * (cardW + colGap);
      const y = startY + row * (cardH + rowGap);

      roundRect(ctx, x, y, cardW, cardH, 16);
      ctx.fillStyle = s.key ? pal.card : pal.cardEmpty;
      ctx.fill();
      ctx.strokeStyle = s.defect ? pal.warn : pal.border;
      ctx.lineWidth = s.defect ? 2.5 : 1.5;
      ctx.stroke();

      // 部位小標
      ctx.fillStyle = pal.muted;
      ctx.font = `600 20px ${font}`;
      ctx.fillText(s.slotLabel, x + 22, y + 36);

      // 品階或缺陷標籤
      const badge = s.key ? (s.defect ? '缺陷' : s.tierTag.replace(/・.*/, '')) : '';
      if (badge) {
        ctx.font = `600 18px ${font}`;
        const bw = Math.min(200, Math.ceil(ctx.measureText(badge).width) + 22);
        roundRect(ctx, x + cardW - 20 - bw, y + 14, bw, 30, 15);
        ctx.fillStyle = s.defect ? pal.warnBg : pal.chipBg;
        ctx.fill();
        ctx.fillStyle = s.defect ? pal.warn : pal.muted;
        const bClip = wrapLines(ctx, badge, bw - 14, 1)[0] || '';
        ctx.fillText(bClip, x + cardW - 20 - bw + 11, y + 35);
      }

      // 符文中文名（安全換行防長名稱裁切）
      ctx.fillStyle = s.key ? pal.text : pal.muted;
      ctx.font = `700 30px ${font}`;
      const nameLines = wrapLines(ctx, s.zh, cardW - 44, 1);
      ctx.fillText(nameLines[0] || '', x + 22, y + 84);
    });

    // 下方：符文之語與關鍵聯動摘要
    let curY = startY + 5 * (cardH + rowGap) + 18;
    const footerY = H - 72;

    if (payload.runewords.length) {
      const rwText = '符文之語：' + payload.runewords.join('；');
      ctx.font = `600 21px ${font}`;
      const rwLines = wrapLines(ctx, rwText, W - 152, 2);
      const boxH = 30 + rwLines.length * 30;
      roundRect(ctx, 52, curY, W - 104, boxH, 14);
      ctx.fillStyle = pal.okBg;
      ctx.fill();
      ctx.strokeStyle = pal.ok;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pal.ok;
      rwLines.forEach((ln, i) => ctx.fillText(ln, 76, curY + 34 + i * 30));
      curY += boxH + 14;
    }

    ctx.fillStyle = pal.text;
    ctx.font = `700 24px ${font}`;
    ctx.fillText('關鍵檢核與聯動提醒', 54, curY + 26);
    curY += 42;

    if (!payload.highlights.length) {
      roundRect(ctx, 52, curY, W - 104, 68, 14);
      ctx.fillStyle = pal.infoBg;
      ctx.fill();
      ctx.fillStyle = pal.muted;
      ctx.font = `500 22px ${font}`;
      ctx.fillText(payload.filledCount ? '目前組合無偵測到重複、唯一衝突或缺陷提醒。' : '尚未填入符文，可於工具站套用預設後再產圖。', 76, curY + 42);
    } else {
      for (const h of payload.highlights) {
        if (curY + 66 > footerY - 12) break;
        const bg = h.level === 'warn' ? pal.warnBg : h.level === 'ok' ? pal.okBg : pal.infoBg;
        const fg = h.level === 'warn' ? pal.warn : h.level === 'ok' ? pal.ok : pal.accent;
        ctx.font = `700 21px ${font}`;
        const tLines = wrapLines(ctx, h.title, W - 156, 1);
        ctx.font = `400 18px ${font}`;
        const dLines = wrapLines(ctx, h.desc, W - 156, 1);
        const hBox = 72;
        if (curY + hBox > footerY - 12) break;
        roundRect(ctx, 52, curY, W - 104, hBox, 12);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.font = `700 21px ${font}`;
        ctx.fillText(tLines[0] || '', 76, curY + 30);
        ctx.fillStyle = pal.muted;
        ctx.font = `400 18px ${font}`;
        ctx.fillText(dLines[0] || '', 76, curY + 56);
        curY += hBox + 10;
      }
    }

    // 頁尾浮水印
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(52, footerY);
    ctx.lineTo(W - 52, footerY);
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = `500 20px ${font}`;
    ctx.fillText('瑪奇 Mobile 多功能工具站  ·  nekomata864.github.io/mabinogi-mobile-rune-guide', 52, footerY + 38);
    const dtW = ctx.measureText(payload.dateStr).width;
    ctx.fillText(payload.dateStr, W - 52 - dtW, footerY + 38);
  }

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('無法產生 PNG'));
      }, 'image/png');
    });
  }

  async function openCardDialog() {
    if (!cardDialog || !cardCanvas) return;
    cardOpener = document.activeElement;
    cardDark = document.documentElement.dataset.theme === 'dark';
    const payload = buildCardPayload();
    cardStatus.textContent = '繪製預覽中…';
    if (cardDialog.showModal) cardDialog.showModal();
    else cardDialog.open = true;
    await renderBuildCardCanvas(cardCanvas, payload, cardDark);
    cardStatus.textContent = '已產生 1080×1350 純配裝圖卡（不含個人名稱、面板與備註）。';
    if (cardShareBtn) {
      let canShareFile = false;
      try {
        if (navigator.canShare && typeof File === 'function') {
          const probe = new File([new Uint8Array([137,80,78,71])], 'probe.png', { type: 'image/png' });
          canShareFile = navigator.canShare({ files: [probe] });
        }
      } catch { canShareFile = false; }
      cardShareBtn.hidden = !canShareFile;
    }
  }

  function closeCardDialog() {
    if (!cardDialog) return;
    if (cardDialog.open && cardDialog.close) cardDialog.close();
    else cardDialog.open = false;
    if (cardOpener && cardOpener.isConnected && cardOpener.focus) {
      cardOpener.focus({ preventScroll: true });
    }
    cardOpener = null;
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
    reserve=RuneReserve.init(app,{state,slots:()=>{renderSlots();renderGoal();},compareArmor,
      compare(row,v,def) {
        const params=new URLSearchParams({
          time:'0-'+v.seconds,alt:row.key,atk:String(Math.max(0,row.baseAtk)),dmg:String(Math.max(0,row.baseDmg)),
          rock:v.rock,dawn:v.dawn,cmd:v.cmd,down:v.down+'%',hit:v.hit+'%'
        });
        if(row.six) {
          params.set('cross','1');
          params.set('old',row.old);
          params.set('oldAtk',['giant','mana'].includes(row.old)?v[row.old]:'0');
          params.set('oldDmg',['plain','crystal'].includes(row.old)?v[row.old]:'0');
          params.set('def6',def[row.i]);
          params.set('def8',def[row.i+5]);
        } else params.set('ref',row.old);
        restoreComparison(params);
        renderComparison();
        app.syncHash();
        comparison.scrollIntoView({block:'start'});
      },
      change:()=>{render();app.syncHash();}});
    initPreview();
    document.querySelector('#goal-panel').ontoggle=renderGoal;
    document.querySelector('#goal-route').onchange=renderGoal;
    LocalBuilds.init(app,allJobs,
      ()=>comparison.open && !rangeRows() ? null : window.BuildChecker.getHashParams(),
      stats=>{
        comparison.open = acInput('preview').open = true;
        acInput('auto').checked = acInput('cross').checked = true;
        for(const [key,input] of stats) acInput(key).value=input.value;
        renderComparison();
        app.syncHash();
        comparison.scrollIntoView({block:'start'});
      },reserve);
    builderStageBar = document.querySelector('#builder-stage-bar');
    jobSelect = document.querySelector('#builder-job');
    fillT0Btn = document.querySelector('#builder-fill-t0');
    hideDefectBtn = document.querySelector('#builder-hide-defect');
    clearBtn = document.querySelector('#builder-clear');
    copyBtn = document.querySelector('#builder-copy');
    copyMdBtn = document.querySelector('#builder-copy-md');
    cardBtn = document.querySelector('#builder-card');
    shareBtn = document.querySelector('#builder-share');
    cardDialog = document.querySelector('#builder-card-dialog');
    cardCanvas = document.querySelector('#bc-card-canvas');
    cardStatus = document.querySelector('#bc-card-status');
    cardThemeBtn = document.querySelector('#bc-card-theme');
    cardCopyBtn = document.querySelector('#bc-card-copy');
    cardDownloadBtn = document.querySelector('#bc-card-download');
    cardShareBtn = document.querySelector('#bc-card-share');
    cardCloseBtn = document.querySelector('#bc-card-close');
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
    if (copyMdBtn) {
      copyMdBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(formatMarkdownSummary());
          app.showToast(`已複製「${state.job}」論壇 Markdown 表格`);
        } catch (_) {
          app.showToast('瀏覽器未允許自動複製，請手動複製摘要');
        }
      };
    }
    if (cardBtn && cardDialog) {
      cardBtn.onclick = () => { openCardDialog(); };
      cardCloseBtn.onclick = closeCardDialog;
      cardDialog.addEventListener('cancel', e => {
        e.preventDefault();
        closeCardDialog();
      });
      cardThemeBtn.onclick = async () => {
        cardDark = !cardDark;
        await renderBuildCardCanvas(cardCanvas, buildCardPayload(), cardDark);
        cardStatus.textContent = `已切換為${cardDark ? '深色' : '淺色'}圖卡底色。`;
      };
      cardCopyBtn.onclick = async () => {
        try {
          if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
            throw new Error('ClipboardItem unsupported');
          }
          const blob = await canvasToPngBlob(cardCanvas);
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          cardStatus.textContent = '已複製 PNG 圖卡，可直接貼到 Discord 或巴哈。';
          app.showToast('已複製配裝健檢圖卡');
        } catch (_) {
          cardStatus.textContent = '此瀏覽器未允許複製圖片，請改點「下載 PNG」儲存後貼上。';
        }
      };
      cardDownloadBtn.onclick = async () => {
        try {
          const payload = buildCardPayload();
          const blob = await canvasToPngBlob(cardCanvas);
          const url = URL.createObjectURL(blob);
          const a = app.el('a', '');
          a.href = url;
          a.download = `mabi-build-${payload.job}-${payload.dateStr}.png`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          cardStatus.textContent = `已下載 ${a.download}`;
        } catch (_) {
          cardStatus.textContent = '無法產生下載檔，請長按預覽圖儲存或截圖。';
        }
      };
      cardShareBtn.onclick = async () => {
        try {
          const payload = buildCardPayload();
          const blob = await canvasToPngBlob(cardCanvas);
          const file = new File([blob], `mabi-build-${payload.job}-${payload.dateStr}.png`, { type: 'image/png' });
          await navigator.share({ files: [file], title: `${payload.job} 配裝健檢圖卡` });
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          cardStatus.textContent = '無法開啟系統分享，請改用「下載 PNG」。';
        }
      };
    }
    shareBtn.onclick = async () => {
      if (comparison.open && !rangeRows()) {
        app.showToast('請先修正比較區間，或收合比較再分享');
        return;
      }
      const code = encodeShortCode(window.BuildChecker.getHashParams());
      const nextHash = '#b=' + code;
      if (location.hash !== nextHash) {
        history.replaceState(null, '', nextHash);
      }
      try {
        await navigator.clipboard.writeText(location.href);
        app.showToast('已複製精簡分享連結（相容舊網址與 10 格試配）');
      } catch (_) {
        app.showToast('已更新網址列為精簡分享連結，可直接複製分享');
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

  // R25：精簡公開試配短碼（#b=1.<base64url>，僅收錄公開白名單欄位，零外部依賴）
  function getPublicParamWhitelist() {
    return new Set([
      'stage', 'job', 'build', 'w', 'e', 'acc', 'arm',
      'time', 'ref', 'alt', 'cross', 'autoLine', 'all8', 'atk', 'dmg',
      ...Object.keys(conditions),
      ...Object.keys(starDefaults)
    ]);
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function encodeShortCode(params) {
    const src = params || window.BuildChecker.getHashParams();
    const allow = getPublicParamWhitelist();
    const esc = s => String(s).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
    const parts = [];
    for (const [k, v] of src.entries()) {
      if (!allow.has(k)) continue;
      parts.push(`${esc(k)}=${esc(v)}`);
    }
    const bytes = new TextEncoder().encode(parts.join('&'));
    return '1.' + bytesToBase64Url(bytes);
  }

  function decodeShortCode(token) {
    if (typeof token !== 'string' || token.length < 4 || token.length > 2048) {
      return { ok: false, reason: '分享短碼長度無效' };
    }
    if (!token.startsWith('1.')) {
      return { ok: false, reason: '不支援的分享短碼版本' };
    }
    const payload = token.slice(2);
    if (!/^[A-Za-z0-9_-]+$/.test(payload)) {
      return { ok: false, reason: '分享短碼格式錯誤' };
    }
    let bytes;
    try {
      bytes = base64UrlToBytes(payload);
    } catch (_) {
      return { ok: false, reason: '分享短碼解碼失敗' };
    }
    if (!bytes.length || bytes.length > 2048) {
      return { ok: false, reason: '分享短碼內容長度無效' };
    }
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (_) {
      return { ok: false, reason: '分享短碼編碼錯誤' };
    }
    if (!text) return { ok: false, reason: '分享短碼內容為空' };

    const allow = getPublicParamWhitelist();
    const out = new URLSearchParams();
    let kept = 0;
    for (const pair of text.split('&')) {
      const eq = pair.indexOf('=');
      if (eq <= 0) return { ok: false, reason: '分享短碼欄位格式錯誤' };
      let k, v;
      try {
        k = decodeURIComponent(pair.slice(0, eq));
        v = decodeURIComponent(pair.slice(eq + 1));
      } catch (_) {
        return { ok: false, reason: '分享短碼字元解碼失敗' };
      }
      if (!allow.has(k)) continue;
      if (k === 'job') {
        const norm = (typeof window !== 'undefined' && window.RuneCenter?.normalizeJobNames)
          ? window.RuneCenter.normalizeJobNames(v)
          : v;
        if (allJobs.length && !allJobs.includes(norm)) {
          return { ok: false, reason: '分享短碼包含無效職業' };
        }
        v = norm;
      }
      out.set(k, v);
      kept++;
    }
    if (!kept) return { ok: false, reason: '分享短碼無有效公開欄位' };
    const finalParams = new URLSearchParams();
    finalParams.set('tab', 'runes');
    finalParams.set('mode', 'builder');
    for (const [k, v] of out.entries()) finalParams.set(k, v);
    return { ok: true, params: finalParams };
  }

  return {
    init,
    hasRune,
    equipRune,
    applyBuild,
    buildCardPayload,
    formatMarkdownSummary,
    encodeShortCode,
    decodeShortCode,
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
        p.set('ref', refSelect.value);
        p.set('alt', altSelect.value);
        if (crossStar()) {
          p.set('cross','1');
          if (acInput('auto').checked) p.set('autoLine','1');
          for (const [key,fallback] of Object.entries(starDefaults)) {
            if (!acInput(key).disabled && acInput(key).value !== fallback) p.set(key,acInput(key).value);
          }
        }
        if (showAll.checked) p.set('all8', '1');
        for (const field of ['atk','dmg',...Object.keys(conditions)]) {
          const input = acInput(field);
          if (!input.parentElement.hidden && input.value) p.set(field, input.value);
        }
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
      restoreComparison(params);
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
