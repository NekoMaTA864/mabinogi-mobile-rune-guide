'use strict';
// R20 (P7 基礎)：公開可執行的零依賴相容性與資料完整性驗證入口。
// 僅使用合成樣本，禁止放入任何個人角色資料或私人快照。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

function loadDataContext() {
  const ctx = {
    window: {},
    URLSearchParams,
    console,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    JSON,
    Date,
    Error,
    isNaN,
    isFinite,
    parseInt,
    parseFloat,
  };
  ctx.globalThis = ctx;
  const files = [
    'runes.js',
    'data/runes-s0.js',
    'data/class-guides.js',
    'data/class-builds.js',
    'modules/class-builds.js',
    'data/schedule.js',
    'data/barter.js',
    'data/s1-systems.js',
    'data/dungeons.js',
    'data/roadmap.js',
    'data/tools-catalog.js',
    'modules/armor-stats.js',
    'modules/rune-reserve.js',
  ];
  for (const f of files) {
    vm.runInNewContext(read(f), ctx, { filename: f });
  }
  ctx.ArmorStats = ctx.window.ArmorStats;
  ctx.RuneReserve = ctx.window.RuneReserve;
  Object.assign(
    ctx,
    vm.runInNewContext(
      '({runeInfo, s0RuneInfo, s0Runes, runes, runesEarly, runeAliases, ClassBuilds, SCHEDULE_CONFIG, BARTER_DATA, S1_SYSTEM_GUIDES, DUNGEON_GUIDES, ROADMAP_MILESTONES, COMMUNITY_TOOLS})',
      ctx
    )
  );
  return ctx;
}

// 1. 檢查 index.html 所有本地 JS/CSS 查詢參數版號一致性
function assertAssetVersionsConsistent(htmlText) {
  const matches = [...htmlText.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]);
  const versioned = [];
  for (const raw of matches) {
    if (/^(?:https?:|mailto:|data:)/.test(raw) || raw === '#') continue;
    const [filePart, query = ''] = raw.split('?');
    if (!/\.(?:js|css)$/i.test(filePart)) continue;
    const qs = new URLSearchParams(query);
    const v = qs.getAll('v');
    assert.equal(v.length, 1, `Asset ${raw} must have exactly one ?v= parameter`);
    assert.ok(/^\d{8}-\d{2}$/.test(v[0]), `Asset ${raw} has invalid ?v= format: ${v[0]}`);
    versioned.push({ filePart, v: v[0] });
  }
  assert.ok(versioned.length >= 20, `Expected >=20 versioned assets, got ${versioned.length}`);
  const versions = [...new Set(versioned.map(x => x.v))];
  assert.equal(versions.length, 1, `Mismatched asset versions found: ${versions.join(', ')}`);
  return { version: versions[0], count: versioned.length };
}

// 2. 檢查跨檔符文 key、部位、職業與防 NaN 數值
function assertCrossFileDataIntegrity(ctx) {
  const { runeInfo, s0RuneInfo, s0Runes, runes, runesEarly, ClassBuilds, SCHEDULE_CONFIG, BARTER_DATA, ArmorStats } =
    vm.runInNewContext(
      '({runeInfo, s0RuneInfo, s0Runes, runes, runesEarly, ClassBuilds, SCHEDULE_CONFIG, BARTER_DATA, ArmorStats})',
      ctx
    );

  // S1 流派引用符文存在性與部位/職業檢查
  const jobs = Object.keys(runes);
  assert.equal(jobs.length, 21, `Expected 21 jobs, got ${jobs.length}`);
  for (const stage of ['early', 'late']) {
    for (const job of jobs) {
      const list = ClassBuilds.list(job, stage);
      assert.ok(list.length >= 1, `No builds for ${job}/${stage}`);
      for (const b of list) {
        assert.equal(b.keys.length, 3, `Build ${job}/${stage}/${b.id} must have 3 accessories`);
        for (const k of b.keys) {
          assert.ok(Object.hasOwn(runeInfo, k), `Missing S1 rune key "${k}" in ${job}/${stage}/${b.id}`);
          assert.equal(runeInfo[k].slot, '飾品', `Rune "${k}" in ${job}/${stage}/${b.id} is not 飾品`);
          assert.equal(runeInfo[k].job, job, `Rune "${k}" in ${job}/${stage}/${b.id} belongs to ${runeInfo[k].job}`);
        }
      }
    }
  }

  // runes / runesEarly 推薦表檢查（職數一致、4 槽 × 3 階）
  assert.deepEqual(Object.keys(runesEarly).sort(), [...jobs].sort(), 'runesEarly job keys mismatch');
  for (const [label, table] of [['late', runes], ['early', runesEarly]]) {
    for (const job of jobs) {
      assert.equal(table[job].length, 4, `${label}.${job} must have 4 slots`);
      for (const tier of table[job]) {
        assert.equal(tier.length, 3, `${label}.${job} slot must have 3 tiers`);
      }
    }
  }

  // S0 基礎完整性檢查
  assert.ok(Object.keys(s0RuneInfo).length >= 100, 'S0 runeInfo unexpectedly small');
  for (const [k, info] of Object.entries(s0RuneInfo)) {
    assert.ok(info.zh && info.slot && info.effect, `S0 rune "${k}" missing required fields`);
  }
  assert.deepEqual(Object.keys(s0Runes).sort(), [...jobs].sort(), 's0Runes job keys mismatch');

  // 數值防 NaN：schedule / barter / armor-stats
  for (const field of ['resetHour', 'fieldBossPreEntryMins', 'fieldBossDurationMins', 'summonBarrierPrepMins', 'summonBarrierFightMins']) {
    assert.ok(Number.isFinite(SCHEDULE_CONFIG[field]), `SCHEDULE_CONFIG.${field} must be finite`);
  }
  const ph = SCHEDULE_CONFIG.purpleHole;
  assert.ok(Number.isFinite(Date.parse(ph.defaultAnchorIso)), 'purpleHole.defaultAnchorIso must be a valid date');
  for (const field of ['cycleMins', 'durationMins', 'preAlertMins']) {
    assert.ok(Number.isFinite(ph[field]) && ph[field] > 0, `purpleHole.${field} must be finite > 0`);
  }
  for (const [i, row] of BARTER_DATA.entries()) {
    assert.ok(row.get && row.give && row.npc, `BARTER_DATA[${i}] missing text field`);
    if (row.dailyLimit !== undefined && row.dailyLimit !== null) {
      assert.ok(Number.isFinite(row.dailyLimit) && row.dailyLimit >= 0, `BARTER_DATA[${i}].dailyLimit invalid`);
    }
  }
  assert.ok(Array.isArray(ArmorStats.fields) && ArmorStats.fields.length >= 13, 'ArmorStats.fields unexpectedly small');
  for (const f of ArmorStats.fields) {
    assert.ok(f[0] && f[1] && Number.isFinite(f[2]) && f[2] > 0, `ArmorStats.fields entry invalid: ${JSON.stringify(f)}`);
  }
}

