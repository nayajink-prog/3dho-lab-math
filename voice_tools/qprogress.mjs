// 문제 읽기 성우 녹음 진행 상황을 큰딸_수학\녹음_진행상황.html 로 만든다(30초마다 새로고침).
// 사용: node voice_tools/qprogress.mjs  (처음 한 번은 문장 분류표 qcats.json을 만드느라 1분쯤 걸림)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), PAGES = existsSync(join(ROOT, 'pages')) ? join(ROOT, 'pages') : ROOT /* 저장소에서는 루트 */;
const ctx = vm.createContext({});
vm.runInContext(readFileSync(join(PAGES, 'gen.js'), 'utf8') + ';globalThis.G=G;', ctx);
const { G } = ctx;
const key = t => G.hash(G.speech(t).replace(/\s+/g, ' ').trim()).toString(36);
const CATS = [['diag', '진단 문제 글'], ['q', '문제 글 전체'], ['easy', '쉬운 말'], ['hint', '힌트'], ['say', '그림 풀이']];

const cf = join(HERE, 'qcats.json');
let cats;
if (existsSync(cf)) cats = JSON.parse(readFileSync(cf, 'utf8'));
else {
  cats = {};
  for (const u of G.UNITS) {
    const c = { diag: new Set(), q: new Set(), easy: new Set(), hint: new Set(), say: new Set() };
    for (const lv of ['easy', 'mid', 'hard']) for (let i = 0; i < 60000; i++) {
      const p = G.make(u.id, lv, (i * 2654435761) >>> 0);
      if (lv !== 'hard') c.diag.add(key(p.q));
      if (!(p.tpl > 0)) c.q.add(key(p.q)); /* 문장 틀 문제 글은 기기 음성 */ c.easy.add(key(p.easy)); c.hint.add(key('힌트. ' + p.hint1)); p.steps.forEach(s => c.say.add(key(s.say)));
    }
    cats[u.id] = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, [...v]]));
  }
  writeFileSync(cf, JSON.stringify(cats));
}
const idxF = join(PAGES, 'voiceq', 'index.json');
const idx = existsSync(idxF) ? JSON.parse(readFileSync(idxF, 'utf8')) : {};
const logF = join(HERE, 'qlast_run.log');
const log = existsSync(logF) ? readFileSync(logF, 'utf8').trim().split('\n') : [];
const done = log.some(l => l.startsWith('끝:') || l.includes('하루 한도'));
const dropped = log.filter(l => l.includes('버림')).length, batches = log.filter(l => /^묶음 \d+:/.test(l)).length;

const all = new Set(), have = new Set();
const rows = G.UNITS.map(u => {
  const c = cats[u.id];
  Object.values(c).flat().forEach(k => { all.add(k); if (idx[k]) have.add(k); });
  return { u, cells: CATS.map(([id]) => { const n = c[id].length, h = c[id].filter(k => idx[k]).length; return { n, h }; }) };
});
const pct = (h, n) => n ? Math.round(h / n * 100) : 0;
const bar = (h, n) => `<div class="bar"><i style="width:${pct(h, n)}%"></i></div><div class="num">${h.toLocaleString()} / ${n.toLocaleString()} <b>${pct(h, n)}%</b></div>`;
const now = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
const dTot = rows.reduce((a, r) => a + r.cells[0].n, 0), dHave = rows.reduce((a, r) => a + r.cells[0].h, 0);

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${done ? '' : '<meta http-equiv="refresh" content="30">'}<title>녹음 진행 상황</title>
<style>
:root{--bg:#fbf7f1;--card:#fff;--ink:#1d2430;--sub:#5b6676;--line:#e3e8ef;--acc:#1f66d1;--ok:#2e9a62;--a:#e8913a;--track:#edf0f4}
@media(prefers-color-scheme:dark){:root{--bg:#14171c;--card:#1d2128;--ink:#e8ecf1;--sub:#9aa6b5;--line:#2c323b;--track:#2a3039}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}
main{max-width:860px;margin:0 auto;padding:16px}h1{font-size:1.3rem;margin:0}.sub{color:var(--sub);font-size:.88rem}
.kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}.kpi div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px}
.kpi b{display:block;font-size:1.6rem;font-variant-numeric:tabular-nums}.kpi span{color:var(--sub);font-size:.85rem}
.st{display:inline-block;font-weight:800;font-size:.8rem;border-radius:20px;padding:2px 10px;color:#fff;background:${done ? 'var(--ok)' : 'var(--a)'}}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}
th,td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;font-size:.88rem}th{color:var(--sub);font-weight:700}
td.u{font-weight:700;white-space:nowrap}.bar{height:8px;background:var(--track);border-radius:6px;overflow:hidden}.bar i{display:block;height:100%;background:var(--acc)}
td.d .bar i{background:var(--ok)}.num{font-size:.78rem;color:var(--sub);margin-top:3px;font-variant-numeric:tabular-nums}.num b{color:var(--ink)}
.wrap{overflow-x:auto}@media(max-width:600px){.kpi{grid-template-columns:1fr 1fr}.kpi div:last-child{grid-column:span 2}}
</style></head><body><main>
<h1>🎙️ 문제 읽기 성우 녹음 진행 상황</h1>
<div class="sub">${now} 기준 · <span class="st">${done ? '오늘 작업 끝' : '녹음 중 · 30초마다 새로고침'}</span></div>
<div class="kpi"><div><b>${pct(dHave, dTot)}%</b><span>오늘 밤 진단 문제 글 (${dHave}/${dTot})</span></div>
<div><b>${have.size.toLocaleString()}</b><span>전체 ${all.size.toLocaleString()}문장 중 완료 (${pct(have.size, all.size)}%)</span></div>
<div><b>${batches}</b><span>오늘 녹음 묶음 · 다시 한 묶음 ${dropped}</span></div></div>
<div class="wrap"><table><tr><th>단원</th>${CATS.map(([, n], i) => `<th>${n}${i === 0 ? ' ★' : ''}</th>`).join('')}</tr>
${rows.map(r => `<tr><td class="u">${r.u.no}. ${r.u.title}</td>${r.cells.map((c, i) => `<td class="${i === 0 ? 'd' : ''}">${bar(c.h, c.n)}</td>`).join('')}</tr>`).join('')}
</table></div>
<p class="sub">★ 진단 문제 글 = 10분 진단에 나올 수 있는 문제(쉬움·보통). 「문제 글 전체」와 겹칩니다. 녹음이 없는 문장은 앱에서 기기 음성으로 읽습니다.<br>하루 녹음 한도는 100회이고 오후 5시쯤 다시 채워집니다. 순서: 진단 문제 → 아이 진도 단원(문제 글·쉬운 말·힌트 → 그림 풀이) → 다음 단원.</p>
<p class="sub">최근 기록: ${log.slice(-3).map(l => l.replace(/</g, '&lt;')).join(' · ')}</p>
</main></body></html>`;
writeFileSync(join(ROOT, '녹음_진행상황.html'), html);
console.log(`진단 ${dHave}/${dTot}, 전체 ${have.size}/${all.size}`);
