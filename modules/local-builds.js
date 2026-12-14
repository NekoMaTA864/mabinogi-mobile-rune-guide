// 角色資料只存本機。以同一資料結構檢查本機及備份，避免損壞時覆蓋舊檔。
window.LocalBuilds = (() => {
  const storageKey = 'mabinogi-mobile-rune-guide:profiles:v1';
  const parts = ['武器','徽章','飾品 1','飾品 2','飾品 3','頭盔','上衣','下著','手套','鞋子'];
  const profileFields = [['cp','戰鬥力',9999999],...ArmorStats.fields.slice(0,13)];
  const itemFields = [['stars','星級',10],['level','強化',99],['notes','符文／刻印詞條',0]];
  const $ = id => document.getElementById('pr-'+id);
  const tell = text => { $('status').textContent=text; };
  const plain = v=>v && typeof v==='object' && !Array.isArray(v);
  function check(ok) { if (!ok) throw Error('格式或版本不符，原存檔未更動。'); }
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
      check(plain(data) && [1,2].includes(data.version) && Array.isArray(data.records) && data.records.length<=100);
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
    let records=[], last=null;
    function refresh(name='') {
      const list=$('list');
      list.replaceChildren(new Option(records.length?'選擇存檔（'+records.length+'）':'尚無存檔',''));
      for(const r of records) list.add(new Option(r.name+' · '+new URLSearchParams(r.params).get('job'),r.name));
      list.value=name;
      list.onchange();
    }
    function selected() { return records.find(r=>r.name===$('list').value); }
    $('list').onchange=()=>{
      const chosen=selected();
      for (const key of ['delete','update','load']) $(key).disabled=!chosen;
      tell(chosen?'所選存檔更新於 '+new Date(chosen.time).toLocaleString('zh-TW')+'，按讀取才會套用。':'');
    };
    function persist(next,name,message) {
      if(next.length>100) return tell('最多保存 100 份，請先匯出整理。');
      const data={version:2,records:next};
      validate(data);
      if (localStorage.getItem(storageKey)!==last) throw Error('其他分頁已變更存檔，請重新整理後再操作。');
      const raw=JSON.stringify(data);
      if(new Blob([JSON.stringify(data,null,2)]).size>4*1024*1024) return tell('超過 4 MB 備份上限，請精簡資料後再儲存。');
      localStorage.setItem(storageKey,raw);
      last=raw;
      records=next;
      refresh(name);
      tell(message);
    }
    function guard(fn) {
      return async ()=>{try{await fn();}catch(e){tell(e instanceof DOMException?'瀏覽器無法存取資料，請檢查儲存權限和空間。':e.message);}};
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
      persist([record,...records.filter(r=>r!==current)],name,'已保存「'+name+'」。');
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
      if(confirm('確定刪除「'+r.name+'」？')) persist(records.filter(x=>x!==r),'','存檔已刪除，畫面資料仍保留。');
    });
    $('apply').onclick=()=>{
      const stats=profileFields.slice(1).map(([id])=>[id,fields.get(id)]);
      if(stats.some(([,i])=>!i.validity.valid)||!stats.some(([,i])=>i.value)) return tell('請先填寫有效面板數值。');
      apply(stats);
      tell('已帶入比較器，請確認詞條種類與適用比例。');
    };
    $('export').onclick=guard(()=>{
      if (!records.length) return tell('目前沒有已存檔案。');
      const raw=JSON.stringify({version:2,records},null,2);
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const link=app.el('a','');
      link.href=url;
      link.download='mabi-builds-'+new Date().toISOString().slice(0,10)+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      tell('已建立 '+records.length+' 份配裝的備份，請妥善保管。');
    });
    $('import').onclick=()=>$('file').click();
    $('file').onchange=guard(async()=>{
      const file=$('file').files[0];
      $('file').value='';
      if(!file) return;
      if(file.size>4*1024*1024) return tell('檔案超過 4 MB，未匯入。');
      let incoming;
      try { incoming=validate(JSON.parse(await file.text())); }
      catch { return tell('備份格式、內容或版本有誤，未匯入。'); }
      if(!incoming.length || incoming.length+records.length>100) return tell('備份為空或合併後超過 100 份，未匯入。');
      const used=new Set(records.map(x=>x.name));
      let duplicates=0;
      const added=incoming.map(r=>{
        let name=r.name;
        if(used.has(name)) {
          duplicates++;
          let i=2;
          do {
            const suffix=' ('+(i++)+')';
            name=r.name.slice(0,36-suffix.length)+suffix;
          } while(used.has(name));
        }
        used.add(name);
        return {name,reserve:r.reserve,time:r.time,params:r.params,values:r.values};
      });
      if(!confirm('匯入 '+added.length+' 份？其中 '+duplicates+' 份重名會另加編號，不取代舊存檔。')) return tell('已取消匯入。');
      persist([...added,...records],'','已匯入 '+added.length+' 份，請選取後讀取。');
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
