// 문장 틀 자동 시험: node tools/tpl_check.js u4 u5 u6 → 틀마다 20개씩 뽑아 정답 그대로·숫자 빠짐·자리표·단위 조사·길이 점검
const vm=require('vm'),fs=require('fs');const c=vm.createContext({});vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','gen.js'),'utf8')+';globalThis.G=G',c);const G=c.G;
const units=process.argv.slice(2);const bad=[],rep={};
// 단위 뒤 조사: L·m·km(받침 없음) / kg(받침 ㅁ)
const BADJ=[/\b(L|m|km) ?(을|이|은|과|으로)(?![가-힣])/,/\bkg ?(를|가|는|와|로)(?![가-힣])/,/을를|를을|이가|은는/];
for(const u of units){const T=G.TPL[u];for(const t of Object.keys(T)){
  const n=T[t].length;rep[u+'.'+t]={before:1,after:n+1,checked:0,samples:{}};
  for(let k=1;k<=n;k++){let got=0;
    for(let s=1;got<20&&s<5000;s++){for(const lv of ['easy','mid','hard']){if(got>=20)break;
      const seed=Math.imul(s,2654435761)>>>0,p=G.make(u,lv,seed);if(p.t!==t)continue;
      const q0=JSON.stringify([p.ans,p.ansT,p.inp,p.rule]);
      const ok=G.TPL[u][t].filter(x=>typeof x==='string'||!x.c||x.c(p.v));const tpl=G.TPL[u][t][k-1];if(!ok.includes(tpl))continue;
      const q=G.tplApply({...p},u,seed,ok.indexOf(tpl)+1).q;
      const sp=G.speech(q);got++;rep[u+'.'+t].checked++;
      if(JSON.stringify([p.ans,p.ansT,p.inp,p.rule])!==q0)bad.push([u,t,k,'정답 바뀜']);
      for(const val of Object.values(p.v))if(typeof val==='string'&&!q.includes(val))bad.push([u,t,k,'숫자 빠짐',val,q]);
      if(/\$/.test(q))bad.push([u,t,k,'자리표 남음',q]);
      BADJ.forEach(r=>{if(r.test(sp))bad.push([u,t,k,'조사',sp])});
      if(sp.length>70)bad.push([u,t,k,'김('+sp.length+')',sp]);
      if(got<=1)rep[u+'.'+t].samples[k]=sp;}}
    if(got<20)bad.push([u,t,k,'20개 못 뽑음 '+got]);}}}
console.log(JSON.stringify(rep,null,1));console.log('BAD',bad.length,JSON.stringify(bad.slice(0,10)));
