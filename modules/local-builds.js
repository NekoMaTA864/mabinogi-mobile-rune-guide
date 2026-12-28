// 角色資料只存本機。以同一資料結構檢查本機及備份，避免損壞時覆蓋舊檔。
window.LocalBuilds = (() => {
  const storageKey = 'mabinogi-mobile-rune-guide:profiles:v1';
  const metaKey = 'mabinogi-mobile-rune-guide:profiles-meta:v1';
  const undoKey = 'mabinogi-mobile-rune-guide:profiles-undo:v1';
  const MAX_RECORDS = 100;
  const MAX_BYTES = 4 * 1024 * 1024;
  const BACKUP_WARN_DAYS = 7;
  const BACKUP_WARN_DIRTY = 5;
  const parts = ['武器','徽章','飾品 1','飾品 2','飾品 3','頭盔','上衣','下著','手套','鞋子'];
  const profileFields = [['cp','戰鬥力',9999999],...ArmorStats.fields.slice(0,13)];
  const itemFields = [['stars','星級',10],['level','強化',99],['notes','符文／刻印詞條',0]];
  const $ = id => document.getElementById('pr-'+id);
  const tell = text => { $('status').textContent=text; };
  const plain = v=>v && typeof v==='object' && !Array.isArray(v);
  function check(ok) { if (!ok) throw Error('格式或版本不符，原存檔未更動。'); }

  // 同步、零依賴的 32-bit 雙雜湊指紋（只用於偵測跨分頁是否更動主存檔）
  function hashRaw(raw) {
    const s = raw === null || raw === undefined ? '__NULL__' : String(raw);
    let h1 = 0x811c9dc5, h2 = 0x9e3779b1;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + ':' + s.length;
  }

  function formatTime(ts) {
    return ts ? new Date(ts).toLocaleString('zh-TW') : '尚未';
  }

  function canonicalJson(v) {
    if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']';
    if (plain(v)) {
      const keys = Object.keys(v).sort();
      return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}';
    }
    return JSON.stringify(v);
  }

  function extractSlotMap(paramsStr) {
    const q = new URLSearchParams(paramsStr);
    const out = { job: q.get('job') || '', slots: [] };
    for (const [k, count] of [['w',1],['e',1],['acc',3],['arm',5]]) {
      const arr = (q.get(k) || '').split(',');
      for (let i = 0; i < count; i++) out.slots.push(arr[i] || '');
    }
    return out;
  }

  function sameContent(a, b) {
    return a.params === b.params
      && canonicalJson(a.values) === canonicalJson(b.values)
      && canonicalJson(a.reserve) === canonicalJson(b.reserve);
  }

  function describeDiff(existing, incoming) {
    const partsOut = [];
    const oldS = extractSlotMap(existing.params);
    const newS = extractSlotMap(incoming.params);
    if (oldS.job !== newS.job) partsOut.push(`職業 ${oldS.job} → ${newS.job}`);
    let slotDiff = 0;
    for (let i = 0; i < 10; i++) if (oldS.slots[i] !== newS.slots[i]) slotDiff++;
    if (slotDiff) partsOut.push(`10 格符文變更 ${slotDiff} 格`);
    let valDiff = 0;
    for (const k of new Set([...Object.keys(existing.values), ...Object.keys(incoming.values)])) {
      if (existing.values[k] !== incoming.values[k]) valDiff++;
    }
    if (valDiff) partsOut.push(`面板／部位備註變更 ${valDiff} 欄`);
    const oldRes = (existing.reserve && existing.reserve.items) ? existing.reserve.items.length : 0;
    const newRes = (incoming.reserve && incoming.reserve.items) ? incoming.reserve.items.length : 0;
    if (oldRes !== newRes) partsOut.push(`備用庫 ${oldRes} → ${newRes} 筆`);
    else if (canonicalJson(existing.reserve) !== canonicalJson(incoming.reserve)) partsOut.push('備用庫設定異動');
    if (!partsOut.length && existing.params !== incoming.params) partsOut.push('比較器參數異動');
    return partsOut.join(' · ') || '內容相同';
  }

  function uniqueCopyName(baseName, usedSet) {
    let i = 2;
    let candidate;
    do {
      const suffix = ' (' + (i++) + ')';
      candidate = baseName.slice(0, 36 - suffix.length) + suffix;
    } while (usedSet.has(candidate));
    return candidate;
  }

  function safeFilename(name) {
    return String(name).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 30) || 'build';
  }

  function init(app, jobs, snapshot, apply, reserve) {
    const fields = new Map();
    function field(parent,id,label,max) {
      const wrap=app.el('label','',label);
      const input=app.el('input','num-input');
      input.id='pr-'+id;
      if (max) Object.assign(input,{type:'number',min:0,max,step:id.startsWith('crit')?'any':1,inputMode:'decimal'});
      else Object.assign(input,{maxLength:100,placeholder:'選填'});
      fields.set(id,input);
      wrap.append(input);
      parent.append(wrap);
    }
    for(const args of profileFields) field($('panel'),...args);
    parts.forEach((part,i)=>{
      const row=app.el('div','pr-item');
      row.append(app.el('strong','',part));
      for (const [key,title,max] of itemFields) field(row,key+i,title,max);
      $('gear').append(row);
    });

    function validate(data) {
      check(plain(data) && [1,2].includes(data.version) && Array.isArray(data.records) && data.records.length<=MAX_RECORDS);
      const names=new Set();
      for(const r of data.records) {
        check(plain(r) && typeof r.name==='string' && r.name.trim()===r.name && r.name.length>0 && r.name.length<=36 && !names.has(r.name));
        names.add(r.name);
        if (data.version===1) r.reserve=RuneReserve.blank();
        check(RuneReserve.validate(r.reserve));
        check(Number.isSafeInteger(r.time) && r.time>0 && r.time<8640000000000000 && plain(r.values));
        check(Object.keys(r.values).length===fields.size);
        for(const [id,input] of fields) {
          const raw=r.values[id];
          check(typeof raw==='string' && raw.length<=100);
          if(input.type==='number' && raw!=='') {
            const probe=input.cloneNode();
            probe.value=raw;
            check(probe.value!=='' && probe.validity.valid);
          }
        }
        check(typeof r.params==='string' && r.params.length<8192);
        const q=new URLSearchParams(r.params);
        const job=q.get('job');
        check(jobs.includes(job) && q.get('mode')==='builder' && (!q.has('stage')||q.get('stage')==='late'));
        for(const [key,slot,count] of [['w','武器',1],['e','徽章',1],['acc','飾品',3],['arm','防具',5]]) {
          if (!q.has(key)) continue;
          const entries=q.get(key).split(',');
          check(entries.length===count && entries.every(k=>!k || (Object.hasOwn(runeInfo,k) && runeInfo[k].slot===slot && (key!=='acc'||runeInfo[k].job===job))));
        }
      }
      return data.records;
    }

    function readMeta() {
      const def = { version: 1, lastExportAt: null, lastVerifiedAt: null, dirtyCount: 0, lastMutatedAt: null };
      try {
        const raw = localStorage.getItem(metaKey);
        if (!raw) return def;
        const m = JSON.parse(raw);
        if (!plain(m) || m.version !== 1) return def;
        return {
          version: 1,
          lastExportAt: Number.isSafeInteger(m.lastExportAt) && m.lastExportAt > 0 ? m.lastExportAt : null,
          lastVerifiedAt: Number.isSafeInteger(m.lastVerifiedAt) && m.lastVerifiedAt > 0 ? m.lastVerifiedAt : null,
          dirtyCount: Number.isSafeInteger(m.dirtyCount) && m.dirtyCount >= 0 ? m.dirtyCount : 0,
          lastMutatedAt: Number.isSafeInteger(m.lastMutatedAt) && m.lastMutatedAt > 0 ? m.lastMutatedAt : null,
        };
      } catch {
        return def;
      }
    }

    function writeMeta(next) {
      try { localStorage.setItem(metaKey, JSON.stringify(next)); } catch {}
    }

    function readUndo() {
      try {
        const raw = localStorage.getItem(undoKey);
        if (!raw) return null;
        const u = JSON.parse(raw);
        if (!plain(u) || u.version !== 1 || !['delete','update','import'].includes(u.action)) return null;
        if (typeof u.expectedRawHash !== 'string' || !Array.isArray(u.prevOrder) || !Array.isArray(u.affected) || !Array.isArray(u.addedNames)) return null;
        return u;
      } catch {
        return null;
      }
    }

    function clearUndo() {
      try { localStorage.removeItem(undoKey); } catch {}
    }

    function saveUndoSnapshot(payload) {
      try {
        localStorage.setItem(undoKey, JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    }

    let records=[], last=null;
    let meta = readMeta();
    let pendingImport = null;

    function updateBackupUI() {
      const hasRecords = records.length > 0;
      const overdue = meta.dirtyCount > 0 && meta.lastExportAt !== null
        && (Date.now() - meta.lastExportAt) >= BACKUP_WARN_DAYS * 86400000;
      const shouldWarn = hasRecords && (meta.lastExportAt === null || meta.dirtyCount >= BACKUP_WARN_DIRTY || overdue);
      const dot = $('backup-dot');
      if (dot) dot.hidden = !shouldWarn;
      const metaEl = $('backup-meta');
      if (metaEl) {
        if (!hasRecords) {
          metaEl.textContent = '目前尚無已保存存檔。';
        } else {
          const exportTxt = meta.lastExportAt ? `上次匯出：${formatTime(meta.lastExportAt)}` : '尚未匯出過全部備份';
          const verifyTxt = meta.lastVerifiedAt ? `｜上次驗證備份：${formatTime(meta.lastVerifiedAt)}` : '｜尚未驗證備份檔';
          const dirtyTxt = meta.dirtyCount > 0 ? `｜未匯出異動：${meta.dirtyCount} 次` : '｜已與上次匯出同步';
          metaEl.textContent = exportTxt + verifyTxt + dirtyTxt + (shouldWarn ? '（建議立即匯出備份）' : '');
        }
      }
      const undoBar = $('undo-bar');
      const undoLabel = $('undo-label');
      const undoBtn = $('undo');
      if (undoBar && undoLabel && undoBtn) {
        const u = readUndo();
        const show = Boolean(u && u.expectedRawHash === hashRaw(last));
        undoBar.hidden = !show;
        if (show) undoLabel.textContent = `可復原：${u.label}`;
      }
    }

    function refresh(name='') {
      const list=$('list');
      list.replaceChildren(new Option(records.length?'選擇存檔（'+records.length+'）':'尚無存檔',''));
      for(const r of records) list.add(new Option(r.name+' · '+new URLSearchParams(r.params).get('job'),r.name));
      list.value=name;
      list.onchange();
      updateBackupUI();
    }
    function selected() { return records.find(r=>r.name===$('list').value); }
    $('list').onchange=()=>{
      const chosen=selected();
      for (const key of ['delete','update','load','export-one']) {
        const btn = $(key);
        if (btn) btn.disabled=!chosen;
      }
      tell(chosen?'所選存檔更新於 '+new Date(chosen.time).toLocaleString('zh-TW')+'，按讀取才會套用。':'');
    };

    function persist(next, name, message, opts = {}) {
      if(next.length>MAX_RECORDS) { tell('最多保存 100 份，請先匯出整理。'); return false; }
      const data={version:2,records:next};
      validate(data);
      const currentRaw = localStorage.getItem(storageKey);
      if (currentRaw!==last) throw Error('其他分頁已變更存檔，請重新整理後再操作。');
      const raw=JSON.stringify(data);
      if(new Blob([JSON.stringify(data,null,2)]).size>MAX_BYTES) { tell('超過 4 MB 備份上限，請精簡資料後再儲存。'); return false; }
      localStorage.setItem(storageKey,raw);
      last=raw;
      records=next;

      // 更新備份中繼資料（另存鍵，不污染主存檔）
      if (opts.markDirty !== false) {
        meta = {
          ...meta,
          dirtyCount: meta.dirtyCount + 1,
          lastMutatedAt: Date.now(),
        };
        writeMeta(meta);
      }

      // 儲存或清除單步 Undo 快照
      let finalMsg = message;
      if (opts.undo) {
        const undoPayload = { ...opts.undo, version: 1, at: Date.now(), expectedRawHash: hashRaw(raw) };
        const ok = saveUndoSnapshot(undoPayload);
        if (!ok) finalMsg += '（但空間不足未能保留復原點）';
      } else if (opts.clearUndo) {
        clearUndo();
      }

      refresh(name);
      tell(finalMsg);
      if (app.showToast && opts.toast) app.showToast(finalMsg);
      return true;
    }

    function guard(fn) {
      return async ()=>{try{await fn();}catch(e){tell(e instanceof DOMException?'瀏覽器無法存取資料，請檢查儲存權限和空間。':e.message);}};
    }

    function downloadJson(obj, filename) {
      const raw=JSON.stringify(obj,null,2);
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const link=app.el('a','');
      link.href=url;
      link.download=filename;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    }

    function save(update) {
      const name=$('name').value.trim();
      const current=update?selected():null;
      if (update && reserve.trial()) return tell('試換期間請另存副本，或撤回後再更新原檔。');
      if (!reserve.ready()) return tell('請先修正換裝試算的數值。');
      if (!name) return tell('請先輸入角色或配裝名稱。');
      if (records.some(r=>r!==current && r.name===name)) return tell('名稱已存在，請改名或使用更新所選。');
      const values={};
      for(const [id,input] of fields) {
        if (!input.validity.valid) {
          input.closest('details').open=true;
          input.reportValidity();
          return tell('請修正角色資料。');
        }
        values[id]=input.value;
      }
      const params=snapshot();
      if (!params) return tell('請先修正比較器資料或收合比較器。');
      const record={name,values,reserve:reserve.save(),time:Date.now(),params:params.toString()};
      if(current && !confirm('以目前試配覆寫「'+current.name+'」並存為「'+name+'」？')) return;
      const undoInfo = current ? {
        action: 'update',
        label: `更新「${current.name}」`,
        prevOrder: records.map(r => r.name),
        affected: [JSON.parse(JSON.stringify(current))],
        addedNames: name !== current.name ? [name] : [],
      } : null;
      persist(
        [record,...records.filter(r=>r!==current)],
        name,
        '已保存「'+name+'」。',
        { undo: undoInfo, clearUndo: !undoInfo, toast: Boolean(undoInfo) }
      );
    }

    $('new').onclick=guard(()=>save(false));
    $('update').onclick=guard(()=>save(true));
    $('load').onclick=guard(()=>{
      const r=selected();
      if (!confirm('讀取「'+r.name+'」會取代畫面上的試配及未儲存資料，繼續嗎？')) return;
      window.RuneCenter.applyHashParams(new URLSearchParams(r.params));
      app.syncHash();
      $('name').value=r.name;
      for(const [id,input] of fields) input.value=r.values[id];
      reserve.load(r.reserve);
      tell('已讀取「'+r.name+'」。');
    });
    $('fresh').onclick=()=>{
      if(!confirm('清空名稱、面板、部位備註與備用庫草稿？保留試配與已存檔案。')) return;
      $('name').value='';
      reserve.load();
      for(const input of fields.values()) input.value='';
      refresh();
    };
    $('delete').onclick=guard(()=>{
      const r=selected();
      if(!confirm('確定刪除「'+r.name+'」？')) return;
      const undoInfo = {
        action: 'delete',
        label: `刪除「${r.name}」`,
        prevOrder: records.map(x => x.name),
        affected: [JSON.parse(JSON.stringify(r))],
        addedNames: [],
      };
      persist(records.filter(x=>x!==r),'','存檔已刪除，畫面資料仍保留。',{ undo: undoInfo, toast: true });
    });

    const undoBtn = $('undo');
    if (undoBtn) {
      undoBtn.onclick = guard(() => {
        const u = readUndo();
        if (!u) return tell('目前沒有可復原的變更。');
        const currentRaw = localStorage.getItem(storageKey);
        if (hashRaw(currentRaw) !== u.expectedRawHash) {
          clearUndo();
          updateBackupUI();
          return tell('其他分頁已變更存檔，為避免覆蓋新資料已取消復原。');
        }
        const byName = new Map(records.map(r => [r.name, r]));
        for (const n of u.addedNames) byName.delete(n);
        for (const oldRec of u.affected) byName.set(oldRec.name, oldRec);
        const restored = [];
        for (const n of u.prevOrder) {
          if (byName.has(n)) { restored.push(byName.get(n)); byName.delete(n); }
        }
        for (const extra of byName.values()) restored.push(extra);
        validate({ version: 2, records: restored });
        persist(restored, restored[0]?.name || '', `已復原：${u.label}。`, { clearUndo: true, toast: true });
      });
    }

    $('apply').onclick=()=>{
      const stats=profileFields.slice(1).map(([id])=>[id,fields.get(id)]);
      if(stats.some(([,i])=>!i.validity.valid)||!stats.some(([,i])=>i.value)) return tell('請先填寫有效面板數值。');
      apply(stats);
      tell('已帶入比較器，請確認詞條種類與適用比例。');
    };

    $('export').onclick=guard(()=>{
      if (!records.length) return tell('目前沒有已存檔案。');
      downloadJson({version:2,records}, 'mabi-builds-'+new Date().toISOString().slice(0,10)+'.json');
      meta = { ...meta, lastExportAt: Date.now(), dirtyCount: 0 };
      writeMeta(meta);
      updateBackupUI();
      tell('已產生 '+records.length+' 份配裝的備份檔，可再用「驗證備份檔」確認可讀。');
    });

    const exportOneBtn = $('export-one');
    if (exportOneBtn) {
      exportOneBtn.onclick = guard(() => {
        const chosen = selected();
        if (!chosen) return tell('請先選取一份存檔。');
        downloadJson({ version: 2, records: [chosen] }, `mabi-build-${safeFilename(chosen.name)}-${new Date().toISOString().slice(0,10)}.json`);
        tell(`已產生單角備份檔「${chosen.name}」。`);
      });
    }

    const verifyBtn = $('verify-backup');
    const verifyFile = $('verify-file');
    if (verifyBtn && verifyFile) {
      verifyBtn.onclick = () => verifyFile.click();
      verifyFile.onchange = guard(async () => {
        const file = verifyFile.files[0];
        verifyFile.value = '';
        if (!file) return;
        if (file.size > MAX_BYTES) return tell('備份檔超過 4 MB，驗證失敗。');
        let incoming;
        try { incoming = validate(JSON.parse(await file.text())); }
        catch { return tell('備份檔格式、內容或版本有誤，驗證失敗。'); }
        const localByName = new Map(records.map(r => [r.name, r]));
        const inNames = new Set(incoming.map(r => r.name));
        let same = 0, diff = 0, onlyFile = 0;
        for (const r of incoming) {
          const cur = localByName.get(r.name);
          if (!cur) onlyFile++;
          else if (sameContent(cur, r)) same++;
          else diff++;
        }
        const onlyLocal = records.filter(r => !inNames.has(r.name)).length;
        meta = { ...meta, lastVerifiedAt: Date.now() };
        writeMeta(meta);
        updateBackupUI();
        tell(`備份驗證通過（${incoming.length} 份）：相同 ${same}、差異 ${diff}、僅備份有 ${onlyFile}、僅本機有 ${onlyLocal}。`);
      });
    }

    // 匯入 Diff 預覽 Dialog
    const dialog = $('diff-dialog');
    const diffSummary = $('diff-summary');
    const diffList = $('diff-list');
    const diffCancel = $('diff-cancel');
    const diffApply = $('diff-apply');

    function computeMergedPreview(planItems) {
      const used = new Set(records.map(r => r.name));
      const overwriteMap = new Map();
      const addedList = [];
      let skipCount = 0, addCount = 0, copyCount = 0, overwriteCount = 0;
      const overwrittenOriginals = [];
      const addedNames = [];

      for (const item of planItems) {
        const act = item.action;
        if (act === 'skip') { skipCount++; continue; }
        if (act === 'overwrite' && item.existing) {
          overwriteCount++;
          overwriteMap.set(item.existing.name, JSON.parse(JSON.stringify(item.incoming)));
          overwrittenOriginals.push(JSON.parse(JSON.stringify(item.existing)));
        } else if (act === 'copy') {
          copyCount++;
          const newName = uniqueCopyName(item.incoming.name, used);
          used.add(newName);
          addedNames.push(newName);
          addedList.push({ ...JSON.parse(JSON.stringify(item.incoming)), name: newName });
        } else if (act === 'add') {
          if (used.has(item.incoming.name)) {
            copyCount++;
            const newName = uniqueCopyName(item.incoming.name, used);
            used.add(newName);
            addedNames.push(newName);
            addedList.push({ ...JSON.parse(JSON.stringify(item.incoming)), name: newName });
          } else {
            addCount++;
            used.add(item.incoming.name);
            addedNames.push(item.incoming.name);
            addedList.push(JSON.parse(JSON.stringify(item.incoming)));
          }
        }
      }

      const nextRecords = [...addedList, ...records.map(r => overwriteMap.get(r.name) || r)];
      const estBytes = new Blob([JSON.stringify({ version: 2, records: nextRecords }, null, 2)]).size;
      const activeOps = addCount + copyCount + overwriteCount;
      return {
        nextRecords, estBytes, activeOps,
        skipCount, addCount, copyCount, overwriteCount,
        overwrittenOriginals, addedNames,
      };
    }

    function updateDiffSummary() {
      if (!pendingImport) return;
      const m = computeMergedPreview(pendingImport);
      const overCount = m.nextRecords.length > MAX_RECORDS;
      const overBytes = m.estBytes > MAX_BYTES;
      let msg = `新增 ${m.addCount}、另存副本 ${m.copyCount}、覆蓋 ${m.overwriteCount}、略過 ${m.skipCount}｜套用後共 ${m.nextRecords.length}/${MAX_RECORDS} 份（約 ${(m.estBytes/1024).toFixed(1)} KB）`;
      if (overCount) msg += '｜超過 100 份上限，請略過部分項目';
      else if (overBytes) msg += '｜超過 4 MB 上限，請略過部分項目';
      else if (!m.activeOps) msg += '｜目前全部皆選擇略過';
      diffSummary.textContent = msg;
      diffApply.disabled = overCount || overBytes || !m.activeOps;
    }

    function closeDiff(cancelled) {
      pendingImport = null;
      if (dialog && dialog.open && dialog.close) dialog.close();
      else if (dialog) dialog.open = false;
      if (cancelled) tell('已取消匯入。');
    }

    if (diffCancel) diffCancel.onclick = () => closeDiff(true);
    if (dialog && dialog.addEventListener) {
      dialog.addEventListener('cancel', e => {
        e.preventDefault();
        closeDiff(true);
      });
    }
    if (diffApply) {
      diffApply.onclick = guard(() => {
        if (!pendingImport) return;
        const m = computeMergedPreview(pendingImport);
        if (m.nextRecords.length > MAX_RECORDS || m.estBytes > MAX_BYTES || !m.activeOps) return;
        const prevOrder = records.map(r => r.name);
        const undoInfo = {
          action: 'import',
          label: `匯入（+${m.addCount + m.copyCount} / 覆蓋 ${m.overwriteCount}）`,
          prevOrder,
          affected: m.overwrittenOriginals,
          addedNames: m.addedNames,
        };
        const msg = `已匯入：新增 ${m.addCount}、副本 ${m.copyCount}、覆蓋 ${m.overwriteCount}、略過 ${m.skipCount}。`;
        closeDiff(false);
        persist(m.nextRecords, '', msg, { undo: undoInfo, toast: true });
      });
    }

    $('import').onclick=()=>$('file').click();
    $('file').onchange=guard(async()=>{
      const file=$('file').files[0];
      $('file').value='';
      if(!file) return;
      if(file.size>MAX_BYTES) return tell('檔案超過 4 MB，未匯入。');
      let incoming;
      try { incoming=validate(JSON.parse(await file.text())); }
      catch { return tell('備份格式、內容或版本有誤，未匯入。'); }
      if(!incoming.length) return tell('備份為空，未匯入。');

      const localByName = new Map(records.map(r => [r.name, r]));
      pendingImport = incoming.map(inc => {
        const existing = localByName.get(inc.name) || null;
        let kind = 'new', defaultAction = 'add', detail = '';
        const job = new URLSearchParams(inc.params).get('job') || '';
        if (!existing) {
          detail = `${job}｜新存檔`;
        } else if (sameContent(existing, inc)) {
          kind = 'same';
          defaultAction = 'skip';
          detail = `${job}｜與本機同名存檔完全相同`;
        } else {
          kind = 'conflict';
          defaultAction = 'copy';
          detail = describeDiff(existing, inc);
        }
        return { incoming: inc, existing, kind, detail, action: defaultAction };
      });

      diffList.replaceChildren();
      for (const item of pendingImport) {
        const row = app.el('div', 'pr-diff-item');
        const main = app.el('div', 'pr-diff-main');
        const head = app.el('div', 'pr-diff-head');
        const badgeText = item.kind === 'new' ? '新增' : item.kind === 'same' ? '相同' : '同名異動';
        const badgeCls = 'pr-diff-badge' + (item.kind === 'new' ? ' is-new' : item.kind === 'conflict' ? ' is-conflict' : '');
        head.append(app.el('strong', '', item.incoming.name), app.el('span', badgeCls, badgeText));
        main.append(head, app.el('div', 'pr-diff-detail', item.detail));

        const sel = app.el('select', 'tool-select');
        sel.setAttribute('aria-label', `${item.incoming.name} 的匯入方式`);
        if (item.kind === 'new') {
          sel.add(new Option('匯入', 'add'));
          sel.add(new Option('略過', 'skip'));
        } else {
          sel.add(new Option('略過', 'skip'));
          sel.add(new Option('另存副本', 'copy'));
          sel.add(new Option('覆蓋本機', 'overwrite'));
        }
        sel.value = item.action;
        sel.onchange = () => {
          item.action = sel.value;
          updateDiffSummary();
        };
        row.append(main, sel);
        diffList.append(row);
      }

      updateDiffSummary();
      if (dialog && dialog.showModal) dialog.showModal();
      else if (dialog) dialog.open = true;
    });

    refresh();
    guard(()=>{
      const raw=localStorage.getItem(storageKey);
      if(raw!==null) {
        try { records=validate(JSON.parse(raw)); }
        catch { return tell('本機存檔格式異常，已停止寫入以保留原始資料。'); }
      }
      last=raw;
      refresh();
    })();
  }
  return {init};
})();