// 3. 驗證舊 URL Hash 正規化與參數還原（無拋例外）
function assertLegacyHashesAndNormalization(ctx) {
  const center = vm.runInNewContext(read('modules/rune-center.js'), { window: {} });
  const expectedLegacy = [
    ['弓箭手', '弓手'],
    ['弩弓手', '弩手'],
    ['冰結術士', '冰霜術士'],
    ['雙劍士', '雙刀客'],
  ];
  for (const [oldName, newName] of expectedLegacy) {
    assert.equal(center.normalizeJobNames(oldName), newName);
    assert.equal(center.normalizeJobNames(newName), newName);
    assert.ok(center.allJobs.includes(newName));
    assert.ok(!center.allJobs.includes(oldName));
  }

  const samples = [
    '雙劍士',
    'tab=runes&season=s0&job=冰結術士',
    'tab=runes&mode=builder&job=弓箭手&acc=,,&arm=,,,,',
    'tab=runes&mode=builder&stage=late&job=暗黑術士&goal=1',
    'tab=runes&mode=builder&time=0-60&ref=dawn&alt=주문매듭&cross=1&autoLine=1&job=魔法師',
    'tab=runes&mode=builder&job=未知職業&w=不存在的符文&acc=壞資料',
    'tab=economy&sub=planning&tool=stones',
    'tab=dungeons&id=bari-cavern',
  ];
  for (const raw of samples) {
    const p = new URLSearchParams(raw);
    const decoded = center.normalizeJobNames(p.keys().next().value || '');
    assert.equal(typeof decoded, 'string');
    if (p.has('job')) {
      p.set('job', center.normalizeJobNames(p.get('job')));
      assert.equal(typeof p.get('job'), 'string');
    }
  }
  return center;
}

