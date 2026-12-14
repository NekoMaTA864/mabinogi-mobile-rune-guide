// 台服 S1 參考模型。來源與假設見 R5～R10 計畫。輸入是含舊裝的完整面板。
window.ArmorStats = (() => {
  const stats = ['暴擊','追擊','破防','強擊強化','連擊強化','連段強化','技能威力','快速技能','快速攻擊','廣域強化','絕招'];
  const groups = {3:8500,4:8500,5:17500,9:8500,10:8750};
  const supported = i => i >= 0 && ![7,8].includes(i);
  const keys = stats.map((_,i)=>'stat'+i);
  const fields = [
    ...stats.map((name,i)=>[keys[i],name,99999]),
    ['critRate','額外暴率 %',100],['critDmg','額外暴傷 %',1000],
    ...[2,3,4,5,9,10].map(i=>['share'+i,stats[i]+'適用 %',100])
  ];
  function estimate(v,oldName,newName,before,after) {
    const fail = error => ({error});
    const a = stats.indexOf(oldName), b = stats.indexOf(newName);
    if (a<0 || b<0) return fail('先在刻印預覽選擇兩邊的第二條種類。');
    if (!supported(a)||!supported(b)) return fail('速度需看實際循環，請切回手填收益。');
    if (![before,after].every(n=>Number.isInteger(n)&&n>0&&n<=99999)) return fail('請填兩邊的第二條點數。');
    const relevant = new Set([a,b]);
    if (a in groups || b in groups) for (const k of Object.keys(groups)) relevant.add(+k);
    const values = keys.map(k=>Number(v[k]||0));
    for (const [key,label,max] of fields) {
      if (!Number.isFinite(+v[key]) && v[key]!=null || +v[key]<0 || +v[key]>max) return fail('請檢查'+label);
    }
    for (const i of relevant) {
      if (!String(v[keys[i]]??'').trim()) return fail('請填目前面板的'+stats[i]+'，沒有請填 0。');
      if ((i in groups || i===2) && (values[i] || i===b) && !String(v['share'+i]??'').trim()) return fail('請填'+stats[i]+'適用比例。');
    }
    if (values[a]<before) return fail('面板應包含舊裝，請確認'+stats[a]+'總點數。');
    const share = i=>Number(v['share'+i]||0)/100;
    function factor(x) {
      const chance=Math.min(1,0.5-1/(2+x[0]/1000)+Number(v.critRate||0)/100);
      const crit=1+chance*((1.4+x[0]/5000)*(1+Number(v.critDmg||0)/100)-1);
      const boost=Object.entries(groups).reduce((sum,[i,d])=>sum+x[i]/d*share(i),1);
      return crit*(1+x[1]/13000)*boost*(1+share(2)*(0.2+x[2]/5250));
    }
    const next=values.slice();
    next[a]-=before;
    next[b]+=after;
    return { ratio:factor(next)/factor(values), skillOld:values[6]/85, skillNew:next[6]/85 };
  }
  function needed(oldName,newName) {
    const ii = [stats.indexOf(oldName),stats.indexOf(newName)];
    const use = new Set();
    if (!ii.every(supported)) return use;
    if (ii.some(i=>i in groups)) ii.push(...Object.keys(groups).map(Number));
    for (const i of ii) {
      use.add(keys[i]);
      if (i===0) { use.add('critRate'); use.add('critDmg'); }
      if (i===2 || i in groups) use.add('share'+i);
    }
    return use;
  }
  return {estimate,stats,fields,needed};
})();
