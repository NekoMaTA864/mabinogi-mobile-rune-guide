// S1 的流派以職業、階段和固定 ID 識別。三槽使用原始鍵，網址不依賴排序或譯名。
const ClassBuilds = (() => {
  const cache = new Map();
  const same = (a, b) => a.length === 3 && new Set(a).size === 3 && a.every(k => b.includes(k));

  function list(job, stage) {
    const key = [job, stage].join('/');
    if (cache.has(key)) return cache.get(key);
    const guide = CLASS_GROWTH_GUIDES[job].skillSpec;
    const byName = new Map(Object.entries(runeInfo).filter(([,r]) => r.job === job).map(([k,r]) => [r.zh, k]));
    const trios = new Map(guide.runes.map(line => {
      const [name, text] = line.split('：');
      return [name, text.split('／').map(n => byName.get(n))];
    }));
    const specs = new Map(guide.specCombos.map(line => [line.split('：')[0], line]));
    const steps = new Map(guide.usage.split('\n').map(line => [line.split('｜')[0], line]));
    const rows = (stage === 'late' ? runes : runesEarly)[job][3];
    const groups = rows.map(row => [...row.matchAll(/([가-힣]+)＋([가-힣]+)＋([가-힣]+)/g)].map(m => m.slice(1)));
    const result = S1_BUILD_ROUTES[job].map(route => {
      const keys = trios.get(route.label) || route.extra;
      const tier = groups.findIndex(group => group.some(g => same(keys, g)));
      const specNames = stage === 'late' && route.lateSpecs ? route.lateSpecs : route.specs;
      const combos = specNames.map(s => specs.get(s) || s);
      const lines = route.steps.map(name => steps.get(name));
      if (route.action) lines.push(route.action);
      return {
        id: route.id, label: route.label, job, stage, keys, tier,
        names: keys.map(k => runeInfo[k].zh), combos, lines, tip: route.tip, specTip: route.specTip,
        preview: CLASS_GROWTH_GUIDES[job].status === 'kr_preview'
      };
    });
    const start = result.findIndex(b => same(b.keys, groups[0][0]));
    if (start > 0) result.unshift(...result.splice(start, 1));
    cache.set(key, result);
    return result;
  }

  function get(job, stage, id) {
    const choices = list(job, stage);
    return choices.find(b => b.id === id) || choices[0];
  }
  function matching(job, stage, keys) {
    return list(job, stage).find(b => same(keys, b.keys));
  }
  function picker(app, job, stage, selected, onChange) {
    const label = app.el('label', 'build-picker', '流派');
    const select = app.el('select', 'tool-select build-select');
    if (!selected) select.add(new Option('自訂配裝', ''));
    for (const [index,b] of list(job, stage).entries()) {
      select.add(new Option(b.label + (index === 0 ? '（預設）' : ''), b.id));
    }
    select.value = selected?.id || '';
    select.onchange = () => { if (select.value) onChange(get(job, stage, select.value)); };
    label.append(select);
    return label;
  }
  function summary(build) {
    return [build.label, build.names.join('、'), '特化 ' + build.combos.join(' ／ ')].join('｜');
  }
  function rotation(app, build) {
    const button = app.el('button', 'tool-btn build-rotation', '看實戰循環 →');
    button.type = 'button';
    button.onclick = () => {
      ClassGuide.openJob(build.job, true, 'rotation', build.stage, build.id);
      document.querySelector('#growth-panel').scrollIntoView({block: 'start'});
    };
    return button;
  }
  function tryButton(app, build) {
    const button = app.el('button', 'tool-btn build-try', '帶入三件試配 →');
    button.type = 'button';
    button.onclick = () => RuneCenter.tryBuild(build);
    return button;
  }
  return { list, get, matching, picker, summary, rotation, tryButton };
})();
