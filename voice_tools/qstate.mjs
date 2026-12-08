// qstate.mjs v1.0 — 성우 녹음 진행 상태를 voice_tools/qstate.json에 남긴다(다음 날 이어서 시작할 위치)
// make_qvoice.mjs와 같은 순서(고정 문장 → u1 … u16, 단원 안: 문제 글·쉬운 말·힌트 → 그림 풀이)로 남은 개수를 센다.
// 사용: node voice_tools/qstate.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGES = existsSync(join(HERE, '..', 'pages')) ? join(HERE, '..', 'pages') : join(HERE, '..');
const ctx = vm.createContext({});
vm.runInContext(readFileSync(join(PAGES, 'gen.js'), 'utf8') + ';globalThis.G=G;', ctx);
const { G } = ctx;
const norm = t => t.replace(/\s+/g, ' ').trim(), key = t => G.hash(norm(t)).toString(36);
const rd = f => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
const Q = rd(join(PAGES, 'voiceq', 'index.json')), V = rd(join(PAGES, 'voice', 'index.json'));
const has = t => Q[key(t)] || V[key(t)];

const seen = new Set(), rows = [];
const fixed = JSON.parse(readFileSync(join(HERE, 'fixed_texts.json'), 'utf8')).map(norm);
fixed.forEach(t => seen.add(t));
rows.push({ part: '고정', total: fixed.length, left: fixed.filter(t => !has(t)).length });
for (const u of G.UNITS) {
  const first = [], later = [];
  for (const lv of ['easy', 'mid', 'hard']) for (let i = 0; i < 60000; i++) {
    const p = G.make(u.id, lv, (i * 2654435761) >>> 0);
    // u16 보통·어려움 문제 글은 그래프 비율 조합이 끝없이 늘어나 녹음하지 않는다(기기 음성)
    first.push(...(u.id === 'u16' && lv !== 'easy' ? [] : [p.q]), p.easy, '힌트. ' + p.hint1); p.steps.forEach(s => later.push(s.say));
  }
  const pick = arr => { const out = []; for (let t of arr) { t = norm(G.speech(t)); if (t.length > 2 && !seen.has(t)) { seen.add(t); out.push(t); } } return out; };
  const f = pick(first), l = pick(later);
  rows.push({ part: u.id, title: u.title, total: f.length + l.length, left: f.filter(t => !has(t)).length + l.filter(t => !has(t)).length,
    leftFirst: f.filter(t => !has(t)).length, leftSteps: l.filter(t => !has(t)).length });
}
const next = rows.find(r => r.left > 0);
const st = { date: new Date().toISOString(), voiceq: Object.keys(Q).length, left: rows.reduce((a, r) => a + r.left, 0),
  next: next ? `${next.part}${next.title ? ' ' + next.title : ''}${next.leftFirst !== undefined ? (next.leftFirst ? ' (문제 글·쉬운 말·힌트부터)' : ' (그림 풀이)') : ''}` : '끝', rows };
writeFileSync(join(HERE, 'qstate.json'), JSON.stringify(st, null, 1));
console.log(`진행 상태: voiceq ${st.voiceq}개, 남은 ${st.left}개, 다음 시작 ${st.next}`);
