// Index public reference data only. No profile fields, history or external requests.
// R23：支援 Ctrl+K / /、↑/↓/Enter/Esc 鍵盤導覽、中文組字保護、俗稱／異體字展開、多關鍵字 AND、收藏（上限 6）與最近查閱（上限 5，僅存公開 ID）。
const SiteSearch = (() => {
  const PINS_KEY = 'mabinogi-mobile-rune-guide:search-pins:v1';
  const RECENT_KEY = 'mabinogi-mobile-rune-guide:search-recent:v1';
  const MAX_PINS = 6;
  const MAX_RECENT = 5;

  const SYNONYMS = {
    '黑法': ['暗黑術士'],
    '暗法': ['暗黑術士'],
    '雷法': ['電擊術士'],
    '電法': ['電擊術士'],
    '火法': ['火焰術士'],
    '冰法': ['冰霜術士'],
    '冰結': ['冰霜術士'],
    '大劍': ['大劍戰士'],
    '雙刀': ['雙刀客'],
    '雙劍': ['雙刀客'],
    '格鬥': ['格鬥家'],
    '弓箭手': ['弓手'],
    '弩弓手': ['弩手'],
    '長弓': ['長弓兵'],
    '奶媽': ['治癒師'],
    '補師': ['治癒師'],
    '詩人': ['吟遊詩人'],
    '吟遊': ['吟遊詩人'],
    '和尚': ['修道士'],
    '武僧': ['修道士'],
    '紫洞': ['紫洞與週幾地下城'],
    '黑洞': ['紫洞與週幾地下城'],
    '許願壺': ['深淵魔石與許願壺'],
    '魔石': ['深淵魔石與許願壺'],
  };

  function normalize(s) {
    return String(s || '')
      .toLowerCase()
      .replaceAll('＋', '+')
      .replaceAll('拼', '拚')
      .replaceAll('凶', '兇')
      .replaceAll('台', '臺')
      .replaceAll('裏', '裡')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function compact(s) {
    return normalize(s).replace(/ /g, '');
  }

  function tokenVariants(tok) {
    const out = [tok];
    const mapped = SYNONYMS[tok];
    if (mapped) {
      for (const m of mapped) {
        const nm = compact(m);
        if (nm && !out.includes(nm)) out.push(nm);
      }
    }
    return out;
  }

  function matchRows(rows, rawQuery) {
    const qNorm = normalize(rawQuery);
    if (!qNorm) return [];
    const tokens = qNorm.split(' ').filter(Boolean);
    const fullCompact = qNorm.replace(/ /g, '');
    const results = [];
    for (const r of rows) {
      const labelC = r._labelC ?? compact(r.label);
      const allC = r._allC ?? compact(r.group + r.label + r.info);
      let ok = true;
      let score = 0;
      for (const tok of tokens) {
        const vars = tokenVariants(tok);
        let best = 0;
        for (const v of vars) {
          if (labelC === v) best = Math.max(best, 4);
          else if (labelC.includes(v)) best = Math.max(best, 2);
          else if (allC.includes(v)) best = Math.max(best, 1);
        }
        if (!best) {
          ok = false;
          break;
        }
        score += best;
      }
      if (!ok) continue;
      if (labelC === fullCompact) score += 5;
      else if (labelC.includes(fullCompact)) score += 2;
      results.push({ row: r, score });
    }
    results.sort((a, b) => b.score - a.score);
    return results.map(x => x.row);
  }

  function readIdList(key, maxLen, idMap) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      const seen = new Set();
      const out = [];
      for (const id of arr) {
        if (typeof id !== 'string' || seen.has(id) || (idMap && !idMap.has(id))) continue;
        seen.add(id);
        out.push(id);
        if (out.length >= maxLen) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  function writeIdList(key, list, maxLen) {
    try {
      localStorage.setItem(key, JSON.stringify(list.slice(0, maxLen)));
    } catch {}
  }

  function index(events = []) {
    const rows = [];
    const seenIds = new Set();
    function add(id, group, label, params, info = '') {
      let safeId = id;
      if (seenIds.has(safeId)) {
        let i = 2;
        while (seenIds.has(safeId + ':' + i)) i++;
        safeId = safeId + ':' + i;
      }
      seenIds.add(safeId);
      const href = '#' + new URLSearchParams(params);
      rows.push({
        id: safeId,
        group,
        label,
        href,
        info,
        _labelC: compact(label),
        _allC: compact(group + label + info),
      });
    }
    add('schedule:main', '排程', '紫洞與週幾地下城', { tab: 'schedule' }, '黑色坑洞 紫洞 黑洞 野外首領');
    for (const e of events) {
      add('event:' + e.start + ':' + e.name, '限時活動', e.name, {tab: 'schedule', event: e.name}, e.note);
    }
    for (const [id, label, sub, tool] of [
      ['econ:shop', '每週必買', 'shop', null],
      ['econ:barter', '以物易物', 'barter', null],
      ['econ:gems', '寶石合成', 'gems', null],
      ['econ:exchange', '交易所德卡', 'exchange', null],
      ['econ:planning:fusion', '7 合 8 與碎片', 'planning', 'fusion'],
      ['econ:planning:stones', '深淵魔石與許願壺', 'planning', 'stones'],
      ['econ:planning:work', '兼職打工材料', 'planning', 'work'],
    ]) {
      add(id, '物資', label, { tab: 'economy', sub, ...(tool ? { tool } : {}) });
    }
    add('builder:goal', '試配', '十格試配與畢業差距', { tab: 'runes', mode: 'builder', goal: '1' }, '轉職 MMH 備用庫 防具比較');
    for (const [topic, g] of Object.entries(S1_SYSTEM_GUIDES)) {
      add('sys:' + topic, '系統', g.title, { tab: 'growth', sub: 'systems', topic }, g.summary);
    }
    for (const job of RuneCenter.allJobs) {
      add('job:' + job, '職業', job, { tab: 'growth', job }, ClassBuilds.list(job, 'early').map(x => x.label).join(' '));
    }
    for (const d of DUNGEON_GUIDES) {
      add('dg:' + d.id, '副本', d.name, { tab: 'dungeons', id: d.id });
    }
    for (const m of ROADMAP_MILESTONES) {
      add('rm:' + m.id, '改版', m.menuLabel, { tab: 'roadmap', id: m.id, view: m.status === 'released' ? 'history' : m.status }, m.title);
    }
    for (const t of COMMUNITY_TOOLS) {
      add('tool:' + t.id, '工具', t.name, { tab: 'toolbox', category: t.category, entry: t.id }, t.category);
    }
    for (const b of BARTER_DATA) {
      add('barter:' + b.get + '|' + b.npc, '交換', b.get + ' · ' + b.npc, { tab: 'economy', sub: 'barter', item: b.get }, [b.give, b.town].join(' '));
    }
    for (const [season, data] of [['s1', runeInfo], ['s0', s0RuneInfo]]) {
      for (const [key, r] of Object.entries(data)) {
        if (!r.zh) continue;
        add(
          'rune:' + season + ':' + key,
          season.toUpperCase() + ' ' + r.slot,
          r.zh,
          { tab: 'runes', season, mode: 'reverse', q: r.zh },
          [r.job, r.effect, r.note, season === 's1' ? (runeAliases[key] || []).join(' ') : ''].join(' ')
        );
      }
    }
    return rows;
  }

  function init(openSharedView) {
    const $ = id => document.getElementById('site-' + id);
    const box = $('search'), input = $('query'), hits = $('hits');
    let rows = null;
    let idMap = null;
    let openerEl = null;
    let activeIdx = -1;
    let renderedRows = [];
    let navigated = false;
    let noticeMsg = '';

    let indexedEvents = '';
    function ensureIndex() {
      const events = window.TimerBoardHelpers.activeEvents(Date.now());
      const key = events.map(e => e.name).join('|');
      if (!rows || indexedEvents !== key) {
        rows = index(events);
        indexedEvents = key;
        idMap = new Map(rows.map(r => [r.id, r]));
      }
    }

    function togglePin(id) {
      ensureIndex();
      const pins = readIdList(PINS_KEY, MAX_PINS, idMap);
      const pos = pins.indexOf(id);
      if (pos >= 0) {
        pins.splice(pos, 1);
        writeIdList(PINS_KEY, pins, MAX_PINS);
        noticeMsg = '已移除收藏。';
      } else if (pins.length >= MAX_PINS) {
        noticeMsg = `收藏已滿（最多 ${MAX_PINS} 筆），請先取消一筆再加入。`;
      } else {
        pins.push(id);
        writeIdList(PINS_KEY, pins, MAX_PINS);
        noticeMsg = `已加入收藏（${pins.length}/${MAX_PINS}）。`;
      }
      show();
    }

    function pushRecent(id) {
      ensureIndex();
      if (!idMap.has(id)) return;
      const list = readIdList(RECENT_KEY, MAX_RECENT, idMap).filter(x => x !== id);
      list.unshift(id);
      writeIdList(RECENT_KEY, list, MAX_RECENT);
    }

    function setActive(nextIdx) {
      const items = [...hits.querySelectorAll('.site-hit-row')];
      if (!items.length) {
        activeIdx = -1;
        return;
      }
      activeIdx = ((nextIdx % items.length) + items.length) % items.length;
      items.forEach((el, i) => {
        const on = i === activeIdx;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-selected', String(on));
        if (on) el.scrollIntoView({ block: 'nearest' });
      });
    }

    function navigateRow(r, event) {
      if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      if (event) event.preventDefault();
      pushRecent(r.id);
      navigated = true;
      box.close();
      if (r.href !== location.hash) history.pushState(null, '', r.href);
      window.scrollTo({ top: 0, behavior: 'instant' });
      openSharedView();
    }

    function createRowEl(r, pinsSet) {
      const row = document.createElement('div');
      row.className = 'site-hit-row';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');

      const a = document.createElement('a');
      a.className = 'site-hit-link';
      a.href = r.href;
      a.textContent = r.group + '　' + r.label;
      a.onclick = e => navigateRow(r, e);

      const pinned = pinsSet.has(r.id);
      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'site-pin-btn';
      pinBtn.setAttribute('aria-pressed', String(pinned));
      pinBtn.setAttribute('aria-label', pinned ? `取消收藏 ${r.label}` : `收藏 ${r.label}`);
      pinBtn.title = pinned ? '取消收藏' : '加入收藏';
      pinBtn.textContent = pinned ? '★' : '☆';
      pinBtn.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        togglePin(r.id);
      };

      row.append(a, pinBtn);
      return row;
    }

    function show() {
      ensureIndex();
      const q = normalize(input.value);
      const pins = readIdList(PINS_KEY, MAX_PINS, idMap);
      const pinsSet = new Set(pins);
      const recents = readIdList(RECENT_KEY, MAX_RECENT, idMap);

      hits.replaceChildren();
      renderedRows = [];
      activeIdx = -1;

      if (noticeMsg) {
        const note = document.createElement('p');
        note.className = 'site-notice';
        note.textContent = noticeMsg;
        hits.append(note);
        noticeMsg = '';
      }

      if (!q) {
        const hint = document.createElement('p');
        hint.className = 'site-hint';
        hint.textContent = '支援俗稱與多關鍵字（例：「黑法」、「格鬥 強擊」、「拼死」）。可用 ↑／↓ 選取、Enter 跳轉。';
        hits.append(hint);

        if (pins.length) {
          const h = document.createElement('div');
          h.className = 'site-sec-head';
          h.textContent = `已收藏（${pins.length}/${MAX_PINS}）`;
          hits.append(h);
          for (const id of pins) {
            const r = idMap.get(id);
            if (!r) continue;
            renderedRows.push(r);
            hits.append(createRowEl(r, pinsSet));
          }
        }
        if (recents.length) {
          const h = document.createElement('div');
          h.className = 'site-sec-head';
          h.textContent = `最近查閱（${recents.length}/${MAX_RECENT}）`;
          hits.append(h);
          for (const id of recents) {
            const r = idMap.get(id);
            if (!r) continue;
            renderedRows.push(r);
            hits.append(createRowEl(r, pinsSet));
          }
        }
        return;
      }

      const result = matchRows(rows, q);
      const meta = document.createElement('p');
      meta.className = 'site-hint';
      meta.textContent = !result.length
        ? '沒有符合的項目，請縮短關鍵字。'
        : result.length > 30
          ? '顯示前 30 筆，共 ' + result.length + ' 筆。'
          : '找到 ' + result.length + ' 筆。';
      hits.append(meta);

      for (const r of result.slice(0, 30)) {
        renderedRows.push(r);
        hits.append(createRowEl(r, pinsSet));
      }
      if (renderedRows.length) setActive(0);
    }

    function openDialog() {
      ensureIndex();
      openerEl = document.activeElement;
      navigated = false;
      noticeMsg = '';
      show();
      box.showModal();
      input.select();
    }

    box.addEventListener('close', () => {
      if (!navigated && openerEl && openerEl.isConnected && openerEl.focus) {
        openerEl.focus({ preventScroll: true });
      }
      openerEl = null;
    });

    $('find').onclick = openDialog;
    $('close').onclick = () => box.close();
    input.oninput = show;
    box.onkeydown = e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        box.close();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive(activeIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive(activeIdx - 1);
      } else if (e.key === 'Enter' && e.target === input) {
        e.preventDefault();
        const pick = renderedRows[activeIdx >= 0 ? activeIdx : 0];
        if (pick) navigateRow(pick);
      }
    };
    input.form.onsubmit = e => {
      e.preventDefault();
      const pick = renderedRows[activeIdx >= 0 ? activeIdx : 0];
      if (pick) navigateRow(pick);
    };
    document.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229 || box.open) return;
      const inEditable = Boolean(e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'));
      if (inEditable) return;
      const isSlash = e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey;
      const isCmdK = (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K');
      if (isSlash || isCmdK) {
        e.preventDefault();
        openDialog();
      }
    });
  }

  function locate(params, showToast) {
    const tab = params.get('tab');
    let target;
    if (tab === 'schedule' && params.has('event')) {
      const panel = document.getElementById('season-events');
      if (!panel.hidden) {
        target = [...panel.querySelectorAll('li')].find(item=>item.dataset.event === params.get('event'));
        if (target) panel.open = true;
      }
      if (!target) showToast?.('目前不在活動期間，請查看最新排程。');
    } else if (tab === 'runes' && params.get('goal') === '1') {
      target = document.getElementById('goal-panel');
      target.open = true;
    } else if (tab === 'toolbox' && params.has('entry')) {
      target = [...document.querySelectorAll('#tool-grid article')].find(x => x.dataset.entry === params.get('entry'));
    } else if (tab === 'runes' && params.get('mode') === 'reverse' && params.get('q')) {
      target = [...document.querySelectorAll('#catalog-grid article')].find(x => x.dataset.title === params.get('q'));
    } else if (tab === 'dungeons' && params.has('id')) {
      target = document.getElementById('dg-' + params.get('id'));
    }
    if (target) requestAnimationFrame(() => {
      if (!target.getClientRects().length) return;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }

  return {
    init,
    locate,
    _test: { index, matchRows, normalize, MAX_PINS, MAX_RECENT, PINS_KEY, RECENT_KEY },
  };
})();