// 4. 直接掛載 LocalBuilds.init 的最小假 DOM，驗證真實 validate() 邏輯（含 v1 升級與負向攔截）
function createLocalBuildsHarness(ctx, jobs, initialStore = null) {
  const store = new Map(initialStore || []);
  const nodes = new Map();
  function makeNode(id = '', tag = 'div') {
    const node = {
      id,
      tagName: tag.toUpperCase(),
      value: '',
      type: 'text',
      min: '',
      max: '',
      step: '',
      textContent: '',
      hidden: false,
      disabled: false,
      open: false,
      options: [],
      files: [],
      children: [],
      validity: { valid: true },
      add(opt) {
        this.options.push(opt);
      },
      append(...els) {
        this.children.push(...els);
        for (const e of els) {
          if (e && e.id) nodes.set(e.id, e);
          if (e && e.__isOption) this.options.push(e);
        }
      },
      replaceChildren(...els) {
        this.options = [];
        this.children = [];
        this.append(...els);
      },
      cloneNode() {
        const clone = makeNode(this.id, this.tagName);
        Object.assign(clone, { type: this.type, min: this.min, max: this.max, step: this.step });
        Object.defineProperty(clone, 'value', {
          get() { return this._v ?? ''; },
          set(v) {
            const s = String(v);
            if (this.type === 'number') {
              const n = Number(s);
              const maxN = Number(this.max);
              const minN = this.min === '' ? 0 : Number(this.min);
              if (s === '' || !Number.isFinite(n) || n < minN || (Number.isFinite(maxN) && n > maxN)) {
                this._v = '';
                this.validity = { valid: false };
                return;
              }
              if (this.step === 1 && !Number.isInteger(n)) {
                this._v = s;
                this.validity = { valid: false };
                return;
              }
            }
            this._v = s;
            this.validity = { valid: true };
          },
        });
        return clone;
      },
      closest() { return { open: false }; },
      reportValidity() {},
      setAttribute() {},
      addEventListener() {},
      click() {},
      showModal() { this.open = true; },
      close() { this.open = false; },
    };
    if (id) nodes.set(id, node);
    return node;
  }

  for (const id of [
    'pr-panel', 'pr-gear', 'pr-list', 'pr-status', 'pr-name',
    'pr-new', 'pr-update', 'pr-load', 'pr-compare', 'pr-fresh', 'pr-delete',
    'pr-apply', 'pr-export', 'pr-export-one', 'pr-import', 'pr-file',
    'pr-verify-backup', 'pr-verify-file', 'pr-backup-meta', 'pr-backup-dot',
    'pr-undo-bar', 'pr-undo-label', 'pr-undo',
    'pr-history-box', 'pr-history-list',
    'pr-diff-dialog', 'pr-diff-title', 'pr-diff-summary', 'pr-diff-list',
    'pr-diff-cancel', 'pr-diff-apply',
    'pr-compare-dialog', 'pr-cmp-a', 'pr-cmp-b', 'pr-cmp-swap', 'pr-cmp-summary', 'pr-cmp-list', 'pr-cmp-close',
  ]) {
    makeNode(id);
  }

  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); },
  };
  const doc = {
    getElementById: id => nodes.get(id) || makeNode(id),
    createElement: tag => makeNode('', tag),
  };
  function FakeOption(text, value) {
    this.__isOption = true;
    this.text = text;
    this.value = value;
  }
  const sandbox = {
    window: {},
    document: doc,
    localStorage,
    Option: FakeOption,
    Blob,
    URL,
    URLSearchParams,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    Math,
    Error,
    DOMException,
    setTimeout: () => 0,
    confirm: () => true,
    runeInfo: ctx.runeInfo,
    ArmorStats: ctx.ArmorStats,
    RuneReserve: ctx.RuneReserve,
  };
  vm.runInNewContext(read('modules/local-builds.js'), sandbox, { filename: 'modules/local-builds.js' });
  const app = {
    el: (tag, cls, text) => {
      const n = makeNode('', tag);
      n.className = cls || '';
      n.textContent = text === undefined || text === null ? '' : String(text);
      return n;
    },
    syncHash: () => {},
    showToast: () => {},
  };
  const reserve = {
    blank: () => ctx.RuneReserve.blank(),
    save: () => ctx.RuneReserve.blank(),
    load: () => {},
    ready: () => true,
    trial: () => false,
  };
  sandbox.window.LocalBuilds.init(app, jobs, () => new URLSearchParams('mode=builder&job=魔法師'), () => {}, reserve);
  return { nodes, store, status: () => nodes.get('pr-status').textContent, localStorage, api: sandbox.window.LocalBuilds };
}

function makeSampleValues(ctx) {
  const values = { cp: '50000' };
  for (const [id] of ctx.ArmorStats.fields.slice(0, 13)) values[id] = '';
  for (let i = 0; i < 10; i++) {
    values['stars' + i] = '';
    values['level' + i] = '';
    values['notes' + i] = '';
  }
  return values;
}

