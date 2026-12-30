// 模組 2：台灣時間（UTC+8）即時排程與紫洞（愛麗莎）倒數儀表板
window.TimerBoard = (() => {
  const DAY_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const SHORT_DAYS = ['日', '一', '二', '三', '四', '五', '六'];
  const UTC8_MS = 8 * 3600 * 1000;
  const PH_STORAGE_KEY = 'mabi-alissa-purple-hole-anchor';
  const ALERT_PREFS_KEY = 'mabinogi-mobile-rune-guide:schedule-alerts:v1';
  const ALERT_FIRED_KEY = 'mabinogi-mobile-rune-guide:schedule-fired:v1';
  const STALE_WINDOW_MS = 90 * 1000;
  const BG_INTERVAL_MS = 15 * 1000;
  const FIRED_TTL_MS = 24 * 3600 * 1000;
  const DEFAULT_TITLE = (typeof document !== 'undefined' && document.title) ? document.title : '瑪奇 Mobile｜多功能工具站';
  const DEFAULT_ALERT_PREFS = Object.freeze({
    purplePre: false,
    bossPre: false,
    barrierPre: false,
    useNotify: false,
    useSound: false,
    useTitle: false
  });

  let app = null;
  let timerId = null;
  let bgTimerId = null;
  let lastRenderedGameDay = null;
  let lastPhSlotKey = null;
  let alertPrefs = { ...DEFAULT_ALERT_PREFS };
  let audioCtx = null;

  // 紫洞基準時刻（毫秒 UTC）與是否為自訂校準
  let phAnchorMs = Date.parse(SCHEDULE_CONFIG.purpleHole.defaultAnchorIso);
  let phIsCustom = false;

  // DOM 節點
  let clockMain, clockSub, timerGrid, phUpcomingEl, phAnchorMetaEl;
  let phInputEl, phApplyBtn, phNowBtn, phResetBtn;
  let dungeonHero, dungeonBody, bhList;
  let alertPhEl, alertBossEl, alertBarrierEl, alertNotifyEl, alertSoundEl, alertTitleEl;
  let alertStatusEl, alertTestBtn, phExportIcsBtn, alertExportAllIcsBtn;

  function pad(n) {
    return String(Math.floor(n)).padStart(2, '0');
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hrs = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (days > 0) return `${days} 天 ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  // 以 UTC+8 計算台北時間（不依賴使用者電腦時區）
  function getTaipeiParts(ms) {
    const d = new Date(ms + UTC8_MS);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      date: d.getUTCDate(),
      day: d.getUTCDay(),
      hour: d.getUTCHours(),
      min: d.getUTCMinutes(),
      sec: d.getUTCSeconds()
    };
  }

  function taipeiToUtcMs(year, month, date, hour, min = 0, sec = 0) {
    return Date.UTC(year, month - 1, date, hour, min, sec) - UTC8_MS;
  }

  function formatTaipeiShort(ms) {
    const p = getTaipeiParts(ms);
    return `${pad(p.month)}/${pad(p.date)}（${SHORT_DAYS[p.day]}）${pad(p.hour)}:${pad(p.min)}`;
  }

  function formatTaipeiFull(ms) {
    const p = getTaipeiParts(ms);
    return `${p.year}/${pad(p.month)}/${pad(p.date)}（${SHORT_DAYS[p.day]}）${pad(p.hour)}:${pad(p.min)}:${pad(p.sec)}`;
  }

  function toDatetimeLocalValue(ms) {
    const p = getTaipeiParts(ms);
    return `${p.year}-${pad(p.month)}-${pad(p.date)}T${pad(p.hour)}:${pad(p.min)}`;
  }

  function parseTaipeiDatetimeLocal(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec((str || '').trim());
    if (!m) return null;
    return taipeiToUtcMs(
      Number(m[1]), Number(m[2]), Number(m[3]),
      Number(m[4]), Number(m[5]), Number(m[6] || 0)
    );
  }

  function loadSavedAnchor() {
    const defMs = Date.parse(SCHEDULE_CONFIG.purpleHole.defaultAnchorIso);
    phAnchorMs = defMs;
    phIsCustom = false;
    try {
      const saved = localStorage.getItem(PH_STORAGE_KEY);
      if (saved) {
        const parsed = Date.parse(saved);
        if (Number.isFinite(parsed) && parsed <= Date.now()) {
          phAnchorMs = parsed;
          phIsCustom = true;
        }
      }
    } catch (_) {}
  }

  function saveAnchor(ms, isCustom) {
    phAnchorMs = ms;
    phIsCustom = isCustom;
    let saved = true;
    try {
      if (isCustom) localStorage.setItem(PH_STORAGE_KEY, new Date(ms).toISOString());
      else localStorage.removeItem(PH_STORAGE_KEY);
    } catch (_) { saved = false; }
    refreshAnchor(false);
    if (!saved) app.showToast('紫洞時間只套用到本頁，瀏覽器無法保存，其他分頁未同步。');
    return saved;
  }

  function refreshAnchor(keepDraft) {
    lastPhSlotKey = null;
    if (phInputEl && !keepDraft) phInputEl.value = toDatetimeLocalValue(phAnchorMs);
    if (timerId) renderTick();
    checkAlertsAndTitle();
  }

  function formatCompactDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    return `${pad(mins)}:${pad(secs)}`;
  }

  function loadAlertPrefs() {
    const next = { ...DEFAULT_ALERT_PREFS };
    try {
      const raw = localStorage.getItem(ALERT_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const k of Object.keys(DEFAULT_ALERT_PREFS)) {
            next[k] = parsed[k] === true;
          }
        }
      }
    } catch (_) {}
    return next;
  }

  function saveAlertPrefs(prefs) {
    const clean = { ...DEFAULT_ALERT_PREFS };
    for (const k of Object.keys(DEFAULT_ALERT_PREFS)) clean[k] = Boolean(prefs && prefs[k]);
    alertPrefs = clean;
    try {
      localStorage.setItem(ALERT_PREFS_KEY, JSON.stringify(clean));
    } catch (_) {
      app?.showToast?.('提醒設定只套用到本頁，瀏覽器無法保存。');
    }
    return clean;
  }

  // 寫入失敗時仍要記得本頁剛送過的提醒。
  const sentHere = new Map();
  function readFiredMap(nowMs = Date.now()) {
    const clean = {};
    for (const [key, ts] of sentHere) {
      if (nowMs - ts > FIRED_TTL_MS) sentHere.delete(key);
      else clean[key] = ts;
    }
    try {
      const raw = localStorage.getItem(ALERT_FIRED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [k, ts] of Object.entries(parsed)) {
            if (typeof ts === 'number' && Number.isFinite(ts) && (nowMs - ts) <= FIRED_TTL_MS) {
              clean[k] = ts;
            }
          }
        }
      }
    } catch (_) {}
    return clean;
  }

  function writeFiredMap(map) {
    try {
      localStorage.setItem(ALERT_FIRED_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function evaluateAlerts(nowMs, prefs, anchorMs, firedMap = {}) {
    const p = { ...DEFAULT_ALERT_PREFS, ...(prefs || {}) };
    const cfg = SCHEDULE_CONFIG;
    const cycleMs = cfg.purpleHole.cycleMins * 60 * 1000;
    const phPreMs = 10 * 60 * 1000;
    const bossPreMs = cfg.fieldBossPreEntryMins * 60 * 1000;
    const barrierPreMs = 5 * 60 * 1000;
    const t = getTaipeiParts(nowMs);
    const candidates = [];

    // 1. 紫洞（愛麗莎）開啟前 10 分鐘
    const k = Math.floor((nowMs - anchorMs) / cycleMs);
    const phSlots = [anchorMs + k * cycleMs, anchorMs + (k + 1) * cycleMs];
    if (p.purplePre) {
      for (const targetStart of phSlots) {
        const triggerMs = targetStart - phPreMs;
        candidates.push({
          key: `ph:${anchorMs}:${targetStart}`,
          kind: 'purple',
          shortLabel: '紫洞',
          targetStart,
          triggerMs,
          title: '愛麗莎紫洞 10 分鐘後預估開啟',
          body: `預計 ${formatTaipeiShort(targetStart)} 開啟，每次持續 ${cfg.purpleHole.durationMins} 分鐘。`
        });
      }
    }

    // 2. 野外首領開打前 10 分鐘（預先入場）
    if (p.bossPre) {
      for (const offsetDay of [-1, 0, 1]) {
        for (const hr of cfg.fieldBossHours) {
          const targetStart = taipeiToUtcMs(t.year, t.month, t.date + offsetDay, hr, 0, 0);
          candidates.push({
            key: `boss:${targetStart}`,
            kind: 'boss',
            shortLabel: '首領',
            targetStart,
            triggerMs: targetStart - bossPreMs,
            title: '野外首領已開放預先入場（10 分鐘後開打）',
            body: `${pad(hr)}:00 場次即將開打，持續 ${cfg.fieldBossDurationMins} 分鐘。`
          });
        }
      }
    }

    // 3. 不祥的召喚結界整點前 5 分鐘
    if (p.barrierPre) {
      const curHourStart = taipeiToUtcMs(t.year, t.month, t.date, t.hour, 0, 0);
      for (const targetStart of [curHourStart, curHourStart + 3600 * 1000]) {
        const tp = getTaipeiParts(targetStart);
        candidates.push({
          key: `barrier:${targetStart}`,
          kind: 'barrier',
          shortLabel: '結界',
          targetStart,
          triggerMs: targetStart - barrierPreMs,
          title: '不祥的召喚結界 5 分鐘後整點出現',
          body: `${pad(tp.hour)}:00 整點出現，3 分鐘準備後開始 7 分鐘戰鬥。`
        });
      }
    }

    const due = [];
    for (const item of candidates) {
      if (nowMs >= item.triggerMs && (nowMs - item.triggerMs) <= STALE_WINDOW_MS && !firedMap[item.key]) {
        due.push(item);
      }
    }

    let nextTitlePrefix = '';
    if (p.useTitle) {
      const future = [];
      if (p.purplePre || (!p.purplePre && !p.bossPre && !p.barrierPre)) {
        const nextPh = phSlots.find(ts => ts > nowMs);
        if (nextPh) future.push({ shortLabel: '紫洞', targetStart: nextPh });
      }
      if (p.bossPre) {
        for (const offsetDay of [0, 1]) {
          for (const hr of cfg.fieldBossHours) {
            const ts = taipeiToUtcMs(t.year, t.month, t.date + offsetDay, hr, 0, 0);
            if (ts > nowMs) {
              future.push({ shortLabel: '首領', targetStart: ts });
              break;
            }
          }
          if (future.some(x => x.shortLabel === '首領')) break;
        }
      }
      if (p.barrierPre) {
        const nextHr = taipeiToUtcMs(t.year, t.month, t.date, t.hour, 0, 0) + 3600 * 1000;
        future.push({ shortLabel: '結界', targetStart: nextHr });
      }
      future.sort((a, b) => a.targetStart - b.targetStart);
      if (future[0]) {
        nextTitlePrefix = `[${future[0].shortLabel} ${formatCompactDuration(future[0].targetStart - nowMs)}]`;
      }
    }

    return { due, nextTitlePrefix };
  }

  function playChime() {
    try {
      const Ctx = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
      if (!Ctx) return false;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      for (const [offset, freq] of [[0, 660], [0.16, 880]]) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.24);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function setAlertStatus(text) {
    if (alertStatusEl) alertStatusEl.textContent = text || '';
  }

  function deliverAlert(item, isTest = false) {
    if (alertPrefs.useSound) playChime();
    if (alertPrefs.useNotify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(item.title, { body: item.body, tag: isTest ? 'mabi-alert-test' : item.key });
      } catch (_) {}
    }
    if (app && app.showToast) app.showToast(item.title);
    setAlertStatus(isTest ? `已發送測試提醒：${item.title}` : `已觸發提醒：${item.title}（${item.body}）`);
  }

  function hasAnyBgTask(prefs) {
    return Boolean(prefs.purplePre || prefs.bossPre || prefs.barrierPre || prefs.useTitle);
  }

  function syncBgTimer() {
    if (hasAnyBgTask(alertPrefs)) {
      if (!bgTimerId) bgTimerId = setInterval(checkAlertsAndTitle, BG_INTERVAL_MS);
    } else if (bgTimerId) {
      clearInterval(bgTimerId);
      bgTimerId = null;
    }
  }

  function checkAlertsAndTitle() {
    const nowMs = Date.now();
    const firedSnapshot = readFiredMap(nowMs);
    const result = evaluateAlerts(nowMs, alertPrefs, phAnchorMs, firedSnapshot);

    if (typeof document !== 'undefined') {
      document.title = (alertPrefs.useTitle && result.nextTitlePrefix)
        ? `${result.nextTitlePrefix} ${DEFAULT_TITLE}`
        : DEFAULT_TITLE;
    }

    if (result.due.length) {
      // 跨分頁防重：先重讀並寫入已觸發鍵，再發送通知／提示音
      const latestFired = readFiredMap(nowMs);
      for (const item of result.due) {
        if (latestFired[item.key]) continue;
        sentHere.set(item.key, nowMs);
        latestFired[item.key] = nowMs;
        writeFiredMap(latestFired);
        deliverAlert(item, false);
      }
    }
  }

  function formatIcsUtc(ms) {
    const d = new Date(ms);
    return (
      d.getUTCFullYear() +
      pad(d.getUTCMonth() + 1) +
      pad(d.getUTCDate()) +
      'T' +
      pad(d.getUTCHours()) +
      pad(d.getUTCMinutes()) +
      pad(d.getUTCSeconds()) +
      'Z'
    );
  }

  function buildUpcomingIcs({ nowMs = Date.now(), anchorMs = phAnchorMs, includeBoss = false, days = 7 } = {}) {
    const cfg = SCHEDULE_CONFIG;
    const cycleMs = cfg.purpleHole.cycleMins * 60 * 1000;
    const phDurMs = cfg.purpleHole.durationMins * 60 * 1000;
    const endWindowMs = nowMs + days * 24 * 3600 * 1000;
    const dtStamp = formatIcsUtc(nowMs);
    const lines = [];

    const k0 = Math.floor((nowMs - anchorMs) / cycleMs);
    for (let ts = anchorMs + k0 * cycleMs; ts <= endWindowMs; ts += cycleMs) {
      if (ts + phDurMs <= nowMs) continue;
      lines.push(
        'BEGIN:VEVENT',
        `UID:ph-${ts}@mabi-guide`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${formatIcsUtc(ts)}`,
        `DTEND:${formatIcsUtc(ts + phDurMs)}`,
        `SUMMARY:瑪奇 Mobile｜紫洞（${cfg.purpleHole.serverLabel}）預估開啟`,
        `DESCRIPTION:預估開啟 ${formatTaipeiShort(ts)}（台北時間），每次持續 ${cfg.purpleHole.durationMins} 分鐘，不扣藍／紅洞次數。`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:紫洞 10 分鐘後預估開啟',
        'TRIGGER:-PT10M',
        'END:VALARM',
        'END:VEVENT'
      );
    }

    if (includeBoss) {
      const startParts = getTaipeiParts(nowMs);
      const bossDurMs = cfg.fieldBossDurationMins * 60 * 1000;
      for (let d = 0; d <= days; d++) {
        for (const hr of cfg.fieldBossHours) {
          const ts = taipeiToUtcMs(startParts.year, startParts.month, startParts.date + d, hr, 0, 0);
          if (ts + bossDurMs <= nowMs || ts > endWindowMs) continue;
          lines.push(
            'BEGIN:VEVENT',
            `UID:boss-${ts}@mabi-guide`,
            `DTSTAMP:${dtStamp}`,
            `DTSTART:${formatIcsUtc(ts)}`,
            `DTEND:${formatIcsUtc(ts + bossDurMs)}`,
            `SUMMARY:瑪奇 Mobile｜野外首領（${pad(hr)}:00）`,
            `DESCRIPTION:開打前 ${cfg.fieldBossPreEntryMins} 分鐘可預先入場，持續 ${cfg.fieldBossDurationMins} 分鐘。`,
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            'DESCRIPTION:野外首領 10 分鐘後開打（可預先入場）',
            'TRIGGER:-PT10M',
            'END:VALARM',
            'END:VEVENT'
          );
        }
      }
    }

    return calendarText(lines);
  }

  function deadlineGroups(now) {
    const groups = new Map();
    for (const event of activeEvents(now).sort((a,b) => Date.parse(a.end) - Date.parse(b.end))) {
      const {year, month, date} = getTaipeiParts(Date.parse(event.end));
      const at = taipeiToUtcMs(year, month, date - 1, 20, 0, 0);
      if (at <= now) continue;
      if (!groups.has(at)) groups.set(at, []);
      groups.get(at).push(event);
    }
    return groups;
  }

  function buildDeadlineIcs(now = Date.now()) {
    const groups = deadlineGroups(now);
    if (!groups.size) return null;
    const lines = [];
    const escapeText = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
    for (const [at, events] of groups) {
      const summary = '瑪奇 Mobile｜明日截止：' + events.map(e => e.name).join('、');
      const details = events.map(e => e.end.slice(11,16) + '（台灣）' + e.name + '：' + e.note).join('\n');
      lines.push('BEGIN:VEVENT', `UID:deadline-${at}@mabi-guide`, 'DTSTAMP:' + formatIcsUtc(now),
        'DTSTART:' + formatIcsUtc(at), 'DTEND:' + formatIcsUtc(at + 600000),
        'SUMMARY:' + escapeText(summary), 'DESCRIPTION:' + escapeText(details),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escapeText(summary),
        'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
    }
    return calendarText(lines);
  }

  function calendarText(events) {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mabinogi Mobile Guide//TW Schedule//ZH',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:瑪奇 Mobile 排程提醒',
      'X-WR-TIMEZONE:Asia/Taipei', ...events, 'END:VCALENDAR', ''];
    // RFC 5545 §3.1：每行 75 個 UTF-8 位元組，續行空格也計入。
    const encoder = new TextEncoder();
    return lines.map(line => {
      let width = 0, result = '';
      for (const ch of line) {
        const size = encoder.encode(ch).length;
        if (width + size > 75) {
          result += '\r\n ';
          width = 1;
        }
        result += ch;
        width += size;
      }
      return result;
    }).join('\r\n');
  }

  function downloadIcs(filename, content) {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = app.el('a', '');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function syncAlertInputsFromPrefs() {
    if (alertPhEl) alertPhEl.checked = alertPrefs.purplePre;
    if (alertBossEl) alertBossEl.checked = alertPrefs.bossPre;
    if (alertBarrierEl) alertBarrierEl.checked = alertPrefs.barrierPre;
    if (alertNotifyEl) alertNotifyEl.checked = alertPrefs.useNotify;
    if (alertSoundEl) alertSoundEl.checked = alertPrefs.useSound;
    if (alertTitleEl) alertTitleEl.checked = alertPrefs.useTitle;
  }

  function updateAlertStatusSummary() {
    const active = [];
    if (alertPrefs.purplePre) active.push('紫洞前 10 分');
    if (alertPrefs.bossPre) active.push('首領前 10 分');
    if (alertPrefs.barrierPre) active.push('結界前 5 分');
    if (!hasAnyBgTask(alertPrefs)) {
      setAlertStatus('目前所有站內提醒均已關閉。');
      return;
    }
    const methods = [];
    if (alertPrefs.useNotify) methods.push('系統通知');
    if (alertPrefs.useSound) methods.push('提示音');
    if (alertPrefs.useTitle) methods.push('分頁標題倒數');
    if (!methods.length) methods.push('站內提示');
    setAlertStatus(`已啟用：${active.length ? active.join('、') : '僅分頁標題倒數'}（方式：${methods.join('、')}）。`);
  }

  // 計算紫洞（愛麗莎）目前狀態與接下來 3 場開啟時刻
  function computePurpleHole(nowMs) {
    const ph = SCHEDULE_CONFIG.purpleHole;
    const cycleMs = ph.cycleMins * 60 * 1000;
    const durMs = ph.durationMins * 60 * 1000;
    const preMs = ph.preAlertMins * 60 * 1000;
    // 找出小於等於 nowMs 的最近一次開啟時間 prevStart
    const k = Math.floor((nowMs - phAnchorMs) / cycleMs);
    const prevStart = phAnchorMs + k * cycleMs;
    const prevEnd = prevStart + durMs;
    const nextStart = prevStart + cycleMs;

    let card;
    let upcoming;
    if (nowMs >= prevStart && nowMs < prevEnd) {
      card = {
        label: `紫洞（${ph.serverLabel}）`,
        status: '預估開啟中',
        active: true,
        isPurple: true,
        isPreAlert: false,
        value: formatDuration(prevEnd - nowMs),
        detail: `預估於 ${formatTaipeiShort(prevStart)} 開啟，倒數至關閉。`
      };
      upcoming = [nextStart, nextStart + cycleMs, nextStart + cycleMs * 2];
    } else {
      const remain = nextStart - nowMs;
      const isPreAlert = remain <= preMs;
      card = {
        label: `紫洞（${ph.serverLabel}）`,
        status: isPreAlert ? '1 小時內預告' : `預估 ${formatTaipeiShort(nextStart)}`,
        active: false,
        isPurple: true,
        isPreAlert,
        value: formatDuration(remain),
        detail: isPreAlert
          ? `預計 ${formatTaipeiShort(nextStart)} 開啟，每次存在 15 分鐘。`
          : `開放 15 分鐘，不扣藍／紅洞次數。`
      };
      upcoming = [nextStart, nextStart + cycleMs, nextStart + cycleMs * 2];
    }

    return {
      card,
      upcoming,
      slotKey: `${phAnchorMs}_${upcoming[0]}`
    };
  }

  function computeEvents(nowMs) {
    const cfg = SCHEDULE_CONFIG;
    const t = getTaipeiParts(nowMs);

    // 遊戲日（減去 6 小時，00:00~05:59 仍算前一個遊戲日）
    const gameD = new Date(nowMs + UTC8_MS - cfg.resetHour * 3600 * 1000);
    const gameDayIndex = gameD.getUTCDay();
    const gameDateStr = `${gameD.getUTCFullYear()}/${pad(gameD.getUTCMonth() + 1)}/${pad(gameD.getUTCDate())}（${DAY_NAMES[gameDayIndex]}）`;

    // 1. 紫洞（愛麗莎）倒數推算
    const phState = computePurpleHole(nowMs);

    // 2. 野外首領（每日 12:00 / 18:00 / 20:00 / 22:00，開打前 10 分可預入、持續 30 分）
    let bossCard = null;
    for (const offsetDay of [0, 1]) {
      for (const hr of cfg.fieldBossHours) {
        const startMs = taipeiToUtcMs(t.year, t.month, t.date + offsetDay, hr, 0, 0);
        const preMs = startMs - cfg.fieldBossPreEntryMins * 60 * 1000;
        const endMs = startMs + cfg.fieldBossDurationMins * 60 * 1000;
        if (nowMs >= startMs && nowMs < endMs) {
          bossCard = {
            label: '野外首領',
            status: '進行中',
            active: true,
            value: formatDuration(endMs - nowMs),
            detail: `${pad(hr)}:00 場次進行中，距離首領消失剩餘時間（每日 12/18/20/22 點）。`
          };
          break;
        }
        if (nowMs >= preMs && nowMs < startMs) {
          bossCard = {
            label: '野外首領',
            status: '可預先入場',
            active: true,
            value: formatDuration(startMs - nowMs),
            detail: `${pad(hr)}:00 場次已開放預先入場（開打前 10 分鐘可先進場等候）。`
          };
          break;
        }
        if (startMs > nowMs) {
          bossCard = {
            label: '野外首領',
            status: `下場 ${pad(hr)}:00`,
            active: false,
            value: formatDuration(startMs - nowMs),
            detail: '每日 12:00 / 18:00 / 20:00 / 22:00 出現（前 10 分鐘可入場，持續 30 分鐘）。'
          };
          break;
        }
      }
      if (bossCard) break;
    }

    // 3. 不祥的召喚結界（整點出現，3 分鐘準備，7 分鐘戰鬥）
    const curHourStart = taipeiToUtcMs(t.year, t.month, t.date, t.hour, 0, 0);
    const prepEnd = curHourStart + cfg.summonBarrierPrepMins * 60 * 1000;
    const fightEnd = prepEnd + cfg.summonBarrierFightMins * 60 * 1000;
    const nextHourStart = curHourStart + 3600 * 1000;
    let barrierCard;
    if (nowMs >= curHourStart && nowMs < prepEnd) {
      barrierCard = {
        label: '不祥的召喚結界',
        status: '準備',
        active: true,
        value: formatDuration(prepEnd - nowMs),
        detail: `${pad(t.hour)}:00 結界已於狩獵場現身，距離召喚石出怪約剩餘時間。`
      };
    } else if (nowMs < fightEnd) {
      barrierCard = {
        label: '不祥的召喚結界',
        status: '戰鬥中',
        active: true,
        value: formatDuration(fightEnd - nowMs),
        detail: '怪物已召喚，倒數為距離結界消失的剩餘時間。'
      };
    } else {
      const nextHr = (t.hour + 1) % 24;
      barrierCard = {
        label: '不祥的召喚結界',
        status: '已結束',
        active: false,
        value: formatDuration(nextHourStart - nowMs),
        detail: `距離下一場 ${pad(nextHr)}:00 的剩餘時間。結界每小時整點出現。`
      };
    }

    return {
      taipeiClock: `${t.year}/${pad(t.month)}/${pad(t.date)}（${DAY_NAMES[t.day]}） ${pad(t.hour)}:${pad(t.min)}:${pad(t.sec)}`,
      gameDateStr,
      gameDayIndex,
      phState,
      cards: [phState.card, bossCard, barrierCard]
    };
  }

  function renderPurpleHolePanel(phState) {
    const { el } = app;
    const ph = SCHEDULE_CONFIG.purpleHole;

    phAnchorMetaEl.textContent = phIsCustom
      ? `自訂基準 · ${formatTaipeiFull(phAnchorMs)}`
      : ph.defaultAnchorNote;
    phUpcomingEl.replaceChildren();
    phState.upcoming.forEach((ts, idx) => {
      const item = el('div', 'ph-slot');
      const label = idx === 0 ? '下一場' : `第 ${idx + 1} 場`;
      const idxWrap = el('span', 'ph-slot-head');
      idxWrap.append(el('span', 'ph-slot-idx', label));
      item.append(
        idxWrap,
        el('strong', 'ph-slot-time', formatTaipeiShort(ts))
      );
      phUpcomingEl.append(item);
    });
  }

  function renderWeekdayDungeons(gameDayIndex) {
    const { el } = app;
    const list = SCHEDULE_CONFIG.weekdayDungeons;
    const today = list.find(d => d.dayIndex === gameDayIndex) || list[0];

    dungeonHero.replaceChildren();
    dungeonHero.append(
      el('strong', '', `今日週幾地下城（${today.dayLabel}）：${today.name}`),
      el('p', '', `核心獎勵：${today.reward}｜${today.note}`)
    );

    dungeonBody.replaceChildren();
    for (const item of list) {
      const tr = dungeonBody.insertRow();
      if (item.dayIndex === gameDayIndex) tr.className = 'is-today';
      tr.append(
        el('td', '', item.dayIndex === gameDayIndex ? `${item.dayLabel}（今日）` : item.dayLabel),
        el('td', '', item.name),
        el('td', '', item.reward)
      );
    }
  }

  let eventMinute = null;
  function activeEvents(now) {
    return SCHEDULE_CONFIG.events.filter(e => Date.parse(e.start) <= now && now < Date.parse(e.end));
  }
  let lastEventList = null;
  function renderSeasonEvents(now) {
    const minute = Math.floor(now / 60000);
    if (eventMinute === minute) return;
    eventMinute = minute;
    const deadlines = document.querySelector('#event-export-ics');
    if (deadlines) deadlines.hidden = !deadlineGroups(now).size;
    const box = document.querySelector('#season-events');
    if (!box) return;
    const events = activeEvents(now).sort((a,b) => Date.parse(a.end) - Date.parse(b.end));
    const signature = JSON.stringify(events.map(e => e.name));
    if (signature === lastEventList) return;
    lastEventList = signature;
    box.hidden = !events.length;
    if (!events.length) return;
    const headline = events.length > 2
      ? events[0].name + ' 等 ' + events.length + ' 項（依截止時間排序）'
      : events.map(e => e.name).join('、');
    box.querySelector('summary').textContent = '限時｜' + headline;
    box.querySelector('ul').replaceChildren(...events.map(e => {
      const end = e.end.slice(5,16).replace('-', '/').replace('T',' ');
      const item = app.el('li', '', e.name + '（' + end + ' 截止）' + e.note);
      item.dataset.event = e.name;
      return item;
    }));
  }

  function renderTick() {
    renderSeasonEvents(Date.now());
    const { el } = app;
    const state = computeEvents(Date.now());
    clockMain.textContent = state.taipeiClock;
    clockSub.textContent = `目前遊戲日（06:00 換日）：${state.gameDateStr} · 時區固定以台北時間（UTC+8）換算`;

    timerGrid.replaceChildren();
    for (const c of state.cards) {
      let cls = 'timer-card';
      if (c.isPurple) cls += ' is-purple-hole';
      else if (c.active) cls += ' is-active-event';
      else if (c.isPreAlert) cls += ' is-pre-alert';

      const card = el('article', cls);
      const top = el('div', 'timer-card-top');
      top.append(el('span', 'timer-label', c.label), el('span', 'timer-status', c.status));
      card.append(top, el('div', 'timer-value', c.value), el('p', 'timer-detail', c.detail));
      timerGrid.append(card);
    }

    if (lastPhSlotKey !== state.phState.slotKey) {
      lastPhSlotKey = state.phState.slotKey;
      renderPurpleHolePanel(state.phState);
    }

    if (lastRenderedGameDay !== state.gameDayIndex) {
      lastRenderedGameDay = state.gameDayIndex;
      renderWeekdayDungeons(state.gameDayIndex);
    }
  }

  function init(ctx) {
    app = ctx;
    clockMain = document.querySelector('#clock-main');
    clockSub = document.querySelector('#clock-sub');
    timerGrid = document.querySelector('#timer-grid');
    phUpcomingEl = document.querySelector('#ph-upcoming');
    phAnchorMetaEl = document.querySelector('#ph-anchor-meta');
    phInputEl = document.querySelector('#ph-anchor-input');
    phApplyBtn = document.querySelector('#ph-apply-btn');
    phNowBtn = document.querySelector('#ph-now-btn');
    phResetBtn = document.querySelector('#ph-reset-btn');
    dungeonHero = document.querySelector('#dungeon-hero');
    dungeonBody = document.querySelector('#dungeon-body');
    bhList = document.querySelector('#blackhole-links');
    alertPhEl = document.querySelector('#alert-ph');
    alertBossEl = document.querySelector('#alert-boss');
    alertBarrierEl = document.querySelector('#alert-barrier');
    alertNotifyEl = document.querySelector('#alert-notify');
    alertSoundEl = document.querySelector('#alert-sound');
    alertTitleEl = document.querySelector('#alert-title');
    alertStatusEl = document.querySelector('#alert-status');
    alertTestBtn = document.querySelector('#alert-test-btn');
    phExportIcsBtn = document.querySelector('#ph-export-ics');
    alertExportAllIcsBtn = document.querySelector('#alert-export-ics-all');

    loadSavedAnchor();
    if (phInputEl) phInputEl.value = toDatetimeLocalValue(phAnchorMs);

    alertPrefs = loadAlertPrefs();
    syncAlertInputsFromPrefs();
    updateAlertStatusSummary();
    syncBgTimer();
    checkAlertsAndTitle();

    const bindPrefToggle = (el, key) => {
      if (!el) return;
      el.onchange = () => {
        saveAlertPrefs({ ...alertPrefs, [key]: el.checked });
        syncBgTimer();
        checkAlertsAndTitle();
        updateAlertStatusSummary();
      };
    };
    bindPrefToggle(alertPhEl, 'purplePre');
    bindPrefToggle(alertBossEl, 'bossPre');
    bindPrefToggle(alertBarrierEl, 'barrierPre');
    bindPrefToggle(alertSoundEl, 'useSound');
    bindPrefToggle(alertTitleEl, 'useTitle');

    if (alertNotifyEl) {
      alertNotifyEl.onchange = async () => {
        if (!alertNotifyEl.checked) {
          saveAlertPrefs({ ...alertPrefs, useNotify: false });
          updateAlertStatusSummary();
          return;
        }
        if (typeof Notification === 'undefined') {
          alertNotifyEl.checked = false;
          saveAlertPrefs({ ...alertPrefs, useNotify: false });
          setAlertStatus('系統通知未授權或此瀏覽器不支援，改以站內提示與提示音運作');
          return;
        }
        let perm = Notification.permission;
        if (perm === 'default') {
          try {
            perm = await Notification.requestPermission();
          } catch (_) {
            perm = 'denied';
          }
        }
        if (perm !== 'granted') {
          alertNotifyEl.checked = false;
          saveAlertPrefs({ ...alertPrefs, useNotify: false });
          setAlertStatus('系統通知未授權或此瀏覽器不支援，改以站內提示與提示音運作');
          return;
        }
        saveAlertPrefs({ ...alertPrefs, useNotify: true });
        syncBgTimer();
        checkAlertsAndTitle();
        updateAlertStatusSummary();
      };
    }

    if (alertTestBtn) {
      alertTestBtn.onclick = () => {
        deliverAlert({
          key: 'test',
          title: '瑪奇 Mobile 測試提醒',
          body: '若啟用提示音或已授權系統通知，實際提醒會以相同方式提示。'
        }, true);
      };
    }

    document.querySelector('#event-export-ics')?.addEventListener('click', () => {
      const ics = buildDeadlineIcs();
      if (!ics) return app.showToast('目前沒有待提醒的活動');
      downloadIcs('mabi-deadlines.ics', ics);
      setAlertStatus('僅含已開始、尚未到提醒時間的活動。同晚合併，匯入後不會自動更新。');
    });
    if (phExportIcsBtn) {
      phExportIcsBtn.onclick = () => {
        const ics = buildUpcomingIcs({ nowMs: Date.now(), anchorMs: phAnchorMs, includeBoss: false, days: 7 });
        const fn = 'mabi-alissa-purple-hole-7d.ics';
        downloadIcs(fn, ics);
        setAlertStatus(`已匯出 ${fn}（依目前${phIsCustom ? '自訂' : '預設'}紫洞基準，含開洞前 10 分鐘提醒）。`);
        app.showToast('已下載 7 天紫洞 .ics 行事曆');
      };
    }

    if (alertExportAllIcsBtn) {
      alertExportAllIcsBtn.onclick = () => {
        const ics = buildUpcomingIcs({ nowMs: Date.now(), anchorMs: phAnchorMs, includeBoss: true, days: 3 });
        const fn = 'mabi-schedule-3d.ics';
        downloadIcs(fn, ics);
        setAlertStatus(`已匯出 ${fn}（含未來 3 天紫洞與野外首領場次，皆附前 10 分鐘提醒）。`);
        app.showToast('已下載 3 天紫洞＋首領 .ics 行事曆');
      };
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && hasAnyBgTask(alertPrefs)) checkAlertsAndTitle();
      });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('storage', e => {
        if (e.storageArea !== localStorage) return;
        if (e.key === PH_STORAGE_KEY || e.key === null) {
          const editing = phInputEl.value !== toDatetimeLocalValue(phAnchorMs);
          loadSavedAnchor();
          refreshAnchor(editing);
          if (editing) app.showToast('其他分頁已更新紫洞時間。保留你的輸入，按套用才會改用草稿。');
        }
        if (e.key === ALERT_PREFS_KEY || e.key === null) {
          alertPrefs = loadAlertPrefs();
          syncAlertInputsFromPrefs();
          syncBgTimer();
          checkAlertsAndTitle();
          updateAlertStatusSummary();
        }
      });
    }

    phApplyBtn.onclick = () => {
      const parsed = parseTaipeiDatetimeLocal(phInputEl.value);
      if (parsed === null) {
        app.showToast('請輸入有效的台北時間日期與時刻');
        return;
      }
      if (parsed > Date.now()) {
        app.showToast('請填已實際開洞的時間，不能使用未來時間');
        return;
      }
      if (!saveAnchor(parsed, true)) return;
      app.showToast(`已更新愛麗莎紫洞基準：${formatTaipeiShort(parsed)}`);
    };

    phNowBtn.onclick = () => {
      const now = Date.now();
      if (!saveAnchor(now, true)) return;
      app.showToast(`已將愛麗莎紫洞基準設為現在（${formatTaipeiShort(now)}）`);
    };

    phResetBtn.onclick = () => {
      const defMs = Date.parse(SCHEDULE_CONFIG.purpleHole.defaultAnchorIso);
      if (!saveAnchor(defMs, false)) return;
      app.showToast('已恢復內建愛麗莎紫洞基準時間');
    };

    // 建立動態黑洞回報站快連卡片
    for (const site of SCHEDULE_CONFIG.blackHoleTrackers) {
      const a = app.el('a', 'quick-link-card');
      a.href = site.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(app.el('strong', '', `${site.name} ↗`), app.el('span', '', site.desc));
      bhList.append(a);
    }

    renderTick();
  }

  function start() {
    renderTick();
    if (!timerId) timerId = setInterval(renderTick, 1000);
  }

  function stop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  window.TimerBoardHelpers = {
    activeEvents,
    evaluateAlerts,
    buildUpcomingIcs,
    buildDeadlineIcs,
    loadAlertPrefs,
    saveAlertPrefs,
    checkAlertsAndTitle,
    ALERT_PREFS_KEY,
    ALERT_FIRED_KEY,
    STALE_WINDOW_MS
  };

  return { init, start, stop };
})();
