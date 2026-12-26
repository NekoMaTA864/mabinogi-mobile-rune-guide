// Shared small, local-only calculators. Empty inputs never become a confirmed zero.
const GrowthTools = (() => {
  function form(root, fields, solve) {
    const grid = document.createElement('div');
    grid.className = 'gt-grid';
    const out = document.createElement('output');
    out.className = 'gt-output';
    const inputs = fields.map(([label, initial, max = 1000000, step = 1]) => {
      const wrap = document.createElement('label');
      wrap.textContent = label;
      const input = document.createElement('input');
      Object.assign(input, {type:'number', min:0, max, step, value:initial, className:'num-input', inputMode:step===1?'numeric':'decimal'});
      wrap.append(input);
      grid.append(wrap);
      return input;
    });
    function update() {
      out.textContent = inputs.some(i => !i.validity.valid) ? '請檢查輸入範圍與小數位數。' :
        solve(...inputs.map(i => i.value === '' ? null : i.valueAsNumber));
    }
    grid.addEventListener('input',update);
    root.append(grid,out);
    update();
  }
  function weapon(root) {
    form(root, [['主武基本',''],['副武基本',''],['主武符文追加',''],['副武符文追加',''],['固定獎勵（選填）','']],
      (a,b,c,d,e) => {
        if ([a,b,c,d].includes(null)) return '填滿四項攻擊力，查看連結加成。';
        const base = Math.max(0,b-a), rune = Math.max(0,d-c);
        return '攻擊力 +'+((base+rune)*0.4+(e||0)).toLocaleString('zh-TW')+
          (e===null?'（尚未加固定獎勵）':'')+'　基本差額 '+base+' × 40% ＋ 符文差額 '+rune+' × 40%'+(e===null?'':' ＋ '+e);
      });
  }
  // Memoize the two possible outcomes, carrying only unredeemed shards.
  function fusion(n,shards,cats) {
    const memo=new Map();
    function run(left,rem,c) {
      if(left<3) return {tries:0,direct:0,boxes:0,hit:0,used:0};
      const key=[left,rem,c].join('/');
      if(memo.has(key)) return memo.get(key);
      const p=c?0.19:0.1, count=Math.max(0,c-1), after=rem+(c?10:5);
      const a=run(left-3,rem,count), b=run(left-2,after%100,count);
      const avg=k=>p*a[k]+(1-p)*b[k];
      const value={tries:1+avg('tries'), direct:p+avg('direct'),
        boxes:(1-p)*Math.floor(after/100)+avg('boxes'),
        hit:p+(1-p)*b.hit, used:Number(c>0)+avg('used')};
      memo.set(key,value);
      return value;
    }
    const r=run(n,shards%100,cats);
    return {...r,boxes:r.boxes+Math.floor(shards/100)};
  }
  function mode(value) {
    const select=document.querySelector('#gt-mode');
    select.value=[...select.options].some(x=>x.value===value)?value:'fusion';
    for(const opt of select.options) document.querySelector('#gt-'+opt.value).hidden=opt.value!==select.value;
  }
  function stones(total,keep,chance) {
    if(total===null || keep===null || keep>total) return '預留數量不能超過持有量，請填入兩項。';
    const n=total-keep, count=Math.floor(n/10);
    const pct=count && chance ? -Math.expm1(count*Math.log1p(-chance/100))*100 : 0;
    const hit=chance<100 && pct>=99.995 ? '超過 99.99%（仍可能落空）' : pct.toFixed(2)+'%';
    const box=(name,cost)=>name+'　'+Math.floor(n/cost)+' 箱，餘 '+n%cost+' 顆，距下一箱差 '+(cost-n%cost)+' 顆';
    return ['可花 '+n+' 顆，以下方案擇一（餘額不含預留）',box('防具 600',600),box('武器或飾品 900',900),
      '許願壺 10　'+count+' 壺，餘 '+n%10+' 顆',chance===null?'未填假設值，不估命中機率。':
      '自訂情境下至少命中一次 '+hit].join('\n');
  }
  function materials() {
    const output=document.getElementById('gt-materials');
    const read=id=>{
      const result=new Map();
      for(const line of document.getElementById(id).value.split('\n')){
        if(!line.trim()) continue;
        const match=line.trim().match(/^(.{1,60}?)\s+(\d{1,6})$/);
        if(!match) throw Error();
        const key=match[1].trim();
        result.set(key,(result.get(key)||0)+Number(match[2]));
      }
      return result;
    };
    output.replaceChildren();
    try {
      const needs=read('gt-needs'),stock=read('gt-stock');
      if(!needs.size) output.textContent='填入需求後顯示缺料與交換路線。';
      for(const [name,n] of needs){
        const have=stock.get(name)||0, miss=Math.max(0,n-have);
        const row=document.createElement('p');
        row.textContent=name+'　需求 '+n+' ／ 庫存 '+have+'　'+(miss?'還缺 '+miss:'已備齊');
        output.append(row);
        if(!miss) continue;
        const routes=BARTER_DATA.filter(b=>b.get===name);
        if(!routes.length) row.append(' · 未收錄交換路線');
        for(const b of routes){
          const a=document.createElement('a');
          a.href='#'+new URLSearchParams({tab:'economy',sub:'barter',item:b.get});
          a.textContent=b.town+' · '+b.npc+'　'+b.give+' × '+b.giveQty+' → '+b.get+' × '+b.getQty+'（請核對限購）';
          row.append(document.createElement('br'),a);
        }
      }
    } catch {output.textContent='請逐行輸入材料名、空格和最多六位的整數。格式有誤時不計算。';}
  }
  function init() {
    document.getElementById('gt-work').oninput=materials;
    materials();
    form(document.querySelector('#gt-stones'),[['魔石持有量',600],['預留',0],['假設單壺命中率 %','',100,0.01]],stones);
    const root=document.querySelector('#gt-fusion');
    form(root,[['可用七星（0～200）',12,200],['同部位碎片',0],['史詩催化劑',1,500],['銀幣／次（選填）','']],
      (n,s,c,cost)=>{
        if([n,s,c].includes(null)) return '請填前三項，沒有請填 0。';
        const f=v=>Number(v.toFixed(3)).toLocaleString('zh-TW');
        function row(label,qty) {
          const r=fusion(n,s,qty);
          return label+'　預期共 '+f(r.direct+r.boxes)+' 顆（合成 '+f(r.direct)+' ＋ 兌換 '+f(r.boxes)+'）\n至少合成成功一次 '+f(r.hit*100)+'%　平均操作 '+f(r.tries)+' 次'+(qty?'　消耗催化劑 '+f(r.used)+' 個':'')+(cost===null?'':'　約 '+Math.round(r.tries*cost).toLocaleString()+' 銀幣');
        }
        return (n<3?'七星不足 3 顆，僅計現有碎片。\n':'')+row('不使用',0)+(c?'\n\n'+row('優先使用催化劑',c):'');
      });
  }
  if (typeof document !== 'undefined') init();
  return {form,weapon,fusion,mode,stones};
})();