function assertLocalBuildsCompat(ctx, jobs) {
  const h = createLocalBuildsHarness(ctx, jobs);
  const validValues = makeSampleValues(ctx);
  const weaponKey = Object.keys(ctx.runeInfo).find(k => ctx.runeInfo[k].slot === '武器');
  const validParams = `mode=builder&job=魔法師&w=${weaponKey}&acc=,,&arm=,,,,`;
  const validV2Record = {
    name: '合成測試甲',
    values: validValues,
    reserve: ctx.RuneReserve.blank(),
    time: 1700000000000,
    params: validParams,
  };

  async function tryImport(target, obj) {
    const fileInput = target.nodes.get('pr-file');
    fileInput.files = [{ size: JSON.stringify(obj).length, text: async () => JSON.stringify(obj) }];
    await fileInput.onchange();
  }

  return (async () => {
    // 1. 合法 v1（無 reserve）啟動載入應自動補上空白 reserve 並讀進清單
    const v1Record = { name: '舊版測試', values: validValues, time: 1700000000000, params: validParams };
    const hV1 = createLocalBuildsHarness(ctx, jobs, [
      ['mabinogi-mobile-rune-guide:profiles:v1', JSON.stringify({ version: 1, records: [v1Record] })],
    ]);
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(hV1.nodes.get('pr-list').options.length, 2, `Valid v1 load failed: ${hV1.status()}`);
    assert.equal(hV1.nodes.get('pr-list').options[1].value, '舊版測試');

    // 2. 合法 v1 / v2 匯入測試（相容 R20 舊版直接 confirm 與 R21 #pr-diff-dialog）
    await tryImport(h, { version: 1, records: [v1Record] });
    assert.ok(!h.status().includes('未匯入'), `Valid v1 import rejected: ${h.status()}`);
    assert.ok(h.nodes.get('pr-diff-dialog').open || h.status().includes('已匯入'), 'Valid v1 should open diff dialog or import');
    if (h.nodes.get('pr-diff-cancel').onclick) {
      h.nodes.get('pr-diff-cancel').onclick();
      assert.equal(h.nodes.get('pr-list').options.length, 1, 'Cancel import must not write any record');
    }

    const hV2 = createLocalBuildsHarness(ctx, jobs);
    await tryImport(hV2, { version: 2, records: [validV2Record] });
    assert.ok(!hV2.status().includes('未匯入'), `Valid v2 import rejected: ${hV2.status()}`);
    if (hV2.nodes.get('pr-diff-cancel').onclick) {
      hV2.nodes.get('pr-diff-cancel').onclick();
      assert.equal(hV2.nodes.get('pr-list').options.length, 1, 'Cancel import must not write any record');
    }

    // 3. 蓄意錯誤樣本必須全數被攔截（顯示「未匯入」且不寫入）
    const hBad = createLocalBuildsHarness(ctx, jobs);
    const accKeyOfOtherJob = Object.keys(ctx.runeInfo).find(k => ctx.runeInfo[k].slot === '飾品' && ctx.runeInfo[k].job === '戰士');
    const badSamples = [
      ['version:0', { version: 0, records: [validV2Record] }],
      ['version:3', { version: 3, records: [validV2Record] }],
      ['duplicate names', { version: 2, records: [validV2Record, { ...validV2Record }] }],
      ['over 100 records', { version: 2, records: Array.from({ length: 101 }, (_, i) => ({ ...validV2Record, name: 'R' + i })) }],
      ['extra field in values', { version: 2, records: [{ ...validV2Record, values: { ...validValues, extra: '1' } }] }],
      ['missing field in values', { version: 2, records: [{ ...validV2Record, values: { cp: '1' } }] }],
      ['params >= 8192', { version: 2, records: [{ ...validV2Record, params: validParams + '&x=' + 'a'.repeat(8200) }] }],
      ['invalid rune key', { version: 2, records: [{ ...validV2Record, params: 'mode=builder&job=魔法師&w=NO_SUCH_RUNE' }] }],
      ['cross-job accessory', { version: 2, records: [{ ...validV2Record, params: `mode=builder&job=魔法師&acc=${accKeyOfOtherJob},,` }] }],
      ['invalid star number', { version: 2, records: [{ ...validV2Record, values: { ...validValues, stars0: '99' } }] }],
      ['bad reserve object', { version: 2, records: [{ ...validV2Record, reserve: { items: 'bad' } }] }],
    ];
    for (const [label, payload] of badSamples) {
      await tryImport(hBad, payload);
      assert.match(hBad.status(), /未匯入/, `Bad sample "${label}" should be rejected, got: ${hBad.status()}`);
      assert.equal(hBad.nodes.get('pr-list').options.length, 1, `Bad sample "${label}" mutated store!`);
    }
  })();
}

// 5. 記憶體內負向突變測試（證明檢查函式真會擋錯，不改實體檔）
function assertNegativeMutationsCaught(ctx, htmlText) {
  // (a) 版號不一致必須報錯
  const mutatedHtml = htmlText.replace(/(\.(?:js|css))\?v=(\d{8}-\d{2})/, '$1?v=19990101-01');
  assert.throws(() => assertAssetVersionsConsistent(mutatedHtml), /Mismatched asset versions/);

  // (b) NaN 數值必須報錯
  const origCycle = ctx.SCHEDULE_CONFIG.purpleHole.cycleMins;
  try {
    ctx.SCHEDULE_CONFIG.purpleHole.cycleMins = NaN;
    assert.throws(() => assertCrossFileDataIntegrity(ctx), /cycleMins/);
  } finally {
    ctx.SCHEDULE_CONFIG.purpleHole.cycleMins = origCycle;
  }

  // (c) 不存在的符文 key 必須報錯
  const sampleBuild = ctx.ClassBuilds.list('魔法師', 'late')[0];
  const origKey = sampleBuild.keys[0];
  try {
    sampleBuild.keys[0] = '__NON_EXISTENT_RUNE__';
    assert.throws(() => assertCrossFileDataIntegrity(ctx), /Missing S1 rune key/);
  } finally {
    sampleBuild.keys[0] = origKey;
  }
}

