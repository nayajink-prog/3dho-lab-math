// 문제 읽기 녹음(pages/voiceq) 숫자 검수: 받아쓰기(아라비아 숫자로)에서 숫자 순서를 뽑아 원문 숫자 순서와 비교한다.
// 두 번 받아써서 두 번 다 다르면 녹음을 빼고(index에서 제거·파일 삭제) 기기 음성으로 읽게 한다. 빠진 문장은 다음 make_qvoice 실행 때 다시 만든다.
// 통과한 키는 qverified.json에 남겨 다시 검사하지 않는다.
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), Q = join(existsSync(join(HERE, '..', 'pages')) ? join(HERE, '..', 'pages') : join(HERE, '..'), 'voiceq') /* 저장소에서는 루트 */;
const apiKey = readFileSync(join(homedir(), '.secrets', 'gemini_api_key.txt'), 'utf8').trim().replace(/^['"]|['"]$/g, '');
const T = JSON.parse(readFileSync(join(HERE, 'qvoice_texts.json'), 'utf8'));
const idxF = join(Q, 'index.json'), idx = JSON.parse(readFileSync(idxF, 'utf8'));
const vF = join(HERE, 'qverified.json'), ver = existsSync(vF) ? JSON.parse(readFileSync(vF, 'utf8')) : {};
// 분수 표기 차이 맞추기: 원문 'N분의 M'과 받아쓰기 'M/N'이 같은 순서가 되게 둘 다 'M/N'으로 바꾼 뒤 숫자를 뽑는다
const nums = s => (s.replace(/(\d),(\d)/g, '$1$2').replace(/(\d+)\s*분의\s*(\d+)/g, '$2/$1').match(/\d+(?:\.\d+)?/g) || []).join(' ');
const fF = join(HERE, 'qverify_fail.json'), fails = existsSync(fF) ? JSON.parse(readFileSync(fF, 'utf8')) : {};
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function stt(k) {
  for (let t = 0; t < 4; t++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.STT_MODEL || 'gemini-3.8-flash'}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: 'audio/mp3', data: readFileSync(join(Q, k + '.mp3')).toString('base64') } }, { text: '이 한국어 음성을 들리는 그대로 받아써. 숫자는 모두 아라비아 숫자로 써(예: 사분의 삼 → 4분의 3, 일곱 조각 → 7조각, 영 점 이오 → 0.25). 받아쓴 글만 출력.' }] }] }) });
    if (r.status === 429) { if (/per.?day|PerDay/i.test(await r.text())) return 'DAY'; await sleep(30000); continue; }
    if (!r.ok) { await sleep(3000); continue; }
    const j = await r.json(); return j.candidates?.[0]?.content?.parts?.map(p => p.text).join('').trim() || '';
  }
  return null;
}

const todo = Object.keys(idx).filter(k => !ver[k] && T[k]);
console.log(`검수할 녹음 ${todo.length}개`);
let pass = 0, drop = 0, stop = false;
const CONC = Number(process.env.CONC || 4); // 동시 받아쓰기 수(유료 등급은 늘려도 됨)
for (let i = 0; i < todo.length && !stop; i += CONC) {
  await Promise.all(todo.slice(i, i + CONC).map(async k => {
    const want = nums(T[k]);
    let got = await stt(k);
    if (got === 'DAY') { stop = true; return; }
    if (got !== null && nums(got) !== want) got = await stt(k); // 받아쓰기 실수일 수 있어 한 번 더
    if (got === 'DAY') { stop = true; return; }
    if (got === null) return;
    if (nums(got) === want) { ver[k] = 1; pass++; }
    else { delete idx[k]; drop++; fails[k] = nums(got); /* 돈 낸 소리는 지우지 않는다: index에서만 빼고(앱은 기기 음성) 파일은 남겨 둔다 */ console.log(`뺌 ${k}: 원문 [${want}] 들림 [${nums(got)}] ${T[k].slice(0, 40)}`); }
  }));
  writeFileSync(idxF, JSON.stringify(idx)); writeFileSync(vF, JSON.stringify(ver)); writeFileSync(fF, JSON.stringify(fails));
  await sleep(1200);
}
writeFileSync(idxF, JSON.stringify(idx)); writeFileSync(vF, JSON.stringify(ver));
console.log(`끝: 통과 ${pass}, 뺌 ${drop}${stop ? ' (받아쓰기 하루 한도로 중단)' : ''}, 남은 녹음 ${Object.keys(idx).length}`);
