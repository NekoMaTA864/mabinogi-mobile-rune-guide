// 備用庫是目前配裝的私人草稿，不進分享網址。備份只存資料，載入時重建介面。
window.RuneReserve = (() => {
  const parts = ['頭盔','上衣','下著','手套','鞋子'];
  const slots = ['防具','武器','徽章','飾品'];
  const legacy = {giant:'岩石巨人',mana:'魔力激流',plain:'平原流浪者',crystal:'共鳴水晶',brand:'毀滅烙印',speed:'超自然＋',other:'其他六星'};
  const $ = id=>document.getElementById('rv-'+id);
  const blank = ()=>({items:[],old:Array(5).fill(''),def:Array(10).fill(''),mode:'manual',manual:defaults(),auto:defaults()});
  function defaults() {
    return {seconds:'60',atk:'0',dmg:'0',dawn:'6',rock:'100',cmd:'4',down:'0',hit:'0',giant:'20',mana:'14',plain:'12',crystal:'12'};
  }
  const validKey=k=>typeof k==='string' && Object.hasOwn(runeInfo,k) && slots.includes(runeInfo[k].slot);
  function validate(data) {
    if (!data || typeof data!=='object' || !Array.isArray(data.items) || data.items.length>500 || !['manual','auto'].includes(data.mode)) return false;
    const ids=new Set();
    for (const item of data.items) {
      if (!item || !validKey(item.key) || !['physical','memory'].includes(item.kind)) return false;
      if (!Number.isInteger(item.pos) || item.pos < -1 || item.pos > 4 || (runeInfo[item.key].slot!=='防具' && item.pos!==-1)) return false;
      const id=JSON.stringify([item.key,item.kind,item.pos]);
      if (ids.has(id)) return false;
      ids.add(id);
    }
    if (!Array.isArray(data.old) || data.old.length!==5 || !data.old.every(k=>k==='' || (typeof k==='string' && Object.hasOwn(legacy,k)))) return false;
    if (!Array.isArray(data.def) || data.def.length!==10 || !data.def.every(v=>typeof v==='string' && /^\d{0,5}$/.test(v))) return false;
    return ['manual','auto'].every(mode=>data[mode] && Object.keys(defaults()).every(k=>typeof data[mode][k]==='string' && /^\d+(?:\.\d+)?$/.test(data[mode][k]) && data[mode][k].length<=32 && +data[mode][k]<=({seconds:3600,atk:500,dmg:500,dawn:6,cmd:5,giant:20,mana:14,plain:12,crystal:31.2}[k]??100) && (k!=='seconds'||Number.isInteger(+data[mode][k])&&+data[mode][k]>=1)));
  }

  const risks={
    '압도적인 힘':'覺醒期間攻擊、強擊與暴擊加成會變動',
    '섬세한 손놀림':'覺醒期間追擊與連擊加成會變動',
    '눈 먼 예언자':'會失去覺醒冷卻縮減',
    '쐐기':'檢查無防備時的防具破壞',
    '돌격대장':'檢查挑釁觸發的防具破壞',
    '환영':'檢查恐懼觸發的防具破壞',
    '닫힌 운명':'檢查命中後的防具破壞',
    '설산':'檢查冰凍與追擊連動',
    '들불':'檢查灼燒與暴擊連動',
    'brand':'可能中斷毀滅烙印與共鳴水晶連動',
    'speed':'施法速度會改變技能循環'
  };
  function rank({items,keys,curves,values,def,chosen}) {
    const ranked=[], skipped=[];
    const models=new Map(curves.map(x=>[x.key,x]));
    for(const key of ['giant','mana','plain','crystal']) {
      const attack=key==='giant'||key==='mana';
      models.set(key,{average:attack?+values[key]:0,dmg:attack?0:+values[key]});
    }
    const current=keys.map(k=>models.get(k));
    const totalAtk=100+Number(values.atk)+current.reduce((n,r)=>n+(r?.average||0),0);
    const totalDmg=100+Number(values.dmg)+current.reduce((n,r)=>n+(r?.dmg||0),0);
    const pair=keys.includes('brand')&&keys.includes('crystal');
    const seen=new Set();
    for(const item of items) {
      const key=item.key;
      if(chosen && chosen!==key) continue;
      keys.forEach((old,i)=>{
        if(!old || item.pos!==-1 && item.pos!==i || old===key) return;
        const id=key+'/'+i+'/'+item.kind;
        if(seen.has(id)) return;
        seen.add(id);
        const memory=item.kind==='memory';
        const six=Object.hasOwn(legacy,old);
        const row={key,old,i,six,memory};
        const reason=keys.includes(key)?'另一格已裝相同符文':
          memory && six?'須先取得同部位八星基底':
          pair && ['crystal','brand'].includes(old)?risks.brand:
          keys.filter(k=>k===old).length>1?'目前有重複符文，請先修正':
          !current[i]?risks[old]||'舊裝效果無法量化，請核對原有連動':
          !models.has(key)?'新符文效果未建模，請查圖鑑':null;
        if(reason) {skipped.push({...row,reason});return;}
        const next=models.get(key);
        const atk=next.average-current[i].average, dmg=next.dmg-current[i].dmg;
        const defense=memory?0:def[i]!==''&&def[i+5]!==''?Number(def[i+5])-Number(def[i]):null;
        ranked.push({...row,atk,dmg,defense,
          baseAtk:totalAtk-100-current[i].average,baseDmg:totalDmg-100-current[i].dmg,
          delta:100*((1+atk/totalAtk)*(1+dmg/totalDmg)-1)});
      });
    }
    ranked.sort((a,b)=>b.delta-a.delta || a.i-b.i);
    return {ranked,skipped};
  }
  function init(app,api) {
    const {el}=app;
    let data=blank();
    const option=(node,text,value)=>node.add(new Option(text,value));
    const label=k=>runeInfo[k].zh;
    const kindName=item=>item.kind==='memory'?'記憶':'實體';
    function button(text,run) {
      const b=el('button','tool-btn',text);
      b.type='button';
      b.onclick=run;
      return b;
    }
    function held(k,pos=-1) {
      return data.items.some(x=>x.key===k && (pos<0 || x.pos<0 || x.pos===pos));
    }
    function allowed(k,pos) {
      return !$('only').checked || held(k,pos);
    }
    function filterList() {
      const slot=$('slot').value, s=$('key');
      const search=$('search').value.trim().toLowerCase();
      s.replaceChildren();
      for(const [k,r] of Object.entries(runeInfo)) {
        if (r.slot!==slot || (r.job && r.job!==api.state.job)) continue;
        if (search && !(r.zh+' '+k).toLowerCase().includes(search)) continue;
        option(s,r.zh+' · '+r.tierTag,k);
      }
      $('add').disabled=!s.value;
      $('pos').hidden=slot!=='防具';
    }
    function drawList() {
      $('list').replaceChildren();
      $('count').textContent='備用符文庫 · '+data.items.length+' 筆';
      const show=$('filter').value;
      data.items.forEach((item,i)=>{
        const info=runeInfo[item.key];
        if (show && show!==info.slot && show!==item.kind) return;
        const where=item.pos<0 ? info.job || info.slot : parts[item.pos];
        const row=el('div','rv-row');
        row.append(el('span','',info.zh+' · '+kindName(item)+' · '+where),
          button('移除',()=>{data.items.splice(i,1); changed();}));
        $('list').append(row);
      });
      if (!$('list').childElementCount) $('list').append(el('p','','目前沒有符合的備用符文。'));
    }
    function changed() {
      drawList();
      $('message').textContent='已修改草稿，請在「我的角色」另存或更新。';
      api.slots();
      refresh();
    }
    for(const slot of slots) option($('slot'),slot,slot);
    parts.forEach((part,i)=>option($('pos'),part,i));
    $('slot').onchange=filterList;
    $('search').oninput=filterList;
    $('filter').onchange=drawList;
    $('only').onchange=()=>{api.slots();refresh();};
    $('add').onclick=()=>{
      const key=$('key').value,kind=$('kind').value,pos=$('slot').value==='防具'?Number($('pos').value):-1;
      if(!key) return;
      if(data.items.some(x=>x.key===key && x.pos===pos && x.kind===kind)) {
        $('message').textContent='同來源與部位已登記。';
        return;
      }
      if(data.items.length>=500) return $('message').textContent='單份配置最多登記 500 筆。';
      data.items.push({key,kind,pos});
      changed();
    };
        const settings={
      seconds:['戰鬥秒數',3600],atk:['其他攻擊 %',500],dmg:['其他增傷 %',500],
      dawn:['黎明＋層數',6],rock:['岩石監視者 %',100],cmd:['指揮官層數',5],
      down:['不穩失效 %',100],hit:['粉碎增傷覆蓋 %',100],
      giant:['岩石巨人攻擊 %',20],mana:['魔力激流攻擊 %',14],
      plain:['平原流浪者增傷 %',12],crystal:['共鳴水晶增傷 %',31.2]
    };
    let undo=null;
    function number(title,max) {
      const input=el('input','num-input');
      Object.assign(input,{type:'number',min:0,max,step:'any',inputMode:'decimal'});
      input.setAttribute('aria-label',title);
      return input;
    }
    for(const [k,[name,max]] of Object.entries(settings)){
      const field=el('label','',name);
      const input=number(name,max);
      input.id='rv-'+k;
      if(k==='seconds'){input.min=1;input.step=1;}
      input.required=true;
      input.oninput=()=>{
        if(input.validity.valid) data[data.mode][k]=String(input.valueAsNumber);
        redraw();
      };
      field.append(input);
      $('settings').append(field);
    }
    parts.forEach((name,i)=>{
      const row=el('div','rv-part');
      const select=el('select','tool-select');
      select.id='rv-old'+i;
      select.setAttribute('aria-label',name+'舊裝');
      option(select,'沿用試配','');
      for(const [key,title] of Object.entries(legacy)) option(select,title,key);
      select.onchange=()=>{data.old[i]=select.value;redraw();};
      row.append(el('strong','',name),select);
      for(const j of [i,i+5]){
        const desc=j<5?'原防禦':'換後防禦';
        const input=number(name+desc,99999);
        input.id='rv-def'+j;
        input.placeholder=desc;
        input.step=1;
        input.oninput=()=>{
          if(input.validity.valid) data.def[j]=input.value===''?'':String(input.valueAsNumber);
          redraw();
        };
        row.append(input);
      }
      $('base').append(row);
    });
    function resetView() {
      undo=null;
      $('alert').textContent='';
      $('mode').value=data.mode;
      $('target').value='';
      data.old.forEach((k,i)=>$('old'+i).value=k);
      data.def.forEach((v,i)=>$('def'+i).value=v);
      loadSettings();
    }
    function loadSettings(){
      for(const k in settings) $(k).value=data[data.mode][k];
    }
    $('mode').onchange=()=>{data.mode=$('mode').value;loadSettings();redraw();};
    $('target').onchange=redraw;
    const fmt=n=>(n>0?'+':'')+Number(n.toFixed(2));
    function preview(row) {
      if (undo) return $('alert').textContent='請先撤回目前試換，或另存並讀取新配置後再試換。';
      const i=row.i;
      const stars=document.getElementById('pr-stars'+(5+i));
      undo={i,stars:stars.value,previous:api.state.armors[i],old:data.old[i],def:data.def[i],after:data.def[i+5],job:api.state.job,key:row.key};
      stars.value='8';
      api.state.armors[i]=row.key;
      data.old[i]=$('old'+i).value='';
      if(!row.memory) data.def[i]=$('def'+i).value=data.def[i+5];
      data.def[i+5]=$('def'+(i+5)).value='';
      $('alert').textContent='已試換'+parts[i]+'為'+label(row.key)+'。請核對新裝星級與刻印備註，原存檔尚未更動。';
      api.change();
    }
    $('undo').onclick=()=>{
      if (!undo) return;
      const {i,previous,old,def,after}=undo;
      document.getElementById('pr-stars'+(5+i)).value=undo.stars;
      api.state.armors[i]=previous;
      data.old[i]=$('old'+i).value=old;
      data.def[i]=$('def'+i).value=def;
      data.def[i+5]=$('def'+(i+5)).value=after;
      undo=null;
      $('alert').textContent='已撤回上一次試換。';
      api.change();
    };
    $('copy').onclick=()=>{
      document.getElementById('personal').open=true;
      const name=document.getElementById('pr-name');
      name.value=name.value.slice(0,30)+'・試換';
      name.focus();name.select();
      $('alert').textContent='請確認名稱，按「另存」建立副本。';
      document.getElementById('pr-status').textContent='請核對名稱及手填資料後按「另存」。';
    };
    function redraw() {
      if(undo && (api.state.job!==undo.job || api.state.armors[undo.i]!==undo.key)) {
        undo=null;
        $('alert').textContent='試配已變更。';
      }
      $('undo').disabled=$('copy').disabled=!undo;
      const items=data.items.filter(x=>runeInfo[x.key].slot==='防具');
      const target=$('target'),chosen=target.value;
      target.replaceChildren();
      option(target,'所有持有防具','');
      for(const k of new Set(items.map(x=>x.key))) option(target,label(k),k);
      if(items.some(x=>x.key===chosen)) target.value=chosen;
      const keys=api.state.armors.map((k,i)=>{
        const select=$('old'+i);
        select.disabled=!!k;
        select.options[0].text=k?label(k):'未選舊裝';
        select.value=k?'':data.old[i];
        return k||data.old[i];
      });
      const names=k=>legacy[k]||label(k);
      $('results').replaceChildren();
      $('skipped').replaceChildren();
      $('more').hidden=true;
      const info=$('info');
      if(undo) {
        info.textContent='正在試換'+parts[undo.i]+' · '+label(undo.key)+'。可到下方查看十格檢核。';
        return;
      }
      if(!items.length) {info.textContent='先在備用庫加入持有的防具。';return;}
      if(!keys.some(Boolean)) {info.textContent='請選舊裝或在下方試配至少一格防具。';return;}
      if($('plan').querySelector(':invalid')) {info.textContent='請檢查戰鬥條件與防禦值。';return;}
      const values=data[data.mode];
      const curves=api.compareArmor(0,+values.seconds,{dawn:+values.dawn,rock:+values.rock,cmd:+values.cmd,
        down:values.down+'%',hit:values.hit+'%'});
      if(!curves) {info.textContent='請檢查覆蓋率。';return;}
      const {ranked,skipped}=rank({items,keys,values,def:data.def,curves,chosen:target.value});
      info.textContent=values.seconds+' 秒 · '+(ranked.length ? (ranked[0].delta>0.005?'優先試 '+parts[ranked[0].i]+' → '+label(ranked[0].key)+'（'+fmt(ranked[0].delta)+'%）':'可比較項目沒有明顯提升，建議保留。'):'沒有可直接排序的組合。')+' 未建模的其他裝備請在「其他加成」補入。';
      const title=r=>parts[r.i]+' · '+names(r.old)+' → '+label(r.key)+'（'+(r.memory?'記憶':'實體')+'）';
      for (const r of ranked) {
        const row=el('div','rv-row');
        const left=el('span','');
        const warn=[];
        if([r.old,r.key].includes('주문매듭')) warn.push('留意絕招量條 -15%');
        if([r.old,r.key].includes('분쇄')) warn.push('粉碎未計額外傷害');
        if(r.old==='plain') warn.push('失去移速');
        if(r.six) warn.push('六星覆蓋風險');
        if(r.memory) warn.push('需同星可記憶基底');
        left.append(el('strong','',title(r)+' '+fmt(r.delta)+'%'),
          el('small','','攻擊 '+fmt(r.atk)+'、增傷 '+fmt(r.dmg)+' 百分點 · 防禦 '+(r.defense===null?'待填':fmt(r.defense))));
        if(warn.length) left.append(el('small','',warn.join(' · ')));
        row.append(left,button('比較',()=>api.compare(r,values,data.def)),button('試換',()=>preview(r)));
        $('results').append(row);
      }
      if(skipped.length) {
        $('more').hidden=false;
        $('more-title').textContent='需確認或不適用 · '+skipped.length+' 組';
        for(const r of skipped) $('skipped').append(el('p','',title(r)+' · '+r.reason));
      }
    }
    function load(value) {
      data=structuredClone(value || blank());
      $('only').checked=false;
      $('filter').value=$('search').value=$('message').textContent='';
      filterList();
      drawList();
      api.slots();
      resetView();
      refresh();
    }
    let job='';
    function refresh() {
      if(job!==api.state.job) {job=api.state.job;filterList();}
      redraw();
    }
    filterList();
    drawList();
    resetView();
    refresh();
    return {load,refresh,allowed,trial:()=>!!undo,ready:()=>!$('plan').querySelector(':invalid'),save:()=>structuredClone(data)};
  }
  return {init,validate,blank,rank};
})();