// 6. R23：全站指揮列純邏輯驗證（俗稱、異體字、多關鍵字 AND、公開唯一 ID）
function assertSiteSearchLogic(ctx, center) {
  const ssSandbox = {
    window: {},
    URLSearchParams,
    Set,
    Map,
    Array,
    Object,
    String,
    JSON,
    S1_SYSTEM_GUIDES: ctx.S1_SYSTEM_GUIDES,
    RuneCenter: center,
    ClassBuilds: ctx.ClassBuilds,
    DUNGEON_GUIDES: ctx.DUNGEON_GUIDES,
    ROADMAP_MILESTONES: ctx.ROADMAP_MILESTONES,
    COMMUNITY_TOOLS: ctx.COMMUNITY_TOOLS,
    BARTER_DATA: ctx.BARTER_DATA,
    runeInfo: ctx.runeInfo,
    s0RuneInfo: ctx.s0RuneInfo,
    runeAliases: ctx.runeAliases,
  };
  const SiteSearch = vm.runInNewContext(read('modules/site-search.js') + '\nSiteSearch', ssSandbox, { filename: 'modules/site-search.js' });
  const rows = SiteSearch._test.index();
  const sample = { start: '2026-12-31', name: '跨年煙火', note: '測試活動備註' };
  const withEvent = SiteSearch._test.index([sample]);
  assert.equal(withEvent.length, rows.length + 1);
  assert.equal(SiteSearch._test.matchRows(withEvent, sample.note)[0].id, 'event:' + sample.start + ':' + sample.name);
  assert.equal(SiteSearch._test.matchRows(rows, sample.note).length, 0);
  assert.ok(rows.length >= 400, `Unexpected search index size: ${rows.length}`);
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length, 'Search row IDs must be unique');
  assert.ok(rows.every(r => !r.id.includes('#') && !r.id.includes('?')), 'Public search IDs must not embed raw URLs');

  const hitDark = SiteSearch._test.matchRows(rows, '黑法');
  assert.ok(hitDark.some(r => r.label === '暗黑術士'), 'Synonym 黑法 should hit 暗黑術士');

  const hitElec = SiteSearch._test.matchRows(rows, '雷法');
  assert.ok(hitElec.some(r => r.label === '電擊術士'), 'Synonym 雷法 should hit 電擊術士');

  const hitVariant = SiteSearch._test.matchRows(rows, '拼死');
  assert.ok(hitVariant.some(r => r.label.includes('拚死')), 'Variant 拼死 should hit 拚死+');

  const hitAnd = SiteSearch._test.matchRows(rows, '格鬥 強擊');
  assert.ok(hitAnd.length > 0 && hitAnd.every(r => (r.group + r.label + r.info).includes('格鬥') || (r.group + r.label + r.info).includes('強擊')), 'AND query 格鬥 強擊 should return hits');
  assert.ok(SiteSearch._test.matchRows(rows, '黑法 不存在的詞XYZ').length === 0, 'AND query must reject non-matching token');
  assert.equal(SiteSearch._test.MAX_PINS, 6);
  assert.equal(SiteSearch._test.MAX_RECENT, 5);
}

