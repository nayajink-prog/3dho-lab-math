// qjudge.mjs v1.1 — 성우 녹음 검수: 원문과 소리를 함께 주고 "빠짐없이 그대로 읽었나(O/X)"를 판정(Batch API, 요금 절반)
// 받아쓰기 숫자 비교(qverify)는 "세 면→3면", "%" 같은 표기 차이를 오류로 잡고, 문장 끝이 잘린 것은 놓쳐서 바꿨다.
// - 묶음에서 잘라 낸 녹음(잘림·옆 문장 섞임 위험): gemini-3.5-flash 생각 켬(시험 10/10 정확)
// - 한 문장씩 만든 녹음(잘림 위험 없음): gemini-3.5-flash 생각 최소(토큰 절반)
// Rev1.2(2027-01-02): 무료 검수(qfree.py)에서 보류된 것만 맡기고, 승인받은 개수를 --count=개수 로 적어야 맡긴다
// 사용: node voice_tools/qjudge.mjs --count=500 # 맡기고 기다렸다 결과 반영(중간에 끊기면 다시 실행하면 이어받음)
// 결과: 통과 → qverified.json + index.json에 추가, 불합격 → qverify_fail.json(이유)(파일은 지우지 않음)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), Q = join(ROOT, 'voiceq');
const MODEL = 'gemini-3.5-flash', API = 'https://generativelanguage.googleapis.com/v1beta/';
const H = { 'Content-Type': 'application/json', 'x-goog-api-key': 'proxy-injected' };
const rd = (f, d) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d;
const T = rd(join(HERE, 'qvoice_texts.json'), {});
const idxF = join(Q, 'index.json'), idx = rd(idxF, {});
const vF = join(HERE, 'qverified.json'), ver = rd(vF, {});
const fF = join(HERE, 'qverify_fail.json'), fails = rd(fF, {});
const jF = join(HERE, 'qjudge_jobs.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const JOB = 200;

// 한 문장씩 만든 녹음 = baa6837(묶음 회수 마지막) 뒤에 새로 더해진 mp3
const single = new Set(execSync('git log --diff-filter=A --name-only --format= baa6837..HEAD -- voiceq', { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\n').filter(f => f.endsWith('.mp3')).map(f => f.slice(7, -4)));

// Rev1.1: 한 단어(통과/불합격)로만 답하게 하고 생각을 끈다(생각 토큰도 출력 요금). THINK 환경변수로 끄는 방식 고르기(budget0 | minimal)
const ask = t => `원문: ${t}\n\n이 음성이 원문을 빠짐없이 그대로 읽었는지 판정해. 숫자 표기(3/세/삼, 1/한), 기호(%/퍼센트, 괄호), 띄어쓰기·문장부호 차이는 무시해. 숫자 값이 다르거나, 낱말이 빠지거나 더해졌거나, 끝이 잘렸거나, 다른 문장을 읽었으면 불합격. "통과" 또는 "불합격" 한 단어만 답해.`;
const THINK = process.env.THINK === 'minimal' ? { thinkingLevel: 'minimal' } : { thinkingBudget: 0 };
const req = k => ({ contents: [{ parts: [{ inlineData: { mimeType: 'audio/mp3', data: readFileSync(join(Q, k + '.mp3')).toString('base64') } }, { text: ask(T[k]) }] }],
  generationConfig: { temperature: 0, maxOutputTokens: 8, thinkingConfig: THINK } });

let jobs = rd(jF, []);
if (!jobs.length || jobs.every(j => j.done)) {
  // 검수 대기 = qpending.json 키 중 아직 판정 안 된 것(index.json에는 통과한 녹음만 넣는다)
  const pend = rd(join(HERE, 'qpending.json'), { keys: [] }).keys;
  const free = rd(join(HERE, 'qfree.json'), {}), wait = pend.filter(k => !ver[k] && !fails[k] && T[k] && existsSync(join(Q, k + '.mp3')));
  const CNT = Number((process.argv.find(a => a.startsWith('--count=')) || '').slice(8)) || 0, held = wait.filter(k => free[k] && !free[k][0]), todo = held.slice(0, CNT);
  console.log(`검수 대기 ${wait.length}개 · 무료 검수 전 ${wait.filter(k => !free[k]).length}개 · 무료 검수에서 보류 ${held.length}개`);
  if (!todo.length) { console.log('맡기지 않음. 무료 검수(qfree.py)를 먼저 하고, 승인받은 개수를 --count=개수 로 적어 다시 실행'); process.exit(0); }
  console.log(`검수할 녹음 ${todo.length}개 (한 문장 ${todo.filter(k => single.has(k)).length}, 묶음 잘라 냄 ${todo.filter(k => !single.has(k)).length})`);
  jobs = [];
  let full = false;
  for (let i = 0; i < todo.length && !full; i += JOB) {
    const ks = todo.slice(i, i + JOB);
    for (let t = 0; ; t++) {
      const r = await fetch(`${API}models/${MODEL}:batchGenerateContent`, { method: 'POST', headers: H, body: JSON.stringify({ batch: { display_name: `qjudge-${i / JOB}`, input_config: { requests: { requests: ks.map(k => ({ request: req(k), metadata: { key: k } })) } } } }) });
      if (r.ok) { jobs.push({ name: (await r.json()).name, keys: ks }); break; }
      console.log(`  맡기기 실패 ${r.status}: ${(await r.text()).slice(0, 160)}`);
      if (r.status === 403) { writeFileSync(jF, JSON.stringify(jobs)); process.exit(1); }
      if (t >= 2) { full = true; break; } // 배치 대기열 한도(429): 맡긴 것부터 받고, 나머지는 다음 실행 때 맡긴다
      await sleep(30000);
    }
    writeFileSync(jF, JSON.stringify(jobs));
  }
  console.log(`배치 작업 ${jobs.length}개로 맡김${full ? ' (대기열 한도로 일부만, 다시 실행하면 나머지)' : ''}`);
}

let pass = 0, drop = 0, tokIn = 0, tokOut = 0;
for (const job of jobs) {
  if (job.done) continue;
  let d;
  for (;;) {
    const r = await fetch(`${API}${job.name}`, { headers: H });
    if (r.ok) { d = await r.json(); if (/SUCCEEDED|FAILED|CANCELLED|EXPIRED/.test(d.metadata?.state || '')) break; }
    else if (r.status === 403) { console.log('403(지출 상한?) → 멈춤. 다시 실행하면 이어받음'); process.exit(1); }
    await sleep(20000);
  }
  for (const [j, x] of (d.response?.inlinedResponses?.inlinedResponses || []).entries()) {
    const k = x.metadata?.key || job.keys[j], u = x.response?.usageMetadata;
    if (u) { tokIn += u.promptTokenCount || 0; tokOut += (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0); }
    const txt = (x.response?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (/^(O\b|O$|통과)/.test(txt)) { ver[k] = 1; idx[k] = 1; delete fails[k]; pass++; } // 통과하면 앱 재생 목록에 넣는다
    else if (/^(X|불합격)/.test(txt)) { delete idx[k]; fails[k] = txt.split('\n').slice(1).join(' ').slice(0, 120) || '불합격'; drop++; }
  }
  job.done = true; job.state = d.metadata?.state;
  writeFileSync(jF, JSON.stringify(jobs)); writeFileSync(idxF, JSON.stringify(idx)); writeFileSync(vF, JSON.stringify(ver)); writeFileSync(fF, JSON.stringify(fails));
  console.log(`${job.name.slice(-8)} ${job.state}: 누적 통과 ${pass} 불합격 ${drop} (토큰 입력 ${tokIn} 출력 ${tokOut})`);
}
console.log(`끝: 통과 ${pass}, 불합격 ${drop}(index에서 뺌, 파일은 둠), 토큰 입력 ${tokIn} 출력 ${tokOut}`);
