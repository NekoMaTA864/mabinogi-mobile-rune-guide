// Index public reference data only. No profile fields, history or external requests.
const SiteSearch=(()=>{
  function index() {
    const rows=[];
    function add(group,label,params,info='') {
      rows.push({group,label,href:'#'+new URLSearchParams(params),info});
    }
    add('排程','紫洞與週幾地下城',{tab:'schedule'},'黑色坑洞');
    for(const [label,sub,tool] of [['每週必買','shop'],['以物易物','barter'],['寶石合成','gems'],['交易所德卡','exchange'],['7 合 8 與碎片','planning','fusion'],['深淵魔石與許願壺','planning','stones'],['兼職打工材料','planning','work']])
      add('物資',label,{tab:'economy',sub,...(tool?{tool}:{})});
    add('試配','十格試配與畢業差距',{tab:'runes',mode:'builder',goal:'1'},'轉職 MMH 備用庫 防具比較');
    for(const [topic,g] of Object.entries(S1_SYSTEM_GUIDES)) add('系統',g.title,{tab:'growth',sub:'systems',topic},g.summary);
    for(const job of RuneCenter.allJobs) add('職業',job,{tab:'growth',job},ClassBuilds.list(job,'early').map(x=>x.label).join(' '));
    for(const d of DUNGEON_GUIDES) add('副本',d.name,{tab:'dungeons',id:d.id});
    for(const m of ROADMAP_MILESTONES) add('改版',m.menuLabel,{tab:'roadmap',id:m.id,view:m.status==='released'?'history':m.status},m.title);
    for(const t of COMMUNITY_TOOLS) add('工具',t.name,{tab:'toolbox',category:t.category,entry:t.id},t.category);
    for(const b of BARTER_DATA) add('交換',b.get+' · '+b.npc,{tab:'economy',sub:'barter',item:b.get},[b.give,b.town].join(' '));
    for(const [season,data] of [['s1',runeInfo],['s0',s0RuneInfo]]) {
      for(const [key,r] of Object.entries(data)) {
        if(!r.zh) continue;
        add(season.toUpperCase()+' '+r.slot,r.zh,{tab:'runes',season,mode:'reverse',q:r.zh},[r.job,r.effect,r.note,season==='s1'?(runeAliases[key]||[]).join(' '):''].join(' '));
      }
    }
    return rows;
  }
  function init(openSharedView) {
    const $=id=>document.getElementById('site-'+id);
    const box=$('search'), input=$('query'), hits=$('hits');
    let rows;
    const normalize=s=>s.toLowerCase().replaceAll('＋','+').replace(/\s/g,'');
    function show(){
      const q=normalize(input.value);
      hits.replaceChildren();
      if(!q){ hits.textContent='輸入關鍵字，例如「雪山」、「覺醒」或「巴里」。搜尋符文名稱也能找出效果文字提到它的符文。';return; }
      const result=rows.map(r=>({...r,score:normalize(r.label)===q?3:normalize(r.label).includes(q)?2:normalize(r.group+r.info).includes(q)?1:0})).filter(r=>r.score).sort((a,b)=>b.score-a.score);
      hits.textContent=!result.length?'沒有符合的項目，請縮短關鍵字。':result.length>30?'顯示前 30 筆，共 '+result.length+' 筆。':'';
      for(const r of result.slice(0,30)){
        const a=document.createElement('a');
        a.href=r.href;
        a.textContent=r.group+'　'+r.label;
        a.onclick=e=>{
          if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
          e.preventDefault();
          box.close();
          if(a.hash!==location.hash) history.pushState(null,'',r.href);
          window.scrollTo({top:0,behavior:'instant'});
          openSharedView();
        };
        hits.append(a);
      }
    }
    $('find').onclick=()=>{rows??=index();show();box.showModal();input.select();};
    $('close').onclick=()=>box.close();
    input.oninput=show;
    box.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();box.close();}
      if(e.key==='Enter' && e.target===input){e.preventDefault();hits.querySelector('a')?.click();}
    };
    input.form.onsubmit=e=>{e.preventDefault();hits.querySelector('a')?.click();};
    document.addEventListener('keydown',e=>{
      if(e.key==='/' && !box.open && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.closest('input,textarea,select,[contenteditable]')){
        e.preventDefault();$('find').click();
      }
    });
  }
  function locate(params){
    const tab=params.get('tab');
    let target;
    if(tab==='runes' && params.get('goal')==='1'){
      target=document.getElementById('goal-panel');
      target.open=true;
    } else if(tab==='toolbox' && params.has('entry')){
      target=[...document.querySelectorAll('#tool-grid article')].find(x=>x.dataset.entry===params.get('entry'));
    } else if(tab==='runes' && params.get('mode')==='reverse' && params.get('q')){
      target=[...document.querySelectorAll('#catalog-grid article')].find(x=>x.dataset.title===params.get('q'));
    } else if(tab==='dungeons' && params.has('id')){
      target=document.getElementById('dg-'+params.get('id'));
    }
    if(target) requestAnimationFrame(()=>{
      if(!target.getClientRects().length) return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center',behavior:'instant'});
    });
  }
  return {init,locate};
})();