// 7. R24：排程提醒純邏輯與 .ics 行事曆輸出驗證
function assertScheduleAlertsAndIcs(ctx) {
  const tbSandbox = {
    TextEncoder,
    window: {},
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    JSON,
    SCHEDULE_CONFIG: ctx.SCHEDULE_CONFIG,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  vm.runInNewContext(read('modules/timer-board.js'), tbSandbox, { filename: 'modules/timer-board.js' });
  const h = tbSandbox.window.TimerBoardHelpers;
  for (const event of ctx.SCHEDULE_CONFIG.events) {
    const start = Date.parse(event.start), end = Date.parse(event.end);
    assert.ok(start < end && event.start.endsWith('+08:00') && event.end.endsWith('+08:00'), event.name);
    const visible = t => h.activeEvents(t).includes(event);
    assert.deepEqual([start-1,start,end-1,end].map(visible),[false,true,true,false],event.name);
  }
  assert.ok(h && typeof h.evaluateAlerts === 'function' && typeof h.buildUpcomingIcs === 'function');

  const anchorMs = Date.parse('2026-12-19T15:04:00+08:00');
  const nextPh = anchorMs + (36 * 60 + 15) * 60 * 1000;
  const triggerAt = nextPh - 10 * 60 * 1000;

  // 預設全關：不得觸發任何提醒
  const offRes = h.evaluateAlerts(triggerAt + 5000, {}, anchorMs, {});
  assert.equal(offRes.due.length, 0);
  assert.equal(offRes.nextTitlePrefix, '');

  // 開啟紫洞前 10 分鐘：90 秒視窗內應觸發
  const onPrefs = { purplePre: true, bossPre: false, barrierPre: false, useNotify: false, useSound: false, useTitle: true };
  const dueRes = h.evaluateAlerts(triggerAt + 15000, onPrefs, anchorMs, {});
  assert.equal(dueRes.due.length, 1);
  assert.equal(dueRes.due[0].kind, 'purple');
  assert.match(dueRes.nextTitlePrefix, /^\[紫洞 \d+:\d+(:\d+)?\]$/);

  // 跨分頁防重：firedMap 已有相同 key 不可重複觸發
  const dedupRes = h.evaluateAlerts(triggerAt + 15000, onPrefs, anchorMs, { [dueRes.due[0].key]: triggerAt });
  assert.equal(dedupRes.due.length, 0);

  // 睡眠喚醒防轟炸：超過 90 秒不得補發舊提醒
  const staleRes = h.evaluateAlerts(triggerAt + 91000, onPrefs, anchorMs, {});
  assert.equal(staleRes.due.length, 0);

  // 重校基準會產生新的 eventKey
  const altAnchor = anchorMs + 30 * 60 * 1000;
  const altNext = altAnchor + (36 * 60 + 15) * 60 * 1000;
  const altRes = h.evaluateAlerts(altNext - 10 * 60 * 1000 + 5000, onPrefs, altAnchor, { [dueRes.due[0].key]: triggerAt });
  assert.equal(altRes.due.length, 1);
  assert.notEqual(altRes.due[0].key, dueRes.due[0].key);

  // .ics 輸出：RFC 5545、CRLF、VALARM -PT10M、UTC Z、自訂基準與首領開關
  const icsPhOnly = h.buildUpcomingIcs({ nowMs: anchorMs, anchorMs, includeBoss: false, days: 7 });
  assert.ok(icsPhOnly.includes('\r\n'));
  assert.ok(icsPhOnly.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(icsPhOnly.endsWith('END:VCALENDAR\r\n'));
  assert.ok(icsPhOnly.includes('TRIGGER:-PT10M'));
  assert.ok(/DTSTART:\d{8}T\d{6}Z/.test(icsPhOnly));
  assert.ok(!icsPhOnly.includes('UID:boss-'));
  const icsWithBoss = h.buildUpcomingIcs({ nowMs: anchorMs, anchorMs, includeBoss: true, days: 3 });
  assert.ok(icsWithBoss.includes('UID:ph-') && icsWithBoss.includes('UID:boss-'));
  const yearEnd = h.buildUpcomingIcs({ nowMs: Date.parse('2026-12-31T23:59:00+08:00'), anchorMs: Date.parse('2027-01-01T01:00:00+08:00'), includeBoss:true, days:1 });
  assert.ok(yearEnd.includes('DTSTART:20270101T040000Z'));
  assert.equal(yearEnd.match(/UID:boss-/g).length,4);
  assert.ok(yearEnd.split('\r\n').every(line=>Buffer.byteLength(line)<=75),'ICS lines exceed 75 octets');
  assert.ok(yearEnd.replace(/\r\n /g,'').includes('不扣藍／紅洞次數。'));
}

// 8. R25：短碼 #b=1. 全 158 組流派往復、白名單過濾與負向攔截
function assertShortCodeCodec(ctx, jobs) {
  const src = read('modules/build-checker.js');
  const mStart = src.indexOf('  function getPublicParamWhitelist()');
  const mEnd = src.indexOf('  return {\n    init,');
  assert.ok(mStart > 0 && mEnd > mStart, 'Could not locate R25 short-code functions in build-checker.js');
  const codecCode = `
    const conditions = { dawn: [], rock: [], cmd: [], down: [], hit: [] };
    const starDefaults = { old:'giant', oldAtk:'20', oldDmg:'0', gain:'', def6:'', def8:'', guardType6:'未指定', guardType8:'未指定', guard6:'306', guard8:'401', powerType6:'未指定', powerType8:'未指定', power6:'204', power8:'268' };
    const allJobs = ${JSON.stringify(jobs)};
    ${src.slice(mStart, mEnd)}
    return { encodeShortCode, decodeShortCode };
  `;
  const { encodeShortCode, decodeShortCode } = vm.runInNewContext(`(()=>{${codecCode}})()`, {
    URLSearchParams,
    Set,
    String,
    Uint8Array,
    TextEncoder,
    TextDecoder,
    btoa,
    atob,
    decodeURIComponent,
    window: { RuneCenter: { normalizeJobNames: j => j } },
  });

  const keys = Object.keys(ctx.runeInfo);
  const w = keys.find(k => ctx.runeInfo[k].slot === '武器');
  const e = keys.find(k => ctx.runeInfo[k].slot === '徽章');
  const arms = keys.filter(k => ctx.runeInfo[k].slot === '防具').slice(0, 5);
  let totalRaw = 0;
  let totalShort = 0;
  let count = 0;
  for (const job of jobs) {
    for (const stage of ['early', 'late']) {
      for (const b of ctx.ClassBuilds.list(job, stage)) {
        const p = new URLSearchParams({ tab: 'runes', mode: 'builder', job, build: b.id, w, e, acc: b.keys.join(','), arm: arms.join(',') });
        if (stage === 'late') p.set('stage', 'late');
        const raw = p.toString();
        const code = encodeShortCode(p);
        assert.ok(code.startsWith('1.'));
        const dec = decodeShortCode(code);
        assert.equal(dec.ok, true, `Short-code decode failed for ${job}/${stage}/${b.id}: ${dec.reason}`);
        assert.equal(dec.params.get('job'), job);
        assert.equal(dec.params.get('w'), w);
        assert.equal(dec.params.get('e'), e);
        assert.equal(dec.params.get('acc'), b.keys.join(','));
        assert.equal(dec.params.get('arm'), arms.join(','));
        totalRaw += raw.length;
        totalShort += 2 + code.length; // b=1.xxx
        count++;
      }
    }
  }
  const avgSavingPct = Math.round((1 - totalShort / totalRaw) * 100);
  assert.ok(avgSavingPct >= 40, `Expected >=40% hash reduction, got ${avgSavingPct}%`);

  // 含 + / % / 比較參數，且嚴格排除私人欄位
  const cmp = new URLSearchParams({
    tab: 'runes', mode: 'builder', job: '暗黑術士',
    w: '검무', e: '아득한 빛', acc: '사제장,타락,결박', arm: '밤+,저무는 달,땅울림,주문매듭,분쇄',
    cross: '1', autoLine: '1', time: '0-120', ref: '땅울림', alt: '저무는 달', down: '25%', hit: '10%',
    prName: '私密角色', note: '私密備註', panel: '99999', reserve: 'secret',
  });
  const cmpCode = encodeShortCode(cmp);
  const cmpDec = decodeShortCode(cmpCode);
  assert.equal(cmpDec.ok, true);
  assert.equal(cmpDec.params.get('arm'), '밤+,저무는 달,땅울림,주문매듭,분쇄');
  assert.equal(cmpDec.params.get('down'), '25%');
  assert.equal(cmpDec.params.get('prName'), null);
  assert.equal(cmpDec.params.get('note'), null);
  assert.equal(cmpDec.params.get('panel'), null);
  assert.equal(cmpDec.params.get('reserve'), null);

  // 負向攔截
  for (const bad of ['', '2.abc', '1.bad!@#', '1.@@@@', '1.' + 'A'.repeat(2100), '1.' + Buffer.from('unknown=1').toString('base64url'), '1.' + Buffer.from('job=不存在職業').toString('base64url')]) {
    assert.equal(decodeShortCode(bad).ok, false, `Bad short code should fail: ${bad.slice(0, 24)}`);
  }
  return { count, avgSavingPct };
}

// 9. R26：兩份存檔差異比較純邏輯、最多 5 筆歷史上限與 QuotaExceeded 不阻斷主存檔
function assertR26CompareAndHistory(ctx, jobs) {
  const baseVals = makeSampleValues(ctx);
  const wKeys = Object.keys(ctx.runeInfo).filter(k => ctx.runeInfo[k].slot === '武器');
  const a = {
    name: '甲',
    values: { ...baseVals, cp: '50000', notes0: '舊詞條' },
    reserve: ctx.RuneReserve.blank(),
    time: 1700000000000,
    params: `mode=builder&job=魔法師&w=${wKeys[0]}&acc=,,&arm=,,,,`,
  };
  const b = {
    name: '乙',
    values: { ...baseVals, cp: '52500', notes0: '新詞條' },
    reserve: { ...ctx.RuneReserve.blank(), items: [{ key: wKeys[1], kind: 'physical', pos: -1 }] },
    time: 1700000001000,
    params: `mode=builder&job=暗黑術士&stage=late&w=${wKeys[1]}&acc=,,&arm=,,,,`,
  };

  const h = createLocalBuildsHarness(ctx, jobs, [
    ['mabinogi-mobile-rune-guide:profiles:v1', JSON.stringify({ version: 2, records: [a] })],
  ]);
  const { computeRecordDiff, historyKey, MAX_HISTORY } = h.api._test;
  assert.equal(MAX_HISTORY, 5);
  const sameDiff = computeRecordDiff(a, { ...a, name: '甲副本' });
  assert.equal(sameDiff.identical, true);
  assert.equal(sameDiff.rows.length, 0);

  const d = computeRecordDiff(a, b);
  assert.equal(d.identical, false);
  const labels = d.rows.map(r => r.label);
  assert.ok(labels.includes('職業'));
  assert.ok(labels.includes('賽季階段'));
  assert.ok(labels.includes('武器'));
  assert.ok(labels.includes('戰鬥力'));
  assert.equal(d.rows.find(r => r.label === '戰鬥力').delta, '+2500');
  assert.ok(labels.includes('武器・符文／刻印詞條'));
  assert.ok(labels.includes('備用符文庫'));
  // 不得包含相同的空白欄位
  assert.ok(!labels.includes('徽章'));

  // 模擬連續刪除 7 次：historyKey 上限必須為 5
  for (let i = 0; i < 7; i++) {
    const rec = { ...a, name: '歷史' + i, values: { ...baseVals, cp: String(50000 + i * 100) } };
    const hh = createLocalBuildsHarness(ctx, jobs, [
      ['mabinogi-mobile-rune-guide:profiles:v1', JSON.stringify({ version: 2, records: [rec] })],
      [historyKey, h.store.get(historyKey) || JSON.stringify({ version: 1, entries: [] })],
    ]);
    hh.nodes.get('pr-list').value = rec.name;
    hh.nodes.get('pr-delete').onclick();
    h.store.set(historyKey, hh.store.get(historyKey));
  }
  const histObj = JSON.parse(h.store.get(historyKey));
  assert.equal(histObj.entries.length, 5, 'History must cap at 5 entries');
  assert.equal(histObj.entries[0].record.name, '歷史6');

  // QuotaExceeded 於 historyKey 時，不得阻斷主存檔刪除／更新
  const hQuota = createLocalBuildsHarness(ctx, jobs, [
    ['mabinogi-mobile-rune-guide:profiles:v1', JSON.stringify({ version: 2, records: [a] })],
  ]);
  const origSet = hQuota.localStorage.setItem;
  hQuota.localStorage.setItem = (k, v) => {
    if (k === historyKey) throw new DOMException('quota', 'QuotaExceededError');
    return origSet(k, v);
  };
  hQuota.nodes.get('pr-list').value = '甲';
  hQuota.nodes.get('pr-delete').onclick();
  assert.equal(JSON.parse(hQuota.store.get('mabinogi-mobile-rune-guide:profiles:v1')).records.length, 0, 'History quota error must not block primary save');
}

// 10. R27：確認 GitHub Actions CI 工作流與 DATA_SCHEMA.md 存在且一致
function assertR27CiAndSchema() {
  const wf = read('.github/workflows/validate-data.yml');
  assert.ok(wf.includes('node tests/public-compat.cjs'), 'CI workflow must run node tests/public-compat.cjs');
  assert.ok(wf.includes('actions/checkout@'), 'CI workflow must checkout repo');
  const schema = read('DATA_SCHEMA.md');
  assert.ok(schema.includes('runes.js') && schema.includes('LocalBuilds') && schema.includes('node tests/public-compat.cjs'));
}

// 11. R28：PWA manifest、sw.js 版本一致性、全資產覆蓋與無條件 skipWaiting 防呆
function assertR28PwaIntegrity(htmlText, expectedVersion, swTextOverride = null) {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.ok(manifest.name && manifest.start_url === './' && manifest.scope === './' && manifest.display === 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), `Missing manifest icon: ${icon.src}`);
  }

  const swText = swTextOverride === null ? read('sw.js') : swTextOverride;
  assert.ok(swText.includes("const CACHE_PREFIX = 'mabi-guide-v-'"), 'sw.js CACHE_PREFIX mismatch');
  const mVer = swText.match(/const APP_VERSION = '(\d{8}-\d{2})'/);
  assert.ok(mVer && mVer[1] === expectedVersion, `sw.js APP_VERSION (${mVer?.[1]}) != HTML version (${expectedVersion})`);
  assert.ok(htmlText.includes(`const APP_VERSION = '${expectedVersion}'`), 'index.html inline APP_VERSION mismatch');

  // install handler 內不得無條件 skipWaiting
  const installMatch = swText.match(/addEventListener\('install'[\s\S]*?\n\}\);/);
  assert.ok(installMatch && !installMatch[0].includes('skipWaiting('), 'install event must NOT call skipWaiting() unconditionally');

  // index.html 內所有 26 個版號化 JS/CSS 都必須出現在 sw.js
  const versioned = [...htmlText.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=/g)].map(m => m[1]);
  assert.equal(versioned.length, 26);
  for (const asset of versioned) {
    assert.ok(swText.includes(`'${asset}'`), `sw.js missing versioned asset: ${asset}`);
  }
}

(async () => {
  const ctx = loadDataContext();
  const htmlText = read('index.html');
  const assetInfo = assertAssetVersionsConsistent(htmlText);
  assertCrossFileDataIntegrity(ctx);
  const center = assertLegacyHashesAndNormalization(ctx);
  await assertLocalBuildsCompat(ctx, center.allJobs);
  assertNegativeMutationsCaught(ctx, htmlText);
  assertSiteSearchLogic(ctx, center);
  assertScheduleAlertsAndIcs(ctx);
  const r25 = assertShortCodeCodec(ctx, center.allJobs);
  assertR26CompareAndHistory(ctx, center.allJobs);
  assertR27CiAndSchema();
  assertR28PwaIntegrity(htmlText, assetInfo.version);
  // 第 4 個負向突變：sw.js 版號不一致必須被攔截
  assert.throws(
    () => assertR28PwaIntegrity(htmlText, assetInfo.version, read('sw.js').replace(assetInfo.version, '19990101-99')),
    /APP_VERSION/
  );
  console.log(`R20/R23/R24/R25/R26/R27/R28 public-compat PASSED (version=${assetInfo.version}, versionedAssets=${assetInfo.count}, negativeMutations=4/4 caught, r25Profiles=${r25.count}, r25AvgSaving=${r25.avgSavingPct}%)`);
})().catch(err => {
  console.error('R20 public-compat FAILED:', err);
  process.exitCode = 1;
});
