/* 3Dho LAB 수학 — 화면과 기록 */
'use strict';
// 앱 버전 = changelog.js 맨 위 줄(설정 화면에 표시). 고칠 때마다 changelog.js에 한 줄 추가하고 sw.js 캐시 버전도 올린다
const APP_VER = (typeof CHANGELOG !== 'undefined' && CHANGELOG[0] && CHANGELOG[0].v) || 'v?';

/* ===== 아빠의 마음 (아빠가 고칠 문장) ===== */
const DAD = [
  { title: '앞으로 이렇게 공부할 거야', audio: 'audio/dad1.mp3', lines: [
    '매일 종이 한 장, 문제 10개만 풀면 돼.',
    '모르면 앱에서 눌러 봐. 그림으로 천천히 알려 줄 거야.',
    '틀린 문제는 며칠 뒤에 다시 와. 그때 맞히면 진짜 내 것이 된 거야.',
    '일주일에 세 번은 아빠랑 10분 통화하고, 주말엔 네가 아빠한테 그림으로 가르쳐 줘.'] },
  { title: '이런 마음이면 좋겠어', audio: 'audio/dad2.mp3', lines: [
    '틀려도 괜찮아. 틀린 문제가 제일 좋은 선생님이야.',
    '천천히 가도 괜찮아. 어제보다 한 칸만 가면 돼.',
    '모르는 건 부끄러운 게 아니야. 누르면 되는 거야.',
    '혼자 하는 게 아니야. 아빠가 매일 보고 있어.'] },
  { title: '이건 아빠가 만들었어', audio: 'audio/dad3.mp3', lines: [
    '네가 "혼자 자신 없다"고 했을 때, 아빠는 그 말이 고마웠어. 솔직하게 말해 줬으니까.',
    '그래서 아빠가 김해에 있어도 네 옆에 있을 수 있는 방법을 만들었어.',
    '이 앱은 시험 점수를 위한 게 아니야. 네가 "아, 이거 알겠다!" 하는 순간을 위해서 만들었어.',
    '아빠는 네가 해낼 거라고 믿어. 우리 같이 해 보자.'] }
];

/* ===== 저장 ===== */
// 관리자 앱이 띄우는 모드: ?view=admin 보기 전용(아이 상태 스냅샷, 저장·전송 없음) / ?view=test 시험 모드(별도 저장 키, 전송 없음)
const VIEW = (() => { try { const v = new URLSearchParams(location.search).get('view'); return v === 'admin' || v === 'test' ? v : ''; } catch (e) { return ''; } })();
const KEY = VIEW === 'test' ? 'm3dho-test' : 'm3dho-v1';
let S = (() => {
  if (VIEW === 'admin') { try { return JSON.parse(JSON.stringify(window.parent.ADMIN_STATE || {})); } catch (e) { return {}; } }
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
})();
S.profiles = S.profiles || []; S.set = Object.assign({ tts: true, rate: 0.9, url: '', key: '' }, S.set || {}); S.queue = S.queue || [];
if (VIEW) { S.set.url = ''; S.set.key = ''; S.queue = []; }
if (VIEW) try { document.documentElement.classList.add('vw-' + VIEW); } catch (e) { } // 관리 앱 프레임 안: 바깥 여백을 줄여 폭을 넓게(index.html .vw-admin) // 보기 전용·시험 모드는 시트로 아무것도 보내지 않는다
const save = () => { if (VIEW === 'admin') return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족해요. 그림 갤러리를 조금 지워 주세요.'); } };
const P = () => S.profiles.find(p => p.id === S.cur);
// 단원이 늘어나면 예전 프로필에 칸을 채운다. 앞 단원이 다 끝났으면 다음 단원을 연다.
(S.profiles || []).forEach(p => {
  let add = false; G.UNITS.forEach(u => { if (!p.units[u.id]) { p.units[u.id] = { st: 'locked', days: 0, tries: 0 }; add = true; } });
  if (add && p.diag && !G.UNITS.some(u => ['open', 'learn'].includes(p.units[u.id].st))) { const n = G.UNITS.find(u => p.units[u.id].st === 'locked'); if (n) p.units[n.id].st = 'open'; }
  if (add) save();
});
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const H = G.html;
const U = id => G.UNITS.find(u => u.id === id);

/* ===== 날짜 ===== */
const ds = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ds(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ds(d); };
const md = s => { const [, m, d] = s.split('-'); return `${+m}월 ${+d}일`; };

/* ===== 음성 ===== */
let VOICE = null;
// 기기 음성: 자연스러운 음성(Natural·Online·Google) 우선, 설정에서 고른 것이 있으면 그것
function pickVoice() { try { const vs = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)); VOICE = vs.find(v => v.name === S.set.voice) || vs.find(v => /natural|online|neural/i.test(v.name)) || vs.find(v => /google/i.test(v.name)) || vs.find(v => /yuna|sunhi|heami/i.test(v.name)) || vs[0] || null; } catch (e) { } }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
// 미리 녹음한 성우 음성(voice/<키>.mp3): 고정 문장은 녹음 파일, 숫자가 바뀌는 문제 글은 기기 음성
let VMAP = null;
fetch('voice/index.json').then(r => r.ok ? r.json() : null).then(j => { VMAP = j; }).catch(() => { });
// 문제 읽기(문제 글·쉬운 말·힌트·그림 풀이) 성우 녹음: voice_tools/make_qvoice.mjs가 진도 순서로 채워 간다. 없는 문장은 기기 음성.
let QMAP = null;
fetch('voiceq/index.json').then(r => r.ok ? r.json() : null).then(j => { QMAP = j; }).catch(() => { });
const vkey = t => G.hash(t.replace(/\s+/g, ' ').trim()).toString(36);
function tts(txt, force) {
  if (!('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'ko-KR'; if (VOICE) u.voice = VOICE; u.rate = S.set.rate || 0.9; speechSynthesis.speak(u); } catch (e) { }
}
function speak(t, force) {
  if (!S.set.tts && !force) return;
  const txt = G.speech(t), k = vkey(txt);
  hush();
  const dir = VMAP && VMAP[k] ? 'voice/' : QMAP && QMAP[k] ? 'voiceq/' : '';
  if (dir) { const a = AUD = new Audio(dir + k + '.mp3'); a.playbackRate = (S.set.rate || 0.9) < 0.95 ? 0.92 : 1; a.play().catch(() => { if (AUD === a) { AUD = null; tts(txt, force); } }); return; }
  tts(txt, force);
}
const hush = () => { try { speechSynthesis.cancel(); } catch (e) { } if (AUD) { AUD.pause(); AUD = null; } };
let AUD = null;
// 아빠 녹음 전용: 재생이 막혀도 성우 목소리로 바꿔 읽지 않는다(예전엔 Kira가 대신 읽었음). 중간에 멈춘 이전 재생의 실패는 무시한다.
function playDad(src, force, blocked) { hush(); if (!S.set.tts && !force) return; const a = AUD = new Audio(src); a.play().catch(() => { if (AUD !== a) return; AUD = null; if (blocked) blocked(); }); }

/* ===== 공통 ===== */
/* 누를 곳 강조: 지금 눌러야 할 것 하나만 반짝 */
function nudge(...els) { document.querySelectorAll('.nudge').forEach(x => x.classList.remove('nudge')); els.flat().forEach(e => { if (e) { e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); } }); }
function shake(e) { if (!e) return; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
function pop(e) { if (!e) return; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function toast(m, ms) { const t = $('#toast'), w = location.hash === '#wrap'; t.classList.toggle('top', w); t.innerHTML = H(m); t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', w ? 1500 : ms || 2600); } // 마무리 화면에서는 위쪽·1.5초(파란 버튼을 가리지 않게)
function sheet(html) { $('#sheetIn').innerHTML = html + `<div class="row" style="margin-top:14px"><button class="ghost" id="shClose">닫기</button></div>`; $('#sheet').classList.add('on'); $('#shClose').onclick = closeSheet; bindWords($('#sheetIn')); }
function closeSheet() { $('#sheet').classList.remove('on'); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
function bindWords(root) { root.querySelectorAll('.w').forEach(s => s.onclick = e => { e.stopPropagation(); showWord(s.dataset.w); }); }
function showWord(w) {
  const g = G.GLOSS[w]; const p = P();
  if (p) { p.words = p.words || {}; p.words[w] = (p.words[w] || 0) + 1; save(); }
  if (RUN) RUN.words.add(w);
  if (!g) { toast(w); return; }
  sheet(`<h2>📖 ${w}</h2><p style="font-size:1.1rem;font-weight:700">${H(g.easy)}</p><div class="player">${g.fig()}</div><p class="sub">예: ${H(g.ex)}</p><button class="ghost sm" id="wSpk">🔊 읽어 줘</button>`);
  $('#wSpk').onclick = () => speak(`${w}. ${g.easy} 예를 들면, ${g.ex}`, true);
  speak(`${w}. ${g.easy}`);
}
// 홈이 아닌 화면 오른쪽 위 「✕ 닫기」 → 홈. 문제 푸는 중(run)·처음 시작·이름 짓기·아빠용 연습지 보기는 빼요(◀ 뒤로는 이전 화면, 닫기는 홈)
function head(back) {
  const h = location.hash.slice(1) || 'home', close = !!(S.profiles && S.profiles.length && S.cur) && !['home', 'run', 'start', 'name', 'printtest'].includes(h) && !h.startsWith('dv/');
  return `<header class="top">${back ? `<button class="ghost sm" data-go="${back}">◀</button>` : ''}<div class="logo">3Dho <b>LAB</b> 수학</div><div class="sp"></div>${close ? '<button class="ghost sm closex" data-go="home" aria-label="닫고 홈으로">✕ 닫기</button>' : ''}<button class="ghost sm" id="ttsBtn" title="읽어주기">${S.set.tts ? '🔊' : '🔇'}</button></header>`;
}
function wire() {
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  const t = $('#ttsBtn'); if (t) t.onclick = () => { S.set.tts = !S.set.tts; save(); t.textContent = S.set.tts ? '🔊' : '🔇'; if (!S.set.tts) hush(); toast(S.set.tts ? '읽어주기 켜짐' : '읽어주기 꺼짐'); };
  bindWords(app);
}
function go(r) { hush(); location.hash = r; }
window.addEventListener('hashchange', route);

/* ===== 캐릭터 (동글 빵) ===== */
// 캐릭터: ChatGPT 표정 시트(캐릭터차_시트_원본.webp)를 voice_tools/slice_sheet.py로 6칸 자른 것
const CHAR_IMG = { smile: 'char/hi.png', hi: 'char/hi.png', wow: 'char/yay.png', yay: 'char/yay.png', think: 'char/think.png', cheer: 'char/cheer.png', oops: 'char/oops.png', explain: 'char/explain.png' };
const fbc = (cls, mood, html) => `<div class="fb ${cls} withc">${charSvg(mood, 52)}<div>${html}</div></div>`;
function charSvg(mood = 'smile', size = 74) {
  return `<img class="chr chr-${mood}" src="${CHAR_IMG[mood] || CHAR_IMG.smile}" width="${size}" height="${size}" alt="" draggable="false">`;
}
const cname = () => (P() && P().char) || '빵빵이';

/* ===== 프로필 ===== */
function newProfile(nick) {
  const id = 'k' + Date.now().toString(36);
  const units = {}; G.UNITS.forEach(u => units[u.id] = { st: 'locked', days: 0, tries: 0 });
  const p = { id, nick, char: '', created: today(), intro: false, diag: null, units, wrong: [], log: {}, gallery: [], words: {}, sets: {} };
  S.profiles.push(p); S.cur = id; save(); return p;
}
function streak(p) { let n = 0, d = today(); if (!p.log[d]) d = addDays(d, -1); while (p.log[d]) { n++; d = addDays(d, -1); } return n; }
function curUnit(p) { return G.UNITS.find(u => ['open', 'learn'].includes(p.units[u.id].st)); }
function dueReviews(p) { return G.UNITS.filter(u => p.units[u.id].st === 'review' && p.units[u.id].due <= today()); }
function openNext(p, uid) { const i = G.UNITS.findIndex(u => u.id === uid); const n = G.UNITS[i + 1]; if (n && p.units[n.id].st === 'locked') p.units[n.id].st = 'open'; }
function firstWeek(p) { return addDays(p.created, 7) > today(); }

/* ===== 문제 묶음 ===== */
const H32 = s => G.hash(s);
function itemsFor(p, kind, uid) {
  const L = [];
  const mk = (u, lv, tag) => L.push({ u, lv, seed: H32(`${p.id}|${kind}|${u}|${tag}|${p.units[u] ? p.units[u].tries : 0}`) });
  if (kind === 'diag') G.UNITS.filter(u => !u.part).forEach(u => { mk(u.id, 'easy', 1); mk(u.id, 'mid', 2); });
  if (kind === 'preview') ['easy', 'easy', 'mid', 'mid', 'hard'].forEach((lv, i) => mk(uid, lv, 'p' + i));
  if (kind === 'check') ['easy', 'easy', 'easy', 'easy', 'mid', 'mid', 'mid', 'mid', 'hard', 'hard'].forEach((lv, i) => mk(uid, lv, 'c' + i));
  if (kind === 'review') ['easy', 'easy', 'mid', 'mid', 'hard'].forEach((lv, i) => mk(uid, lv, 'r' + i + today()));
  if (kind === 'udiag') { ['easy', 'easy', 'easy', 'mid', 'mid', 'mid', 'hard', 'hard', 'hard', 'mid'].forEach((lv, i) => mk(uid, lv, 'ud' + i)); L[9].es = essayStage(p); }
  return uniq(L);
}
// 한 묶음 안에 같은 문제가 두 번 나오지 않게
function uniq(items) {
  const seen = new Set();
  items.forEach(it => {
    for (let k = 0; k < 30; k++) { const pr = G.make(it.u, it.lv, it.seed, it.es, it.th), q = pr.q; if (!seen.has(q) && (!it.wt || k === 29 || pr.t === it.wt)) { seen.add(q); break; } /* wt: 유형 지정 복습은 같은 유형으로만 바꾼다 */ it.seed = (Math.imul(it.seed, 31) + 7) >>> 0; }
  });
  return items;
}
// 단원 확인 도전이 열리는 오늘의 문제 일수(2 → 4: 단원당 5~6일, 개념을 충분히 다지고 넘어가기)
const CHECK_DAYS = 4;
/* ===== 다지는 중 → 다음 단원 (12/21 승인) =====
   '다지는 중' 단원에서 오늘의 문제를 연속 2번 90% 이상(혼자 맞힘 기준) + 힌트 1개까지(12/24 변경, 전엔 0개)로 끝내면 그 단원은 완료로 보고 다음 단원으로 넘어간다.
   '연속'은 오늘의 문제를 푼 날 기준(일요일 쉬는 날이 끼어도 끊기지 않음). 조건을 못 채운 날이 있으면 0부터 다시.
   안전장치: 그 단원에서 헷갈렸던 유형(빠른 점검 firm.types) 2개까지를 복습 목록(p.wrong, 유형 지정 t)에 넣어 다음 오늘의 문제에 섞는다. */
const FIRM_PASS = { days: 2, rate: 0.9, maxHints: 1 }; // 12/24 차장님: 혼자 맞힘 90% 이상이면 힌트 1개까지 허용
function firmAdvance(p, uid, rate, hints, d) {
  const U0 = p.units[uid];
  if (PROG.unitState(U0) !== '다지기') return null;
  const ok = rate >= FIRM_PASS.rate && hints <= FIRM_PASS.maxHints, fs = U0.fstreak || { n: 0 };
  if (fs.last === d) return { n: fs.n, passed: false }; // 같은 날 두 번 세지 않는다
  U0.fstreak = { n: ok ? fs.n + 1 : 0, last: d };
  if (U0.fstreak.n < FIRM_PASS.days) return { n: U0.fstreak.n, passed: false };
  return firmPass(p, uid, d);
}
// 다지기 통과 처리: 헷갈린 유형 2개까지 복습 목록에 넣고, 단원 완료, 다음 단원 열기
function firmPass(p, uid, d) {
  const U0 = p.units[uid], types = ((U0.firm && U0.firm.types) || []).slice(0, 2);
  types.forEach(t => p.wrong.push({ id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), u: uid, lv: lvForType(uid, t), t, stage: 0, due: addDays(d, 1), firm: 1 }));
  U0.st = 'done'; U0.viaDiag = false; U0.badge = false; U0.firmPass = { date: d, types }; delete U0.firm; delete U0.reopened; delete U0.fstreak;
  if (!curUnit(p)) { const nx = G.UNITS.find(u => p.units[u.id].st === 'locked'); if (nx) p.units[nx.id].st = 'open'; }
  return { n: FIRM_PASS.days, passed: true, next: curUnit(p) };
}
/* ===== 단원 진단 (12/21 승인, B안) =====
   u5~u16은 단원이 열리면 「단원 진단」 10문제(쉬움 3·보통 3·어려움 3 계산 + 서술형 1)를 먼저 푼다. 힌트 없음.
   혼자 맞힘 9개 이상(서술형 ④ 답 포함)이면 '진단 통과'로 완료하고 다음 단원을 연다(빠른 점검은 다시 하지 않음).
   못 넘으면 지금처럼 그림 설명 → 미리보기 → 오늘의 문제(연습) → 단원 확인. 서술형은 통과·불통과 모두 아빠 검토로 보낸다.
   하루 1단원까지(통과해서 열린 다음 단원 진단은 내일). 다지는 중 규칙(firmAdvance)과는 대상이 달라 겹치지 않는다. */
const UD = { from: 5, pass: 9, perDay: 1 };
const udUnit = u => !!u && u.no >= UD.from;
function udOffer(p, u) { const o = u && p.units[u.id]; return !!(o && udUnit(u) && o.st === 'open' && !o.ud && PROG.unitState(o) !== '다지기'); }
const udToday = p => (p.udLog || []).filter(x => x === today()).length;
// 유형마다 나오는 난이도가 정해져 있어(예: 1단원 '분모가 다를 때'는 어려움에서만) 그 유형이 나오는 난이도를 찾는다. 보통 → 쉬움 → 어려움 순
function lvForType(u, t) { for (const lv of ['mid', 'easy', 'hard']) for (let k = 1; k < 60; k++) if (G.make(u, lv, Math.imul(k, 2654435761) >>> 0).t === t) return lv; return 'mid'; }
// 12/23·12/29 소급(12/30 차장님 승인, 한 번만): 두 날 모두 새 기준(혼자 90%·힌트 1개까지) 통과였는데 옛 기준으로 0이 저장됐다.
// '다지는 중' 단원이고 fstreak.last가 12/29·n이 0일 때만 다지기 통과로 처리(firmPass 그대로). last가 다르면(12/30 이후 새 기록이 먼저 쌓였으면) 아무것도 안 함
// p.mig.f1229 표시로 다시 돌지 않는다. 넘어간 경우 홈에 한 번 안내(p.mig.f1229note)
const MIG1229_NOTE = (f, n) => `규칙이 바뀌어서 12월 23일과 29일이 모두 성공이 됐어요. ${f.no}단원 다지기 끝! 하던 ${n.no}단원으로 돌아왔어요.`; // 12/30 차장님 승인 문구
function firmMig1229(p) {
  p.mig = p.mig || {}; if (p.mig.f1229) return;
  p.mig.f1229 = 1;
  const u = G.UNITS.find(x => { const o = p.units[x.id], f = o && o.fstreak; return f && PROG.unitState(o) === '다지기' && f.last === '2026-12-29' && f.n === 0; });
  const studied = p.log && p.log['2026-12-23'] && p.log['2026-12-29']; // 두 날 모두 오늘의 문제를 푼 기록이 있어야
  if (u && studied) { const r = firmPass(p, u.id, today()); if (r.next) p.mig.f1229note = { from: u.id, to: r.next.id };
    const s0 = p.sets && p.sets.daily; if (s0 && s0.date === today() && s0.u === u.id && !s0.done) delete p.sets.daily; } // 오늘 이미 만든 1단원 세트는 새 단원으로 다시 만든다
  save();
}
// 복습 목록에 유형(t)이 정해진 문제: 그 유형이 나오는 씨앗을 찾는다(못 찾으면 원래 씨앗)
function seedForType(u, lv, t, s0) { if (!t) return s0; let s = s0; for (let k = 0; k < 80; k++) { if (G.make(u, lv, s).t === t) return s; s = (Math.imul(s, 31) + 7) >>> 0; } return s0; }
// 지난 단원: 통과(복습 대기)했거나 배지를 받은 단원(진단으로 건너뛴 단원 포함). 지금 단원은 빼고.
const pastUnits = (p, cur) => G.UNITS.filter(u => u.id !== cur && (p.units[u.id].badge || ['review', 'done'].includes(p.units[u.id].st)));
// 잊을 때쯤 한 번 더: 통과한 지 7일·21일이 된 지난 단원(오래된 것부터). 통과한 날(pd)이 없으면 다지기·빠른 점검·진단 날짜, 그것도 없으면 오늘부터 센다
// sp = {n: 한 번수, last: 마지막 날}. 늦게 시작해도 두 번 사이는 7일 이상. 세트를 끝낸 날에만 센다(finish)
function spacedDue(p, past, d) {
  return past.map(u => { const o = p.units[u.id]; o.pd = o.pd || (o.firmPass || o.qc || {}).date || (o.viaDiag && p.diag && p.diag.date) || d; const n = (o.sp || {}).n || 0;
    return { u, pd: o.pd, due: n === 0 ? addDays(o.pd, 7) <= d : n === 1 ? addDays(o.pd, 21) <= d && addDays(o.sp.last, 7) <= d : false }; }).filter(x => x.due).sort((a, b) => a.pd < b.pd ? -1 : a.pd > b.pd ? 1 : 0).map(x => x.u);
}
// 추가 연습지 10문제: 지난 단원 4(보통) + 이번 단원 보통 3·어려움 3. 지난 단원이 없으면 이번 단원 보통 5·어려움 5.
// 씨앗 하나(xs)로 모두 다시 만들 수 있어 연습지 링크(#dv)에 짧게 담는다.
function extraItems(uid, past, xs) {
  const R = G.rng(xs), its = [];
  const pu = past.map(u => u.id || u);
  if (pu.length) for (let i = 0; i < 4; i++) its.push({ u: pu[Math.floor(R() * pu.length)], lv: 'mid' });
  (pu.length ? ['mid', 'mid', 'mid', 'hard', 'hard', 'hard'] : ['mid', 'mid', 'mid', 'mid', 'mid', 'hard', 'hard', 'hard', 'hard', 'hard']).forEach(lv => its.push({ u: uid, lv }));
  its.forEach((it, i) => { it.seed = G.hash(`${xs}|x|${i}`); });
  return uniq(its);
}
function extraSet(p, set) {
  if (!set.extra) { // 예전에 만든 오늘의 문제에도 처음 출력할 때 붙인다
    const xs = H32(`${p.id}|x|${set.date}|${set.u}`), pu = pastUnits(p, set.u).map(u => u.id);
    set.extra = { label: set.label + '+', xs, pu, items: extraItems(set.u, pu, xs) }; save();
  }
  return set.extra;
}
// 서술형 단계: 푼 날 0~6 → 1(예시 따라 쓰기), 7~13 → 2(②·④ 채워 줌), 14~ → 3(다섯 칸 모두)
const essayStage = p => { const n = ((p.essay && p.essay.days) || []).length; return n < 7 ? 1 : n < 14 ? 2 : 3; };
const ES_STAGE = { 1: '1단계 · 예시 보고 따라 쓰기', 2: '2단계 · 식이 적혀 있어요', 3: '3단계 · 다섯 칸 모두 써요' };
const ES_CHK = ['① 구하는 것을 썼어요', '② 식을 썼어요', '③ 계산 과정을 썼어요', '④ 답에 단위를 붙였어요', '⑤ 이유를 한 줄 썼어요'];
function todaySet(p) {
  const d = today();
  if (p.sets.daily && p.sets.daily.date === d) return p.sets.daily;
  const u = curUnit(p); if (!u || p.units[u.id].st !== 'learn') return null;
  const day = p.units[u.id].days + 1;
  const items = [];
  p.wrong.filter(w => w.due <= d).slice(0, 3).forEach((w, i) => items.push({ u: w.u, lv: w.lv, seed: seedForType(w.u, w.lv, w.t, H32(`${p.id}|w|${d}|${i}`)), wi: w.id, ...(w.t ? { wt: w.t } : {}) }));
  // 10문제(쉬움3·보통5·어려움2). 전날 90% 이상이면 어려움 +1(쉬움부터 뺌), 60% 이하면 어려움 -1(쉬움으로).
  const adj = p.lvAdj || 0, hardN = Math.max(0, Math.min(5, 2 + adj)), easyN = adj < 0 ? 3 - adj : Math.max(0, 3 - adj), midN = 10 - easyN - hardN;
  const plan = [...Array(easyN).fill('easy'), ...Array(midN).fill('mid'), ...Array(hardN).fill('hard')];
  // 10문제 중 2문제는 지난 단원에서(잊지 않게). 지난 단원이 없으면(첫 단원) 기존대로 10문제 모두 이번 단원.
  const past = pastUnits(p, u.id);
  const mix = past.length ? 2 : 0;
  for (let k = 0; k < mix; k++) { const i = plan.indexOf(k === 0 && plan.includes('easy') ? 'easy' : 'mid'); plan.splice(i >= 0 ? i : 0, 1); }
  plan.forEach((lv, i) => items.push({ u: u.id, lv, seed: H32(`${p.id}|d|${u.id}|${day}|${i}`) }));
  const sp = spacedDue(p, past, d); // 잊을 때쯤 된 단원이 먼저, 없으면 전처럼 무작위
  for (let k = 0; k < mix; k++) { const sd = H32(`${p.id}|dp|${d}|${k}`), s = sp[k]; items.push({ u: (s || past[sd % past.length]).id, lv: 'mid', seed: sd, past: true, ...(s ? { sp: 1 } : {}) }); }
  // 서술형 1문제: 이번 단원 보통(없으면 마지막) 문제 하나를 바꿔 맨 뒤로. 단계는 서술형을 푼 날 수로(7일=1주)
  { let k = items.map((x, i) => x.u === u.id && !x.wi && !x.past && x.lv === 'mid' ? i : -1).filter(i => i >= 0).pop(); if (k == null) k = items.map((x, i) => x.u === u.id && !x.wi && !x.past ? i : -1).filter(i => i >= 0).pop();
    if (k != null) { const e = items.splice(k, 1)[0]; items.push({ ...e, es: essayStage(p) }); } }
  { const done = G.THINK_UNITS.filter(id => ['완료', '진단'].includes(PROG.unitState(p.units[id])));
    const k = items.map((x, i) => x.u === u.id && !x.wi && !x.past && !x.es ? i : -1).filter(i => i >= 0).pop();
    if (done.length && k != null) { const sd = H32(`${p.id}|th|${d}`); items.splice(k, 1); items.splice(items.length - 1, 0, { u: done[sd % done.length], lv: 'mid', seed: sd, th: 1 }); } }
  // 🔁 복습 날(단원 확인 통과 3일 뒤): 「3일 뒤 복습」 5문제를 세트 맨 앞에 → 끝내야 오늘의 문제로. 오늘의 문제는 계산 문제에서 5개 줄임(서술형·생각 문제·다시 볼 문제는 그대로)
  const rvU = dueReviews(p)[0];
  if (rvU) {
    for (let k = 0; k < 5; k++) { const pick = ['past', 'easy', 'mid', 'hard'].map(t => items.map((x, i) => !x.es && !x.th && !x.wi && (t === 'past' ? x.past : !x.past && x.lv === t) ? i : -1).filter(i => i >= 0).pop()).find(i => i != null); if (pick == null) break; items.splice(pick, 1); }
    items.unshift(...itemsFor(p, 'review', rvU.id).map(x => ({ ...x, rv: rvU.id })));
  }
  p.sets.daily = { date: d, kind: 'daily', u: u.id, label: `${u.no}-${String(day).padStart(2, '0')}`, items: uniq(items), done: false, ...(rvU ? { rv: rvU.id } : {}) };
  if (rvU) sendRow({ date: d, nick: p.nick, kind: '복습 날', unit: rvU.title, label: `${rvU.no}단원`, correct: '', half: '', total: 5, score: '', hints: '', mins: '', words: '', note: `${rvU.no}단원 3일 뒤 복습 5문제 + 오늘의 문제` });
  extraSet(p, p.sets.daily);
  save();
  sendRow({ date: d, nick: p.nick, kind: '연습지', unit: u.title, label: p.sets.daily.label, correct: '', half: '', total: p.sets.daily.items.length, score: '', hints: '', mins: '', words: '', note: dadLink(p.sets.daily) });
  return p.sets.daily;
}

/* ===== 풀기 ===== */
let RUN = null;
const KIND = { concept: '개념 카드', udiag: '단원 진단', diag: '10분 진단', preview: '미리보기', daily: '오늘의 문제', check: '단원 확인', review: '3일 뒤 복습', similar: '비슷한 문제', extra: '추가 연습', quick: '빠른 점검', focus: '집중 연습' };
// 문제 글 읽어 주기(🔊·처음 자동 읽기): 기본 끔(12/21 차장님). 문제 글은 성우 녹음 범위에서 빠짐. 나중에 저학년 모드에서만 S.set.readQ = true
const readQ = () => S.set.readQ === true;
function startRun(kind, uid, items, label) {
  RUN = { kind, u: uid, label: label || '', items: items.map(x => ({ ...x })), i: 0, res: [], words: new Set(), t0: Date.now() };
  go('run');
}
function routeRun() {
  if (!RUN) return go('home');
  if (RUN.i >= RUN.items.length) return finishRun();
  const it = RUN.items[RUN.i];
  const pr = G.make(it.u, it.lv, it.seed, it.es, it.th);
  const st = { tries: 0, hint: false, sol: false, done: false, t: Date.now(), sel: null };
  const scored = RUN.items.filter(x => !x.extra);
  const noHelp = RUN.kind === 'diag' || RUN.kind === 'quick' || RUN.kind === 'udiag';
  app.innerHTML = head('home') + `
  ${focusTimerUi(it)}<div class="prog">${RUN.items.map((x, i) => `<i class="${i < RUN.i ? (RUN.res[i] ? (RUN.res[i].sc === 1 ? 'ok' : RUN.res[i].sc > 0 ? 'half' : 'no') : '') : i === RUN.i ? 'cur' : ''}"></i>`).join('')}</div>
  <p class="sub">${KIND[RUN.kind]}${RUN.label ? ' · ' + RUN.label : ''} · ${it.extra ? '연습' : `문제 ${RUN.items.slice(0, RUN.i + 1).filter(x => !x.extra).length} (전체 ${scored.length}개)`}${it.wi ? ' · 🔁 복습' : ''}${it.rv ? ` · ${KIND.review}` : ''} · ${U(it.u).title}</p>${it.wi && !P().wiIntro ? (() => { const q = P(); if (!VIEW) { q.wiIntro = true; save(); } return '<p class="sub wiintro" style="font-weight:700">🔁는 전에 틀린 문제가 새 숫자로 돌아온 거야. 3번 맞히면 졸업!</p>'; })() : ''}
  <div class="card">
    ${pr.es ? `<div class="esb">✍️ 서술형 · ${ES_STAGE[pr.es.stage]}<br><span>종이에 ① 구하는 것 ② 식 ③ 계산 ④ 답(단위) ⑤ 이유를 써요. 여기에는 ④ 답을 넣고, 이어서 ①·②·⑤를 옮겨 써요.</span></div>` : ''}${pr.th ? `<div class="esb thb">🧠 생각 문제 · ${U(it.u).no}단원 ${U(it.u).title}<br><span>답만이 아니라 왜 그런지 내 말로 써요. 종이에 먼저 쓰고 앱 칸에 옮겨 써요.</span></div>` : ''}
    <div class="qbox" id="q">${H(pr.q)}</div>${pr.qfig ? `<div class="qfig">${pr.qfig}</div>` : ''}
    <p class="fmt">📝 ${G.fmtOf(pr)}${pr.es && pr.es.unit ? ` · 단위 ${H(pr.es.unit)}` : ''}</p>
    <div class="helpers">${noHelp ? `<span class="sub">${RUN.kind === 'quick' ? '빠른 점검은' : RUN.kind === 'udiag' ? '새 단원 시험은' : '진단은'} 힌트 없이 풀어요.${RUN.kind === 'udiag' ? ' 9개 맞히면 통과!' : ''} 몰라도 괜찮아요!</span>` : `${askBtnHtml()}<button id="bEasy">🗣️ 무슨 말이야?</button><button id="bPic">🖼️ 그림으로 보여줘</button>`}${readQ() ? '<button id="bSpk">🔊</button>' : ''}</div>
    <div class="easy" id="easy" hidden>${H(pr.easy)}</div>
    <div id="pl"></div>
    <div id="inp">${inputHtml(pr)}</div>
    <div id="fb"></div>
    <div class="row" id="acts"><button class="primary" id="bOk">${pr.inp === 'none' ? '종이에 다 썼어요 ✍️' : '확인'}</button></div>
  </div>`;
  wire();
  const fb = $('#fb'), acts = $('#acts');
  const sk = $('#bSkip'); if (sk) sk.onclick = () => { const x = RUN.items.splice(RUN.i, 1)[0]; RUN.items.splice(RUN.items.length - RUN.items.filter(y => y.th).length, 0, x); routeRun(); };
  if (readQ()) { speak(pr.q); $('#bSpk').onclick = () => speak(pr.q, true); }
  if (!noHelp) {
    $('#bEasy').onclick = () => { const e = $('#easy'); e.hidden = !e.hidden; bindWords(e); if (!e.hidden) speak(pr.easy, true); };
    $('#bPic').onclick = () => { st.hint = true; showPlayer(); };
    const ab = $('#bAsk'); if (ab) ab.onclick = () => askOpen({ u: it.u, label: RUN.label, kind: RUN.kind, q: pr.q, lv: it.lv, seed: it.seed, es: it.es || 0, th: it.th || 0, tried: (() => { const v = [...app.querySelectorAll('#inp input')].map(x => x.value.trim()).filter(Boolean).join(' '); return v ? '내가 쓴 답: ' + v : ''; })() });
  }
  if (pr.inp === 'choice') app.querySelectorAll('.choices button').forEach(b => b.onclick = () => { st.sel = +b.dataset.c; app.querySelectorAll('.choices button').forEach(x => x.classList.toggle('sel', x === b)); });
  const firstInput = app.querySelector('#inp input'); if (firstInput) setTimeout(() => firstInput.focus({ preventScroll: true }), 50);
  app.querySelectorAll('#inp input').forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') $('#bOk').click(); }));
  // 빈 칸 → 확인 버튼 순서로 강조
  const guide = () => { if (st.done) return; const ins = [...app.querySelectorAll('#inp input')]; const need = ins.filter(x => x.name !== 'w' && !x.value.trim()); if (pr.inp === 'choice') nudge(st.sel == null ? null : $('#bOk')); else nudge(need.length ? null : $('#bOk')); };
  app.querySelectorAll('#inp input').forEach(x => { x.addEventListener('input', () => { x.classList.toggle('filled', !!x.value.trim()); pop(x); guide(); }); });
  if (pr.inp === 'choice') app.querySelectorAll('.choices button').forEach(b => b.addEventListener('click', () => { pop(b); guide(); }));
  function showPlayer(all) {
    const el = $('#pl'); el.className = 'player';
    player(el, pr.steps, { endLabel: '그림 다 봤어요 ✓', onEnd: () => { el.innerHTML = ''; el.className = ''; if (st.done) nudge($('#bNext')); else { guide(); const f = app.querySelector('#inp input'); if (f) f.focus({ preventScroll: true }); } }, startLast: all });
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function readVal() {
    if (pr.inp === 'choice') return { c: st.sel };
    const v = {}; app.querySelectorAll('#inp input').forEach(x => v[x.name] = x.value.trim()); return v;
  }
  $('#bOk').onclick = () => {
    if (st.done) return;
    if (pr.inp === 'none') return done(true, '', false, true);
    const v = readVal();
    if (pr.inp === 'choice' && v.c == null) { shake($('#inp')); return toast('하나를 골라 주세요'); }
    const r = G.check(pr, v);
    if (r.empty) { const e = [...app.querySelectorAll('#inp input')].find(x => x.name !== 'w' && !x.value.trim()); shake(e || $('#inp')); if (e) e.focus(); return toast('답 칸을 채워 주세요'); }
    st.tries++;
    if (r.ok) return done(true, r.note, r.fixed);
    // 값은 맞고 형식(기약분수·대분수·가분수)만 다른 오답: 일반 힌트 대신 형식 안내를 먼저 보여 준다
    const nearH = r.near ? `${H(r.near)}<br>` : '';
    if (noHelp) { done(false); if (r.near) { fb.insertAdjacentHTML('afterbegin', `<div class="fb tip">${H(r.near)}</div>`); bindWords(fb); } return; }
    shake($('#inp')); nudge(null);
    if (st.tries === 1) { st.hint = true; fb.innerHTML = fbc('no', 'think', r.near ? nearH : `아쉬워요! 💡 힌트: ${H(pr.hint1)}`); bindWords(fb); speak(r.near ? r.near : '힌트. ' + pr.hint1); }
    else if (st.tries === 2) { fb.innerHTML = fbc('no', 'explain', `${nearH}괜찮아요, 그림으로 같이 볼까요? 👇`); showPlayer(); }
    else { fb.innerHTML = fbc('no', 'oops', `${nearH}조금 어려웠죠? 풀이를 같이 봐요.`); acts.innerHTML = `<button class="primary" id="bSol">풀이 보기</button>`; $('#bSol').onclick = () => { st.sol = true; showPlayer(); done(false); }; }
  };
  function done(ok, note, fixed, write) {
    st.done = true;
    // 정답 확인 뒤에만: 문제 글에서 구하는 것(노랑)·조건(파랑) 색 표시
    if (pr.askQ) { $('#q').innerHTML = G.marked(pr) + '<div class="qkey"><mark class="qa">구하는 것</mark> <mark class="qc">조건</mark></div>'; bindWords($('#q')); }
    const sc = ok && !st.sol ? (st.hint ? 0.5 : 1) : 0;
    RUN.res[RUN.i] = { u: it.u, lv: it.lv, t: pr.t, wi: it.wi, extra: !!it.extra, sc, fixed: !!fixed, hint: st.hint, secs: Math.round((Date.now() - st.t) / 1000), q: G.speech(pr.q) };
    if (write) fb.innerHTML = fbc('ok', 'cheer', '좋아요! 이제 종이에 쓴 까닭을 아래 칸에 옮겨 써요.');
    else if (ok) { const msg = sc === 1 ? pick(['정답! 최고예요 🎉', '맞았어요! 👍', '와, 정확해요 ✨']) : '정답! 힌트를 보고 해냈어요 👍'; fb.innerHTML = fbc('ok', 'yay', `${msg}${note ? '<br><span style="font-weight:600">' + H(note) + '</span>' : ''}`); bindWords(fb); speak(msg.replace(/[🎉👍✨]/g, '') + (note ? ' ' + note : '')); }
    else if (noHelp) { fb.innerHTML = fbc('tip', 'cheer', RUN.kind === 'quick' ? '괜찮아요. 잊은 곳을 찾는 점검이에요. 다음으로 가요!' : RUN.kind === 'udiag' ? '괜찮아요. 다음 문제로 가요!' : '진단은 맞고 틀리고보다 "어디부터 할지" 찾는 거예요. 다음으로 가요!'); }
    else { fb.innerHTML += `<div class="fb tip">정답: ${H(pr.ansT)}</div>`; }
    const nextBtn = `<button class="primary" id="bNext">${RUN.i + 1 >= RUN.items.length ? '결과 보기 ▶' : '다음 문제 ▶'}</button>`;
    // 서술형·생각 문제: 종이에 쓴 것을 앱 칸에 옮겨 쓰기 → 모범 답안 보고 칸별 ○/△ → 제출(제출해야 다음 문제)
    const wr = pr.es || pr.th ? writePanel(pr, ok, fb) : null;
    if (wr) { Object.assign(RUN.res[RUN.i], { es: !!pr.es, th: !!pr.th, stage: pr.es ? pr.es.stage : 0, ok, wr: null }); }
    acts.innerHTML = (!ok && !noHelp && !it.extra ? `<button class="ghost" id="bSim">비슷한 문제 풀기</button>` : '') + nextBtn;
    $('#bNext').onclick = () => { RUN.i++; routeRun(); };
    if (wr) { acts.hidden = true; wr.onSubmit = data => { RUN.res[RUN.i].wr = data; acts.hidden = false; nudge($('#bNext')); $('#bNext').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; }
    nudge($('#bNext')); if (ok) pop(fb.firstElementChild);
    const sim = $('#bSim'); if (sim) sim.onclick = () => { RUN.items.splice(RUN.i + 1, 0, { u: it.u, lv: it.lv, seed: (it.seed ^ 0x9e3779b9) >>> 0, extra: true }); RUN.i++; routeRun(); };
  }
}
const pick = a => a[Math.floor(Math.random() * a.length)];
// 옮겨 쓰기 칸 + 모범 답안 + 칸별 ○/△ 자기체크. 길이 제한 없음
function writePanel(pr, ok, fb) {
  const es = pr.es, auto = pr.th ? pr.th.auto : 'ans';
  const fields = es ? [['1', '① 구하는 것', es.ask], ['2', '② 식', es.expr], ['5', '⑤ 이유', es.why]] : [['r', '까닭(내 말로)', pr.th.model]];
  const cols = es ? [['① 구하는 것', es.ask], ['② 식', es.expr], ['③ 계산', es.calc], ['④ 답(단위)', es.ans], ['⑤ 이유', es.why]] : [...(auto ? [['답', pr.ansT]] : []), ['까닭', pr.th.model]];
  const box = document.createElement('div'); box.className = 'wrp';
  box.innerHTML = `<b>${es ? '종이에 쓴 ①·②·⑤를 그대로 옮겨 써요' : '종이에 쓴 까닭을 그대로 옮겨 써요'}</b>${fields.map(([k, lab]) => `<label class="wl">${lab}<textarea data-k="${k}" rows="3" placeholder="종이에 쓴 그대로"></textarea></label>`).join('')}
  <button class="primary" id="wShow" style="width:100%">모범 답안 보고 체크하기</button><div id="wChk" hidden></div>`;
  fb.appendChild(box);
  const api = { onSubmit: null }, self = cols.map(() => null);
  box.querySelector('#wShow').onclick = () => {
    const a = {}; box.querySelectorAll('textarea').forEach(t => a[t.dataset.k] = t.value.trim());
    if (Object.values(a).some(v => !v)) { const e = [...box.querySelectorAll('textarea')].find(t => !t.value.trim()); shake(e); e.focus(); return toast('종이에 쓴 것을 칸에 옮겨 써 주세요'); }
    box.querySelectorAll('textarea').forEach(t => t.readOnly = true); box.querySelector('#wShow').hidden = true;
    const c = box.querySelector('#wChk'); c.hidden = false;
    c.innerHTML = `<p class="sub" style="margin:8px 0 4px">모범 답안과 비교해서 칸마다 솔직하게 골라요. ○ 잘 썼어요 · △ 조금 달라요</p>${cols.map(([lab, m], k) => `<div class="wc"><div><b>${lab}</b><div class="wm">${H(m)}</div></div><div class="wsel"><button type="button" class="ghost sm" data-c="${k}" data-v="1">○</button><button type="button" class="ghost sm" data-c="${k}" data-v="0.5">△</button></div></div>`).join('')}
    <button class="primary" id="wGo" style="width:100%;margin-top:8px" disabled>제출하기</button><p class="sub" style="margin:4px 0 0">제출하면 오늘 공부로 바로 인정돼요. 점수는 아빠가 확인한 뒤에 나와요.</p>`;
    bindWords(c);
    c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { self[b.dataset.c] = +b.dataset.v; c.querySelectorAll(`[data-c="${b.dataset.c}"]`).forEach(x => x.classList.toggle('sel', x === b)); c.querySelector('#wGo').disabled = self.some(v => v == null); });
    c.querySelector('#wGo').onclick = () => { c.querySelector('#wGo').disabled = true; c.querySelectorAll('[data-c]').forEach(b => b.disabled = true); if (api.onSubmit) api.onSubmit({ a, self, cols: cols.map(x => x[0]), m: cols.map(x => x[1]) }); toast('제출했어요! 아빠가 확인해 줄 거예요 👨'); };
    nudge(c.querySelector('[data-c]'));
  };
  return api;
}
function inputHtml(pr) {
  if (pr.inp === 'none') return '';
  const num = (name, ph, cls = '') => `<input name="${name}" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="${ph}" class="${cls}">`;
  if (pr.inp === 'choice') return `<div class="choices">${pr.choices.map((c, i) => `<button data-c="${i}">${H(c)}</button>`).join('')}</div>`;
  if (pr.inp === 'int') return `<div class="ans">${num('x', '?')}</div>`;
  if (pr.inp === 'dec') return `<div class="ans"><input name="x" inputmode="decimal" autocomplete="off" placeholder="0.?" style="width:120px"></div>`;
  const frac = `<div class="stack">${num('n', '위')}<hr>${num('d', '아래')}</div>`;
  if (pr.inp === 'frac') return `<div class="ans">${frac}</div>`;
  return `<div class="ans"><div class="whole"><div class="lbl">통째</div>${num('w', ' ')}</div>${frac}</div><p class="sub" style="text-align:center">1보다 작으면 왼쪽은 비워요 · 답이 1, 2…면 왼쪽에만 써요</p>`;
}
function player(el, steps, o = {}) {
  let k = o.startLast ? 0 : 0;
  function draw() {
    el.innerHTML = `<div>${steps[k].fig}</div><p class="say">${H(steps[k].say)}</p>
    <div class="stepbar"><span class="stepno">${k + 1}단계</span><span class="dots">${steps.map((_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</span><button class="ghost sm" data-a="spk">🔊</button></div>
    <div class="row"><button class="ghost" data-a="prev" ${k ? '' : 'disabled'}>◀ 이전</button><button class="primary" data-a="next">${k < steps.length - 1 ? '다음 ▶' : (o.endLabel || '다 봤어요 ✓')}</button></div>`;
    bindWords(el);
    speak(steps[k].say);
    el.querySelector('[data-a=prev]').onclick = () => { k--; draw(); };
    el.querySelector('[data-a=next]').onclick = () => { if (k < steps.length - 1) { k++; draw(); } else if (o.onEnd) { hush(); o.onEnd(); } };
    el.querySelector('[data-a=spk]').onclick = () => speak(steps[k].say, true);
    nudge(el.querySelector('[data-a=next]'));
  }
  draw();
}

/* ===== 결과 처리 ===== */
function finishRun() {
  const p = P(), r = RUN, d = today();
  const sc = r.res.filter(x => x && !x.extra);
  const total = sc.length, full = sc.filter(x => x.sc === 1).length, half = sc.filter(x => x.sc === 0.5).length;
  const score = sc.reduce((a, x) => a + x.sc, 0), hints = sc.filter(x => x.hint).length, secs = r.res.reduce((a, x) => a + (x ? x.secs : 0), 0);
  // 오늘 기록
  // 추가 연습은 선택 과제라 오늘 기록·연속 일수·복습 목록·진도에 넣지 않는다(시트에만 남김)
  const side = r.kind === 'extra' || r.kind === 'focus' || r.kind === 'concept'; // 추가 연습·집중 연습은 진도·연속 일수와 따로
  if (!side) { const lg = p.log[d] = p.log[d] || { n: 0, ok: 0, hint: 0, secs: 0, sets: 0 };
  lg.n += total; lg.ok += full + half; lg.hint += hints; lg.secs += secs; lg.sets++; }
  // 틀린 유형 → 복습 목록
  sc.forEach(x => {
    if (x.wi) { const w = p.wrong.find(w => w.id === x.wi); if (!w) return; if (x.sc === 1) { w.stage++; if (w.stage >= 3) p.wrong = p.wrong.filter(z => z !== w); else w.due = addDays(d, [1, 3, 7][w.stage]); } else { w.stage = 0; w.due = addDays(d, 1); } }
    else if (x.sc < 1 && !['diag', 'extra', 'quick', 'focus', 'udiag', 'concept'].includes(r.kind)) p.wrong.push({ id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), u: x.u, lv: x.lv, stage: 0, due: addDays(d, 1) });
  });
  let title = '', msg = '', extra = '', badge = null, rvMsg = '', passCard = null;
  if (r.kind === 'diag') {
    const by = {}; sc.forEach(x => { by[x.u] = (by[x.u] || 0) + (x.sc === 1 ? 1 : 0); });
    p.diag = { date: d, score: full, total, by };
    const DU = G.UNITS.filter(u => !u.part), start = DU.find(u => (by[u.id] || 0) < 2) || G.UNITS.find(u => u.part);
    G.UNITS.forEach(u => { p.units[u.id].st = 'locked'; });
    if (start) { let before = true; G.UNITS.forEach(u => { if (u.id === start.id) { before = false; p.units[u.id].st = 'open'; } else if (before) { p.units[u.id].st = 'done'; p.units[u.id].badge = true; p.units[u.id].viaDiag = true; } }); }
    title = '진단 끝! 수고했어요'; msg = start ? `${start.no}단원 「${start.title}」부터 시작할게요.${start.part ? ' 분수는 모두 통과했어요!' : ''}` : '모든 단원을 통과했어요!';
    extra = `<table style="width:100%;border-collapse:collapse;margin-top:8px">${DU.map(u => `<tr><td style="padding:4px 0">${u.no}. ${u.title}</td><td style="text-align:right;font-weight:800">${'●'.repeat(by[u.id] || 0)}${'○'.repeat(2 - (by[u.id] || 0))}</td></tr>`).join('')}</table>`;
  } else if (r.kind === 'preview') {
    const U0 = p.units[r.u];
    if (full === total) { U0.st = 'done'; U0.badge = true; U0.fast = true; badge = r.u; openNext(p, r.u); title = '이미 잘해요! 🏅'; msg = '5문제를 힌트 없이 모두 맞혀서 이 단원은 빠르게 통과했어요.'; }
    else { U0.st = 'learn'; title = '좋아요, 이 단원을 같이 해 봐요'; msg = '내일부터 「오늘의 문제」에서 차근차근 연습해요.'; }
  } else if (r.kind === 'daily') {
    const U0 = p.units[r.u]; U0.days++; p.sets.daily.done = true;
    r.items.forEach(x => { if (x.sp) { const o = p.units[x.u]; o.sp = { n: ((o.sp || {}).n || 0) + 1, last: d }; } });
    const rvI = r.items.map((x, i) => x.rv ? i : -1).filter(i => i >= 0);
    if (rvI.length) { const rid = r.items[rvI[0]].rv, R0 = p.units[rid], rs = rvI.map(i => r.res[i]).filter(Boolean), rsc = rs.reduce((a, x) => a + x.sc, 0);
      sendRow({ date: d, nick: p.nick, kind: KIND.review, unit: U(rid).title, label: r.label, correct: rs.filter(x => x.sc === 1).length, half: rs.filter(x => x.sc === 0.5).length, total: rs.length, score: rsc, hints: rs.filter(x => x.hint).length, mins: '', words: '', note: '복습 날(오늘의 문제 앞 5문제)' });
      if (R0 && R0.st === 'review') { if (rsc >= 4) { R0.st = 'done'; R0.badge = true; badge = rid; rvMsg = '<p><b>🏅 배지 획득!</b> 3일이 지나도 기억하고 있어요. 진짜 내 것이 됐어요!</p>'; } else { R0.due = addDays(d, 1); rvMsg = '<p class="sub">🔁 3일 뒤 복습: 내일 다시 도전해요. 틀린 유형은 복습 목록에 남겨 둘게요.</p>'; } } }
    const rate = total ? score / total : 0;
    p.lvAdj = Math.max(-2, Math.min(3, (p.lvAdj || 0) + (rate >= 0.9 ? 1 : rate <= 0.6 ? -1 : 0)));
    title = '거의 끝! 📷 풀이 사진만 보내면 돼요'; msg = `종이에 푼 연습지를 찍어서 아빠에게 보내면 ${courseOn(p) ? '오늘의 문제가 끝나요' : '오늘 공부 끝이에요'}. ${streak(p)}일째 이어서 하고 있어요.`;
    const fa = firmAdvance(p, r.u, total ? full / total : 0, hints, d); r.fa = fa;
    if (fa && fa.passed) extra = `<p style="margin-top:12px"><b>🎉 다지기 끝!</b> 문제 푼 날 2번 연달아 혼자 90% 이상 맞혔어요. 「${U(r.u).title}」${G.josaOf(U(r.u).title, '은').slice(U(r.u).title.length)} 완료!${fa.next ? ` 이제 ${fa.next.no}. ${G.josaOf(fa.next.title, '으로')} 넘어가요.` : ''}</p><p class="sub">헷갈렸던 유형은 다음 오늘의 문제에 1~2문제 섞어서 한 번 더 볼게요.</p>`;
    else if (fa) extra = (fa.n ? `<p style="margin-top:12px"><b>🔧 다지기: 오늘 성공!</b> 다음 오늘의 문제도 성공하면 다음 단원으로 가요. (2번 중 1번 성공)</p>` : `<p style="margin-top:12px"><b>🔧 다지기:</b> 오늘은 ${total}개 중 ${Math.ceil(total * FIRM_PASS.rate - 1e-9)}개가 필요했는데 혼자 ${full}개 맞혔어요. 성공 횟수만 다시 0번부터예요(끝낸 진도는 그대로). 문제 푼 날 2번 연달아 성공하면 돼요.</p>`);
    else if (U0.days >= CHECK_DAYS && U0.st === 'learn') extra = `<p class="sub">이제 「단원 확인 도전」을 할 수 있어요. (10문제 중 8개)</p>`;
    else if (U0.st === 'learn') extra = `<p class="sub">「단원 확인 도전」까지 오늘의 문제 ${CHECK_DAYS - U0.days}일 더 (${U0.days}/${CHECK_DAYS}일)</p>`;
  } else if (r.kind === 'check') {
    const U0 = p.units[r.u]; U0.tries++;
    if (score >= 8) { U0.st = 'review'; U0.due = addDays(d, 3); openNext(p, r.u); passCard = U0.due; title = '단원 확인 통과! ✨'; msg = `${md(U0.due)}에 「3일 뒤 복습」 5문제를 풀면 🏅 배지를 받아요. 다음 단원도 열렸어요!`; }
    else { title = '조금만 더 연습해요'; msg = `점수 ${score}점 (8점이면 통과). 틀린 유형은 복습으로 다시 나와요. 내일 또 도전해요!`; }
  } else if (r.kind === 'review') {
    const U0 = p.units[r.u];
    if (score >= 4) { U0.st = 'done'; U0.badge = true; badge = r.u; title = '🏅 배지 획득!'; msg = '3일이 지나도 기억하고 있어요. 진짜 내 것이 됐어요!'; }
    else { U0.due = addDays(d, 1); title = '거의 다 왔어요'; msg = '내일 다시 도전해요. 틀린 유형은 복습 목록에 남겨 둘게요.'; }
  } else if (r.kind === 'focus') {
    const fr0 = focusFinish(p, r, score, total, secs); title = fr0.title; msg = fr0.msg; extra = fr0.extra;
  } else if (r.kind === 'extra') {
    const ds = p.sets.daily; if (ds && ds.extra) ds.extra.done = true;
    title = '추가 연습 끝! 💪'; msg = '스스로 더 해낸 만큼 실력이 단단해져요. 진도와는 따로 기록해 둘게요.';
  } else if (r.kind === 'udiag') {
    const U0 = p.units[r.u]; U0.ud = { date: d, score: full, total }; p.udLog = (p.udLog || []).concat(d).slice(-30);
    if (full >= UD.pass) { U0.st = 'done'; U0.viaDiag = true; U0.badge = true; U0.qc = { date: d, score: full, via: 'ud' }; openNext(p, r.u); badge = null;
      title = '새 단원 시험 통과! ✨'; msg = `「${U(r.u).title}」${G.josaOf(U(r.u).title, '은').slice(U(r.u).title.length)} 이미 알고 있어요. ${total}문제 중 ${full}개!`; extra = `<p class="sub">서술형은 아빠가 읽어 줘요. 다음 단원 시험은 내일 볼 수 있어요.</p>`; }
    else { title = '좋아요, 이 단원은 같이 연습해요'; msg = `${total}문제 중 ${full}개 (${UD.pass}개면 통과). 그림 설명과 미리보기부터 차근차근 해요.`; extra = `<p class="sub">서술형은 아빠가 읽어 줘요.</p>`; }
  } else if (r.kind === 'quick') {
    // 진단으로 건너뛴 단원 빠른 점검: 힌트 없이 5문제 중 4개 이상이면 그대로, 3개 이하면 그림 설명·미리보기부터 다시
    const U0 = p.units[r.u]; U0.qc = { date: d, score: full };
    if (full >= 4) { title = '빠른 점검 통과! ✨'; msg = `「${U(r.u).title}」은 잘 기억하고 있어요.`; }
    else { const wr = sc.filter(x => x.sc < 1), types = [...new Set(wr.map(x => x.t).filter(Boolean))];
      U0.st = 'open'; U0.badge = false; U0.viaDiag = false; U0.days = 0; delete U0.pd; delete U0.sp; U0.reopened = d; U0.firm = { date: d, types, n: wr.length }; // 진행률은 그대로, '다지는 중'
      title = '이 단원은 조금 더 다져요'; msg = `「${U(r.u).title}」에서 ${types.length ? G.josaOf(types.map(t => PROG.typeName(r.u, t)).join(', '), '을') + ' ' : ''}다시 다져요. 그림 설명과 미리보기부터 해요. 지금 단원은 그대로 남아 있어요.`; }
  } else if (r.kind === 'concept') { title = '개념 카드 끝! 👏'; msg = full === total ? '혼자서 다 맞혔어요. 이제 오늘의 문제에서도 할 수 있어요.' : '틀린 건 괜찮아요. 그림으로 보기를 한 번 더 봐도 좋아요.';
  } else { title = '복습 끝! 👍'; msg = '한 번 더 풀어 보는 게 진짜 실력이에요.'; }
  spacedDue(p, pastUnits(p), d); // 오늘 통과한 단원의 통과한 날(pd) 기록
  save();
  const row = { date: d, nick: p.nick, kind: KIND[r.kind], unit: r.kind === 'focus' && r.focus ? FOCUS_C[r.focus.c].name : r.u ? U(r.u).title : '전체', label: r.label, correct: full, half, total, score, hints, mins: Math.round(secs / 60 * 10) / 10, words: [...r.words].join(','), note: title.replace(/[^\p{L}\p{N}\s!]/gu, '').trim() + (sc.some(x => x.fixed) ? ` · 약분 안 한 정답 ${sc.filter(x => x.fixed).length}개` : '') + (r.kind === 'daily' && r.fa ? (r.fa.passed ? ` · 다지기 통과 → 다음 단원${r.fa.next ? ' ' + r.fa.next.title : ''}` : ` · 다지기 ${r.fa.n}/${FIRM_PASS.days}`) : '') + (r.kind === 'quick' && p.units[r.u].firm && p.units[r.u].firm.date === d && p.units[r.u].st !== 'done' ? ` · 다지는 중 · ${p.units[r.u].firm.types.map(t => PROG.typeName(r.u, t)).join(', ')}` : '') };
  sendRow(row);
  { const t1 = new Date(), t0 = new Date(r.t0); actLog(p, { k: 'study', a: mt(t0.getHours() * 60 + t0.getMinutes()), b: mt(t1.getHours() * 60 + t1.getMinutes()), kind: r.kind }); }
  RUN.summary = row;
  if (r.kind === 'daily' && p.sets.daily) { p.sets.daily.row = row; save(); } // 홈에서 사진을 나중에 보낼 때도 같은 결과 글을 쓰도록
  if (r.kind === 'daily' || r.kind === 'focus' || r.kind === 'udiag') r.res.forEach(x => { if (!x || !x.wr || !(x.es || x.th)) return; // 집중 연습 설명 쓰기도 아빠 검토(관리 앱, 폰에서)로
    const kind = x.es ? '서술형' : '생각 문제', rid = `${d}#${r.label}#${x.es ? 'es' : 'th'}`, mk = v => v === 1 ? '○' : '△', it = r.items[r.res.indexOf(x)], pr = G.make(it.u, it.lv, it.seed, it.es, it.th);
    if (x.es) { p.essay = p.essay || { days: [] }; if (!p.essay.days.includes(d)) p.essay.days.push(d); }
    p.reviewLog = p.reviewLog || {}; p.reviewLog[rid] = { kind, d, cols: x.wr.cols, self: x.wr.self };
    const keys = Object.keys(p.reviewLog).sort(); while (keys.length > 40) delete p.reviewLog[keys.shift()];
    const data = { rid, k: x.es ? 'es' : 'th', u: x.u, q: pr.q + (pr.th && pr.th.more ? ' ' + pr.th.more : ''), cols: x.wr.cols, m: x.wr.m, a: x.wr.a, s: x.wr.self, auto: x.es || (pr.th && pr.th.auto) ? (x.sc === 1 ? 1 : x.sc === 0.5 ? 0.5 : 0) : null };
    const selfT = x.wr.self.reduce((a, v) => a + v, 0);
    sendRow({ date: d, nick: p.nick, kind, unit: U(x.u).title, label: r.label, correct: x.sc === 1 ? 1 : 0, half: x.sc === 0.5 ? 1 : 0, total: x.wr.cols.length, score: '', hints: x.hint ? 1 : 0, mins: Math.round(x.secs / 6) / 10, words: '',
      note: `${kind} · 아빠 검토 중 · 자기체크 ${x.wr.self.map(mk).join('')} (${selfT}/${x.wr.cols.length})${x.es ? ' · ' + (ES_STAGE[x.stage] || '') : ''} ⟦${JSON.stringify(data)}⟧` });
  });
  save();
  // 틀린 문제의 단원에 개념 카드가 있으면 결과 화면에 버튼만(자동으로 띄우지 않음 — 벌처럼 느끼지 않게)
  const ccU = r.kind === 'diag' || r.kind === 'udiag' ? null : (sc.filter(x => x.sc < 1).map(x => x.u).find(x => CONCEPT[x]) || null);
  courseMark(p, r, full, score, sc); save();
  const nextStep = r.kind === 'daily' ? null : courseNext(p);
  syncProg(p); // 진단·단원 확인·복습·빠른 점검·오늘의 문제가 끝나면 진도 줄
  if (!side) setTimeout(() => sendState(p, r.res.some(x => x && x.wr) ? '서술형 제출' : '공부 끝'), 0); // 관리 앱 「아이 화면 보기」가 최신이 되게
  app.innerHTML = head('home') + `${r.kind === 'daily' ? `<div class="card hl" style="text-align:center;border-width:3px"><p style="font-size:1.15rem;font-weight:800;margin:0 0 10px">✅ 답 입력 끝! 마지막 1단계 남았어요</p><button class="primary" id="bPaper" style="width:100%;font-size:1.25rem;padding:18px">${lic(ICON.cam)}풀이 사진 찍고 결과 보내기</button>${alreadyBtn()}<p class="sub" style="margin:8px 0 0">종이에 푼 연습지를 찍어 결과와 함께 가족 단톡방(아빠)에 보내면 ${courseOn(p) ? '오늘의 문제가 끝나요. 닌텐도도 열려요.' : '오늘 공부 끝이에요.'}</p></div>` : ''}<div class="card hl" style="text-align:center">${charSvg(badge || full === total ? 'yay' : 'cheer', 110)}<h1>${title}</h1>${badge ? `<div class="badge">🏅</div><p><b>${U(badge).title}</b></p>` : ''}<p>${msg}</p>${rvMsg}
    <div class="stat"><div><b>${full}</b>혼자 맞힘</div><div><b>${half}</b>힌트로 맞힘</div><div><b>${total - full - half}</b>다시 볼 문제</div></div>${extra}</div>
    ${ccU ? `<div class="card cclink"><p style="margin:0 0 8px">틀린 문제가 있었네요. 원하면 그림으로 다시 볼 수 있어요.</p><button class="ghost" data-go="concept/${ccU}" style="width:100%">개념 카드 보기 · ${H(CONCEPT[ccU].title)}</button></div>` : ''}
    ${badge ? `<div class="card"><h2>✏️ 내가 선생님</h2><p>${cname()}에게 「${U(badge).title}」을 그림으로 설명해 줄래요?</p><button class="primary" id="bTeach" style="width:100%">그림 그리러 가기</button></div>` : ''}
    ${nextStep ? `<button class="primary cbig" id="bNextStep">다음: ${nextStep.t}</button>` : ''}
    <div class="row"><button class="ghost" id="bDad">${r.kind === 'daily' ? '📨 결과 글만 보내기' : '📨 아빠에게 보내기'}</button><button class="${r.kind === 'daily' || nextStep ? 'ghost' : 'primary'}" data-go="home">홈으로</button></div>
    <button class="ghost" id="bPhoto" style="width:100%;margin-top:8px">📷 그림·영상 찍어서 아빠에게</button>`;
  wire();
  speak(title + '. ' + msg);
  if (passCard) setTimeout(() => rvPassCard(passCard), 900); // 단원 확인 통과 순간: 왜 3일 뒤에 또 풀까?
  $('#bDad').onclick = () => shareDad(row);
  $('#bPhoto').onclick = () => pickMedia(row.label || row.kind);
  const bp = $('#bPaper'); if (bp) { bp.onclick = () => paperPhoto(row); nudge(bp); }
  const bn = $('#bNextStep'); if (bn) { bn.onclick = () => nextStep.act(); nudge(bn); }
  const ba = $('#bSentAlready'); if (ba) ba.onclick = alreadySent;
  const t = $('#bTeach'); if (t) t.onclick = () => { DRAW_TOPIC = U(badge).title; go('draw'); };
  RUN = null;
}

/* ===== 아빠에게 ===== */
// 결과 글(가족 단톡방용). withPhoto: 풀이 사진과 함께 보내는지. 오늘의 문제 사진이 아직이면 끝에 "📷 풀이 사진: 아직"
function resultText(row, withPhoto) {
  const p = P();
  const txt = row ? `[3Dho 수학] ${p.nick} ${md(row.date)}\n${row.kind}${row.label ? ' ' + row.label : ''} · ${row.unit}\n혼자 맞힘 ${row.correct} / 힌트로 맞힘 ${row.half} / 전체 ${row.total}\n힌트 쓴 문제 ${row.hints}개 · ${row.mins}분${row.words ? '\n눌러 본 낱말: ' + row.words : ''}\n연속 ${streak(p)}일째 🔥`
    : `[3Dho 수학] ${p.nick} ${md(today())}\n연속 ${streak(p)}일째 🔥 · 배지 ${G.UNITS.filter(u => p.units[u.id].badge).length}개`;
  const ds0 = p.sets.daily && p.sets.daily.date === today() ? p.sets.daily : null;
  const txt2 = ds0 ? txt + `\n📄 아빠용 연습지 ${ds0.label}: ${dadLink(ds0)}` : txt;
  const photo = ds0 && ds0.done ? (withPhoto ? '\n📷 풀이 사진: 이어서 보내요' : ds0.photo ? '\n📷 풀이 사진: 보냄' : '\n📷 풀이 사진: 아직') : '';
  return txt2 + photo;
}
function shareText(txt) {
  if (navigator.share) return navigator.share({ text: txt }).catch(() => { });
  navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast('복사했어요. 카톡 가족 단톡방에 붙여 넣어요!')).catch(() => sheet(`<pre style="white-space:pre-wrap">${txt}</pre>`));
  return Promise.resolve();
}
function shareDad(row) { shareText(resultText(row, false)); }

/* ===== 아빠에게 사진·영상 ===== */
// 종이에 그린 그림·설명하는 영상을 카톡으로 보낸다. 파일을 고른 뒤 버튼을 한 번 더 눌러야 공유 창이 열린다(브라우저 규칙).
function pickMedia(tag, onSent, accept, sheetFn) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = accept || 'image/*,video/*';
  f.onchange = () => { const file = f.files && f.files[0]; if (file) (sheetFn || mediaSheet)(file, tag, onSent); };
  f.click();
}
function mediaSheet(file, tag, onSent) {
  const url = URL.createObjectURL(file), vid = file.type.startsWith('video');
  const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  sheet(`<h2>📷 아빠에게 보내기</h2><p style="font-size:1.25rem;font-weight:900;margin:0 0 8px;color:#1f66d1">카톡 가족 단톡방(아빠)에 보내요</p>${vid ? `<video src="${url}" controls playsinline style="width:100%;border-radius:12px;background:#000"></video><p class="sub">영상은 1분 안쪽이 잘 보내져요.</p>` : `<img src="${url}" style="width:100%;border-radius:12px">`}
  <button class="primary" id="mSend" style="width:100%;margin-top:10px">카톡으로 보내기</button>
  ${onSent ? `<div id="mDoneBox" ${can ? 'hidden' : ''}><p class="sub" style="margin:10px 0 4px;text-align:center">가족 단톡방에 보냈으면 꼭 눌러 주세요 👇</p><button class="primary" id="mDone" style="width:100%">보냈어요 ✔</button></div>` : ''}`);
  // 카톡 공유는 끝나도 성공 신호가 안 오는 일이 많다 → 공유 창을 연 뒤에는 항상 「보냈어요 ✔」로 기록(onSent)
  $('#mSend').onclick = () => { shareFile(file, tag, onSent); const bx = $('#mDoneBox'); if (bx) bx.hidden = false; };
  const md2 = $('#mDone'); if (md2) md2.onclick = () => { closeSheet(); onSent(); };
}
function shareFile(file, tag, onSent) {
  const p = P(), text = `[3Dho 수학] ${p ? p.nick + ' ' : ''}${md(today())}${tag ? ' · ' + tag : ''}`;
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text })
    .then(() => { closeSheet(); if (onSent) onSent(); })
    .catch(e => { if (e && e.name === 'AbortError') return; toast('보냈으면 「보냈어요 ✔」를 눌러 주세요.'); }); // 실패해도 확인 버튼은 남겨 둔다
    photoShareOpened(file, '그림·사진 보내기로 보냄'); }
  else toast('이 기기에서는 바로 못 보내요. 카톡 가족 단톡방에 사진을 직접 올린 뒤 「보냈어요 ✔」를 눌러요.');
}
// 오늘의 문제 풀이 사진 완료 기록: 어느 경로(풀이 사진 버튼·그림·영상 보내기·이미 보냈어요)든 처음 한 번만 표시 + 시트 「풀이 사진」 줄
function photoPending(p) { const set = p && p.sets && p.sets.daily; return set && set.date === today() && set.done && !set.photo ? set : null; }
function markPhoto(p, via) {
  const set = photoPending(p); if (!set) return false;
  set.photo = true; save();
  sendRow({ date: today(), nick: p.nick, kind: '풀이 사진', unit: U(set.u).title, label: set.label, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: via || '종이 풀이 사진 보냄' });
  actLog(p, { k: 'photo', t: nowHM() });
  return true;
}
// 카톡 공유 창을 열었으면(성공·실패·취소 신호와 상관없이) 사진 완료로 인정: 아이폰은 카톡으로 넘어갔다 오면 신호가 안 오거나 AbortError가 오기도 한다
function photoShareOpened(file, via) { if (file && /^image\//.test(file.type || '') && markPhoto(P(), via)) toast('풀이 사진 보낸 걸로 기록했어요. 홈에서 이어서 해요'); }
// 오늘의 문제 풀이 사진 + 결과 글: 아이폰 카톡은 사진과 글을 한 번에 공유하면 글이 빠질 수 있어 두 번에 나눠 보낸다
// ① 결과 글 → ② 풀이 사진 → 「보냈어요 ✔」를 누르면 오늘 공부 끝, 아빠 시트에 「풀이 사진」 한 줄(사진 자체는 카톡으로만).
// 사진 단계 「카톡으로 이미 보냈어요」: 문구 승인 전까지 숨김(on=false). 승인되면 on:true
const ALREADY_SENT = { on: false, btn: '📨 카톡으로 이미 보냈어요', ask: '풀이 사진을 가족 단톡방에 이미 올렸나요?', yes: '네, 보냈어요', no: '아니요', done: '좋아요! 사진 보낸 걸로 기록했어요. 이제 1분 마무리만 남았어요 🌙' };
const alreadyBtn = () => ALREADY_SENT.on ? `<button class="ghost" id="bSentAlready" style="width:100%;margin-top:8px">${ALREADY_SENT.btn}</button>` : '';
function alreadySent() {
  sheet(`<h2>${H(ALREADY_SENT.ask)}</h2><div class="row"><button class="ghost" id="asNo">${H(ALREADY_SENT.no)}</button><button class="primary" id="asYes">${H(ALREADY_SENT.yes)}</button></div>`);
  $('#asNo').onclick = closeSheet;
  $('#asYes').onclick = () => { closeSheet(); markPhoto(P(), '카톡으로 이미 보냄(아이가 확인)'); go('wrap'); toast(ALREADY_SENT.done); };
}
function paperPhoto(row) {
  // 수학 사진 버튼은 수학 사진만 보낸다(12/30). 하루 보고 창을 열면 구몬·영어 전인데도 보고 완료로 남아서, 하루 보고는 홈 「오늘 보고 보내기」에서만
  const p = P(), set = p.sets.daily;
  if (!set) return;
  row = row || set.row || null;
  const onSent = () => {
    if (!markPhoto(p) && !(set.photo && set.date === today())) return location.hash === '#home' ? route() : go('home');
    if (tdOn()) { if ((location.hash.slice(1) || 'home') === 'home') vHome(); else go('home'); toast('풀이 사진 보냈어요!'); return; } // 방학: 구몬·영어·보고가 남아 있을 수 있어 홈으로
    go('wrap'); toast('풀이 사진 보냈어요! 이제 1분 마무리만 남았어요 🌙');
  };
  pickMedia(`${set.label} 풀이`, onSent, 'image/*', file => photoSheet(file, `${set.label} 풀이 사진`, row, onSent));
}
function photoSheet(file, tag, row, onSent) {
  const url = URL.createObjectURL(file), can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  sheet(`<h2>📷 풀이 사진 + 결과 보내기</h2><p style="font-size:1.25rem;font-weight:900;margin:0 0 8px;color:#1f66d1">카톡 가족 단톡방(아빠)에 보내요</p>
  <img src="${url}" style="width:100%;max-height:40vh;object-fit:contain;border-radius:12px;background:#f3f5f8">
  <button class="primary" id="pTxt" style="width:100%;margin-top:10px">① 결과 글 보내기</button>
  <button class="primary" id="pImg" style="width:100%;margin-top:8px" disabled>② 풀이 사진 보내기</button>
  <p class="sub" id="pHelp" style="margin:6px 0 0;text-align:center">두 번 모두 같은 가족 단톡방을 골라요</p>
  <div id="pDoneBox" hidden><p class="sub" style="margin:10px 0 4px;text-align:center">단톡방에 글과 사진이 둘 다 올라갔으면 눌러요 👇</p><button class="primary" id="pDone" style="width:100%">${can ? '보냈어요 ✔' : '사진도 보냈어요 ✔'}</button></div>`);
  const img = $('#pImg'), box = $('#pDoneBox');
  $('#pTxt').onclick = () => { shareText(resultText(row, true)); img.disabled = false; nudge(img); };
  img.onclick = () => {
    if (can) { navigator.share({ files: [file], text: `[3Dho 수학] ${P().nick} ${md(today())} · ${tag}` }).catch(e => { if (!e || e.name !== 'AbortError') toast('보냈으면 「보냈어요 ✔」를 눌러 주세요.'); }); markPhoto(P()); }
    else $('#pHelp').innerHTML = '<b>이 기기에서는 사진을 바로 못 보내요. 카톡 가족 단톡방에 사진을 직접 올려 주세요.</b>';
    box.hidden = false; nudge($('#pDone'));
  };
  $('#pDone').onclick = () => { closeSheet(); onSent(); };
}
function dataUrlFile(d, name) {
  const [h, b] = d.split(','), bin = atob(b), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new File([u8], name, { type: h.match(/:(.*?);/)[1] });
}

/* ===== 아빠용 연습지 보기 (#dv/...) ===== */
// 문제는 (단원, 난이도, 씨앗)으로 똑같이 다시 만들 수 있어서, 링크에 그 값만 담는다. 이름·점수는 담지 않는다.
const LV = { e: 'easy', m: 'mid', h: 'hard' };
const CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮'.split('');
// 추가 연습지는 씨앗 하나(xs)와 지난 단원 목록(pu)만 붙인다: 링크가 20자 안팎만 길어진다
const encSet = st => [st.label, st.date, st.u, st.items.map(it => `${it.u}.${it.lv[0]}.${(it.seed >>> 0).toString(36)}${it.wi ? '.r' : ''}${it.es ? '.s' + it.es : ''}${it.th ? '.t' : ''}`).join('_'), ...(st.extra ? [(st.extra.xs >>> 0).toString(36), st.extra.pu.map(x => x.slice(1)).join('.')] : [])].join('~');
const dadLink = st => location.href.split('#')[0] + '#dv/' + encSet(st);
function vDadView(code) {
  let st;
  try {
    const [label, date, u, its, xs, pu] = decodeURIComponent(code).split('~');
    st = { label, date, u, items: its.split('_').map(x => { const [uu, l, sd, ...fl] = x.split('.'), es = fl.find(f => /^s[1-3]$/.test(f)); return { u: uu, lv: LV[l], seed: parseInt(sd, 36), wi: fl.includes('r'), ...(es ? { es: +es[1] } : {}), ...(fl.includes('t') ? { th: 1 } : {}) }; }) };
    if (xs) { const pl = pu ? pu.split('.').map(x => 'u' + x).filter(U) : [], x0 = parseInt(xs, 36); st.extra = { label: label + '+', xs: x0, pu: pl, items: extraItems(u, pl, x0) }; }
    if (!U(st.u) || !/^\d{4}-\d\d-\d\d$/.test(date) || st.items.some(x => !U(x.u) || !x.lv || isNaN(x.seed))) throw 0;
  } catch (e) { app.innerHTML = head() + '<div class="card"><p>연습지 링크가 잘못됐어요. 카톡의 링크를 다시 눌러 주세요.</p></div>'; wire(); return; }
  const prs = st.items.map(it => G.make(it.u, it.lv, it.seed, it.es, it.th));
  app.innerHTML = head() + `<h1>👨‍👩‍👧 보호자용 연습지</h1><p class="sub">${md(st.date)} · 번호 <b>${H(st.label)}</b> · ${U(st.u).no}. ${U(st.u).title} · ${prs.length}문제</p>
  <div class="card"><h2>🖨️ 엄마가 출력하기</h2><p class="sub" style="margin:0 0 8px">아이 앱과 똑같은 연습지가 나와요. 한 면 인쇄로, 그림 힌트·거꾸로 정답은 마지막 장에 모여 있어요.</p><button class="primary" id="bDvPrint" style="width:100%">🖨️ 연습지 출력</button></div>
  <div class="card hl"><h2>통화 때 이렇게</h2><ul style="margin:0;padding-left:20px"><li>"오늘 몇 번이 제일 헷갈렸어?"</li><li>답 대신 "그림으로 그리면 어떻게 돼?"</li><li>아이가 설명하면, 아래 그림 풀이와 맞춰 보기만 해요.</li></ul><p class="sub" style="margin:8px 0 0">🔁 표시는 예전에 틀려서 다시 나온 문제예요.</p></div>
  ${prs.map((pr, i) => `<div class="card dv"><div class="dq"><b>${CIRC[i]}</b> ${st.items[i].wi ? '🔁 ' : ''}${H(pr.q)}</div>${pr.qfig || ''}
  <details><summary>정답</summary><p style="font-size:1.15rem"><b>${H(pr.ansT)}</b></p>${pr.es ? `<p class="sub" style="margin:0">✍️ 서술형 · ${ES_STAGE[pr.es.stage]}<br>① ${H(pr.es.ask)} ② ${H(pr.es.expr)} ③ ${H(pr.es.calc)} ④ ${H(pr.es.ans)} ⑤ ${H(pr.es.why)}</p>` : ''}</details>
  <details><summary>그림 풀이 (${pr.steps.length}단계)</summary>${pr.steps.map((s2, k) => `<div class="dstep">${s2.fig}<p class="say">${k + 1}. ${H(s2.say)}</p></div>`).join('')}</details></div>`).join('')}
  ${st.extra ? (() => { const xp = st.extra.items.map(it => G.make(it.u, it.lv, it.seed)); return `<div class="card"><h2>➕ 추가 연습지 ${H(st.extra.label)} (10문제, 선택)</h2><p class="sub" style="margin:0 0 6px">출력하면 오늘 연습지 뒤에 함께 나와요. 지난 단원 + 이번 단원 보통·어려움 문제예요. 독서실에서 시간이 남을 때 풀어요.</p>
  <details><summary>문제와 정답 보기</summary>${xp.map((pr, i) => `<div class="dq" style="margin-top:8px"><b>${CIRC[i]}</b> <span class="sub">${U(st.extra.items[i].u).no}단원</span> ${H(pr.q)}<br><b>정답: ${H(pr.ansT)}</b></div>`).join('')}</details></div>`; })() : ''}
  <p class="sub" style="text-align:center">아이가 보는 그림 힌트와 같은 그림이에요.</p>`;
  wire();
  $('#bDvPrint').onclick = () => printSet({ ...st, dv: true });
}
// 아이 폰에 프린터가 없을 때: 오늘 연습지 링크를 엄마에게 카톡으로 보내 출력을 부탁한다.
function askMomPrint(set) {
  const p = P(); if (p && set && !set.extra) extraSet(p, set);
  const txt = `엄마, 오늘 수학 연습지(${set.label}) 출력해 주세요 🙏\n링크를 열고 「🖨️ 연습지 출력」을 누르면 돼요. 추가 연습지 1장도 함께 나와요.\n${dadLink(set)}`;
  if (navigator.share) navigator.share({ text: txt }).catch(() => { });
  else { navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast('복사했어요. 카톡에 붙여 넣어 엄마에게 보내요!')).catch(() => sheet(`<pre style="white-space:pre-wrap">${H(txt)}</pre>`)); }
}
function sendRow(row) {
  if (!S.set.url) return;
  // 같은 종류·단원·번호·점수는 10초 안에 다시 보내지 않는다(두 번 눌림·다시 그려짐으로 생긴 중복 줄 막기)
  const k = [row.kind, row.unit, row.label, row.score].join('|'), now = Date.now();
  if (!['오류', '상태', '진도', '질문'].includes(row.kind) && S.lastSent && S.lastSent.k === k && now - S.lastSent.t < 10000) return;
  S.lastSent = { k, t: now };
  S.queue.push(row); save(); flush();
}
let FLUSHING = false; // 보내는 중에 또 보내면 같은 줄이 시트에 두 번 들어가므로 한 번에 하나만
function flush() {
  if (FLUSHING || !S.set.url || !S.queue.length || !navigator.onLine) return;
  const batch = S.queue.slice(); FLUSHING = true;
  const body = JSON.stringify({ key: S.set.key, rows: batch });
  fetch(S.set.url, { method: 'POST', mode: 'no-cors', keepalive: new Blob([body]).size < 60000, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body })
    .then(() => { S.queue = S.queue.slice(batch.length); save(); FLUSHING = false; if (S.queue.length) flush(); })
    .catch(e => { FLUSHING = false; if (navigator.onLine) reportErr('시트 전송 실패: ' + (e && e.message ? e.message : e)); });
}
window.addEventListener('online', flush);
// 앱을 내릴 때(화면 끔·다른 앱) 지금 상태를 한 번 더(20분 간격·하루 8번 상한은 sendState가 지킴)
if (!VIEW) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { const p = S.profiles && P(); if (p) sendState(p, '앱 내림'); flush(); } });

/* ===== 화면들 ===== */
function vStart() {
  if (VIEW === 'admin' && !S.profiles.length) {
    try { const ps = window.parent.ADMIN_STATE; if (ps && ps.profiles && ps.profiles.length) { S = Object.assign(JSON.parse(JSON.stringify(ps)), { set: { tts: false, rate: 1, url: '', key: '' }, queue: [] }); return go('home'); } } catch (e) { }
    const si = (() => { try { return window.parent.STATE_INFO_TXT ? window.parent.STATE_INFO_TXT() : ''; } catch (e) { return ''; } })();
    try { window.parent.gErr && window.parent.gErr('아이 화면 복원 실패: 보기 화면에 상태 없음' + (si ? ' (' + si + ')' : '')); } catch (e) { }
    app.innerHTML = head() + `<div class="card hl" style="text-align:center"><h1>아이 화면을 불러오지 못했어요</h1><p>${H(si || '받은 상태가 없어요')}</p><button class="primary" id="bRe" style="width:100%">다시 불러오기</button></div>`;
    $('#bRe').onclick = () => location.reload(); return;
  }
  if (S.profiles.length) {
    app.innerHTML = head() + `<h1>누가 공부하나요?</h1>${S.profiles.map(p => `<button class="unit" style="width:100%" data-p="${p.id}"><span class="st">${charSvg('smile', 40)}</span><span class="t"><b>${p.nick}</b><span class="sub">배지 ${G.UNITS.filter(u => p.units[u.id].badge).length}개 · 연속 ${streak(p)}일</span></span></button>`).join('')}<button class="ghost" id="bNew" style="width:100%">+ 새로 만들기</button>`;
    wire();
    app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.cur = b.dataset.p; save(); go('home'); });
    $('#bNew').onclick = () => { S.cur = null; save(); vNew(); };
    return;
  }
  vNew();
}
function vNew() {
  app.innerHTML = head() + `<div class="card hl" style="text-align:center">${charSvg('wow', 110)}<h1>반가워요!</h1><p>이름 대신 쓸 <b>별명</b>을 알려 주세요.</p><input type="text" id="nick" maxlength="10" placeholder="예: 그림왕"><div style="height:12px"></div><button class="primary" id="bGo" style="width:100%">시작하기</button></div>`;
  wire();
  $('#bGo').onclick = () => { const n = $('#nick').value.trim(); if (!n) return toast('별명을 적어 주세요'); newProfile(n); go('dad1'); };
}
function vDad(i) {
  const d = DAD[i];
  app.innerHTML = head() + `<p class="sub">아빠의 마음 · ${i + 1}번째 (전체 3개)</p><div class="card hl dad"><h1>${d.title}</h1><ul>${d.lines.map(l => `<li>${l}</li>`).join('')}</ul><button class="ghost sm" id="bListen">🔊 아빠 목소리 듣기</button></div>
  <div class="row">${i ? `<button class="ghost" data-go="dad${i}">◀ 이전</button>` : ''}<button class="primary" id="bN">${i < 2 ? '다음 ▶' : '좋아, 해 볼게!'}</button></div>`;
  wire();
  playDad(d.audio, false, () => nudge($('#bListen')));
  $('#bListen').onclick = () => playDad(d.audio, true, () => toast('소리를 못 틀었어요. 잠시 뒤 다시 눌러 주세요.'));
  $('#bN').onclick = () => { if (i < 2) go('dad' + (i + 2)); else { const p = P(); if (!p.char) go('name'); else { p.intro = true; save(); go('home'); } } };
}
function vName() {
  app.innerHTML = head() + `<div class="card hl" style="text-align:center">${charSvg('wow', 120)}<h1>이 친구 이름을 지어 줄래요?</h1><p>앞으로 같이 공부할 친구예요. 동글동글 빵 친구!</p><input type="text" id="cn" maxlength="8" placeholder="예: 빵빵이"><div style="height:12px"></div><button class="primary" id="bGo" style="width:100%">이 이름으로 할래요</button></div>`;
  wire();
  speak('이 친구 이름을 지어 줄래요?');
  $('#bGo').onclick = () => { const n = $('#cn').value.trim() || '빵빵이'; const p = P(); p.char = n; p.intro = true; save(); toast(`안녕, ${n}!`); go('tour'); };
}
function vHome() {
  const p = P();
  if (!p) return vStart();
  if (!p.intro) return go(p.char ? 'dad1' : 'dad1');
  firmMig1229(p);
  syncProg(p); // 하루 첫 실행(그리고 진도가 바뀐 뒤)
  setTimeout(fetchReviews, 0);
  if (!VIEW && p.diag && !newsSeen()) setTimeout(() => { if ((location.hash.slice(1) || 'home') === 'home' && !RUN && !newsSeen()) showNews(0); }, 400);
  if (!p.stateLast || p.stateLast.d !== today()) sendState(p, '첫 실행');
  flush();
  if (courseOn(p)) return vCourseHome(); // 「오늘 코스」(course.js). 아래는 예전 홈: 진단 전이거나 설정에서 되돌렸을 때
  const u = curUnit(p), rv = dueReviews(p), set = todaySet(p);
  if (set && !set.extra) extraSet(p, set); // 예전에 만든 오늘의 문제에도 추가 연습지를 붙인다
  const wrongDue = p.wrong.filter(w => w.due <= today()).length;
  let main = p.tour ? '' : `<div class="card hl"><h2>📘 처음이면 사용법부터!</h2><p>${cname()}랑 직접 눌러 보면서 3분 만에 배워요.</p><button class="primary" data-go="tour" style="width:100%">사용법 보기</button></div>`;
  // 시작 순서: ① 진단 → ② 첫 단원 그림 설명·미리보기 → ③ 매일 오늘의 문제
  const stage = !p.diag ? 0 : (u && p.units[u.id].st === 'open' && !Object.values(p.units).some(x => x.st === 'learn' || (x.badge && !x.viaDiag))) ? 1 : 2;
  if (stage < 2) main += `<div class="card"><h2>📅 「오늘의 문제」는 여기서 열려요</h2><ol class="road">${['🔍 10분 진단으로 출발점 찾기', '🖼️ 첫 단원 그림 설명 보고 미리보기 5문제', '📅 다음부터 매일 「오늘의 문제」 + 연습지 출력'].map((t, i) => `<li class="${i < stage ? 'done' : i === stage ? 'now' : ''}">${i < stage ? '✅ ' : ''}${t}${i === stage ? ' <b>← 지금 여기</b>' : ''}</li>`).join('')}</ol></div>`;
  if (!p.diag) main = `<div class="card hl"><h2>🔍 10분 진단</h2><p>어디부터 시작하면 좋을지 찾아볼게요. 시험이 아니라 출발점 찾기예요. 힌트 없이 12문제!</p><button class="primary" id="bDiag" style="width:100%">진단 시작</button></div>` + main;
  else {
    rv.forEach(x => { if (set && set.rv === x.id) { if (!set.done) main += `<div class="card hl"><h2>🔁 오늘은 ${x.no}단원 복습 날!</h2><p>복습 5문제를 먼저 풀고 오늘의 문제를 풀어요. 4개 맞히면 🏅 배지!</p></div>`; return; }
      main += `<div class="card hl"><h2>🔁 3일 뒤 복습 · ${x.title}</h2><p>5문제 중 4개 맞히면 🏅 배지!</p><button class="primary" data-rv="${x.id}" style="width:100%">복습 도전</button></div>`; });
    G.UNITS.forEach(x => { const t = rvDLine(x, p.units[x.id]); if (t) main += `<p class="sub rvd" style="text-align:center;margin:0 0 10px">${t}</p>`; });
    main += askHomeHtml(p);
    main += focusCardHtml(p);
    if (p.mig && p.mig.f1229note && p.mig.f1229note.to && U(p.mig.f1229note.to)) main += `<div class="card hl mignote"><p style="margin:0 0 8px;font-weight:800">${H(MIG1229_NOTE(U(p.mig.f1229note.from), U(p.mig.f1229note.to)))}</p><button class="ghost sm" id="bMigOk" style="width:100%">알겠어요</button></div>`;
    G.UNITS.filter(x => PROG.unitState(p.units[x.id]) === '다지기').forEach(x => { const f = p.units[x.id].firm || {}, ts = (f.types || []).map(t => PROG.typeName(x.id, t)), o = p.units[x.id];
      main += `<div class="card firm"><h2>🔧 다지는 중 · ${x.no}. ${x.title}</h2><p style="margin:0 0 4px">${ts.length ? `「${ts.join('」, 「')}」${G.josaOf(ts[ts.length - 1], '을').slice(ts[ts.length - 1].length)} 한 번 더 단단하게 해요.` : '빠른 점검에서 헷갈린 곳을 한 번 더 단단하게 해요.'}</p><p class="sub" style="margin:0">${o.st === 'open' ? '그림 설명 보고 다지기 문제 5개' : `오늘의 문제를 혼자 90% 이상(10문제면 9개) 맞히면 성공! 문제 푼 날 2번 연달아 성공하면 다음 단원이에요. 쉰 날은 괜찮고, 힌트는 1개까지 괜찮아요. 지금 2번 중 ${(o.fstreak && o.fstreak.n) || 0}번 성공했어요.`} · 지금까지 한 진도는 안 깎여요</p>${o.st === 'open' ? `<button class="primary" data-firm="${x.id}" style="width:100%;margin-top:10px">그림 설명 보고 다지기</button>` : ''}</div>`; });
    // 진단으로 건너뛴 단원 빠른 점검: 하루 1단원, 힌트 없이 5문제
    const qcU = G.UNITS.find(x => p.units[x.id].viaDiag && !p.units[x.id].qc), qcToday = G.UNITS.some(x => p.units[x.id].qc && p.units[x.id].qc.date === today());
    // 12/30 차장님 승인: 4단원을 하는 중이면(단원 확인 도전 통과 전) 숨긴다. 먼저 했다가 떨어지면 그 단원으로 돌아가 4단원이 멈추기 때문. 통과 기준은 그대로
    const u4 = p.units.u4, qcHold = !!u4 && ['open', 'learn'].includes(u4.st) && PROG.unitState(u4) !== '다지기';
    // 새 단원 시험과 같이 뜨는 날은 빠른 점검을 위에 두고 먼저 하게 한다(시험 뒤에 점검에서 떨어지면 새 단원이 멈춘다)
    const qcOn = !!qcU && !qcToday && !qcHold, qcFirst = qcOn && udOffer(p, u);
    const qcCard = !qcOn ? '' : `<div class="card${qcFirst ? ' hl' : ''}"><h2>⚡ 빠른 점검 · ${qcU.no}. ${qcU.title}</h2>${qcFirst ? '<p style="margin:0 0 4px"><b>새 단원 시험보다 이것 먼저 해요.</b></p>' : ''}<p class="sub" style="margin:0 0 8px">진단으로 건너뛴 단원을 잊지 않았는지 힌트 없이 5문제만 봐요. 4개 이상 맞히면 그대로, 3개 이하면 그림 설명부터 다시 해요.</p><button class="${qcFirst ? 'primary' : 'ghost'}" id="bQuick" style="width:100%">빠른 점검 (5문제)</button></div>`;
    if (qcFirst) main += qcCard;
    if (udOffer(p, u)) main += `<div class="card hl udc"><h2>${u.icon} 새 단원 · ${u.no}. ${u.title}</h2><p>${H(u.intro)}</p><p style="margin:0 0 4px"><b>먼저 새 단원 시험 10문제를 봐요. 9개 맞히면 바로 통과!</b></p><p class="sub" style="margin:0 0 10px">힌트는 없어요. 못 넘어도 괜찮아요. 그림 설명부터 같이 해요.</p>${udToday(p) >= UD.perDay ? `<p class="sub" style="margin:0"><b>새 단원 시험은 하루에 1번만 볼 수 있어요. 내일 봐요!</b></p>` : `<button class="primary" id="bUD" style="width:100%">새 단원 시험 보기</button>`}</div>`;
    else if (u && p.units[u.id].st === 'open' && PROG.unitState(p.units[u.id]) !== '다지기') main += `<div class="card hl"><h2>${u.icon} 새 단원 · ${u.no}. ${u.title}</h2><p>${H(u.intro)}</p><p class="sub">그림 설명 + 미리보기 5문제(10분 안팎)를 끝내면 오늘의 문제와 🖨️ 연습지 출력이 열려요. 독서실 가기 전에 집에서 먼저 해요.</p><button class="primary" id="bLesson" style="width:100%">그림 설명 보고 시작하기</button></div>`;
    // 오늘 연습지가 이미 있으면(빠른 점검으로 앞 단원이 다시 열린 날 포함) 그 연습지 카드는 계속 보여 준다
    if (set && (!(u && p.units[u.id].st === 'open') || set.u !== u.id)) {
      const su = U(set.u);
      main += `<div class="card hl"><h2>📅 오늘의 문제 · ${set.label}</h2><p class="sub">${su.no}. ${su.title}${set.items.some(x => x.wi) ? ` · 🔁 복습 ${set.items.filter(x => x.wi).length}개 포함` : ''}</p>
      ${set.done && !set.photo ? `<p style="font-weight:800">거의 끝! 풀이 사진을 찍어 결과와 함께 가족 단톡방(아빠)에 보내요.</p><button class="primary" id="bPaper" style="width:100%">${lic(ICON.cam)}풀이 사진 찍고 결과 보내기</button>${alreadyBtn()}`
      : set.done ? `<p style="font-weight:800">${wrapOf(p).fed ? '오늘 공부 끝! 내일 또 만나요 🎉' : '답 입력·사진 끝! 위에서 1분 마무리를 해요 🌙'}</p><button class="ghost" id="bAgain" style="width:100%">한 번 더 풀어 보기</button>` : `<p>모두 <b>${set.items.length}문제</b>. <b>종이에 연필로 풀이를 쓰면서</b> 풀고, 다 풀면 답을 입력해요. 끝나면 풀이 사진을 아빠에게 보내요.</p>
      ${NP_ON() ? `<button class="primary" id="bNoPrint" style="width:100%;margin-bottom:8px">🖨️ 프린터 없이 하기</button>` : ''}<div class="row"><button class="ghost" id="bPrint">🖨️ 연습지 출력</button><button class="primary" id="bDaily">✏️ 풀기·답 입력</button></div>
      <button class="ghost" id="bMom" style="width:100%;margin-top:8px">👩 엄마에게 출력 부탁하기</button>`}
      ${set.extra ? (set.extra.done ? `<p class="sub" style="margin:8px 0 0">➕ 추가 연습지 ${set.extra.label} 끝 ✓</p>` : `<button class="ghost sm" id="bExtra" style="width:100%;margin-top:8px">➕ 추가 연습지 답 입력 (선택 · ${set.extra.label})</button>`) : ''}</div>`;
      const firmU = PROG.unitState(p.units[u.id]) === '다지기'; // (가) 12/30: 다지는 중 단원은 단원 확인 도전을 숨겨 길을 하나로
      if (firmU) { }
      else if (u.id === set.u && p.units[u.id].st === 'learn' && p.units[u.id].days >= CHECK_DAYS) main += `<div class="card"><h2>🎯 단원 확인 도전</h2><p class="sub">여기를 눌러서 통과해야 다음 단원으로 가요. 10문제 중 8개를 맞히면 통과! (힌트를 연 문제는 반 개로 쳐요)</p><button class="ghost" id="bCheck" style="width:100%">도전하기</button></div>`;
      else if (u.id === set.u && p.units[u.id].st === 'learn') main += `<p class="sub" style="text-align:center;margin:-4px 0 12px">🎯 단원 확인 도전까지 오늘의 문제 ${CHECK_DAYS - p.units[u.id].days}일 더 (${p.units[u.id].days}/${CHECK_DAYS}일)</p>`;
    } else if (!u && !rv.length) main += `<div class="card hl"><h2>🏆 16단원 모두 완료!</h2><p>4~6학년 핵심 단원을 다 끝냈어요. 복습과 「내가 선생님」 그림으로 실력을 지켜요.</p></div>`;
    if (!qcFirst) main += qcCard;
    if (wrongDue && (!set || set.done)) main += `<div class="card"><h2>🔁 다시 볼 문제 ${wrongDue}개</h2><button class="ghost" id="bWrong" style="width:100%">복습하기</button></div>`;
  }
  const badges = G.UNITS.filter(x => p.units[x.id].badge).length;
  app.innerHTML = head() + `${NEWVER && !UPD.later(NEWVER) ? UPD.cardHtml(UPD.pending(NEWLIST, APP_VER, true), H) : ''}<div class="hello">${charSvg('smile')}<div class="bubble">안녕 ${p.nick}! ${cname()}랑 오늘도 한 칸 가 볼까?</div></div>
  ${todayCardHtml(p)}<div class="stat" style="margin:12px 0 14px"><div><b>${streak(p)}</b>연속 일수 🔥</div><div><b>${badges}</b>배지 🏅</div><div><b>${p.wrong.length}</b>복습 대기 🔁</div></div>
  ${reviewCards(p)}${p.diag ? homePlanHtml(p) : ''}
  ${main}
  ${p.diag ? homePlanHtml(p, 'plan') : ''}
  <div class="grid2">
    <button class="tile" data-go="map"><span class="ic">🗺️</span>단원 지도</button>
    <button class="tile" data-go="words"><span class="ic">📖</span>낱말 사전</button>
    <button class="tile" data-go="gallery"><span class="ic">🎨</span>내가 선생님</button>
    <button class="tile" id="bShare"><span class="ic">📨</span>아빠에게 보내기</button>
    <button class="tile" id="bPhoto"><span class="ic">📷</span>그림·영상 보내기</button>
    <button class="tile" data-go="promise"><span class="ic">🤝</span>우리 약속</button>
    <button class="tile" data-go="dad1"><span class="ic">💌</span>아빠의 마음</button>
    <button class="tile" data-go="tour"><span class="ic">📘</span>사용법</button>
    <button class="tile" data-go="settings"><span class="ic">⚙️</span>설정</button>
  </div>`;
  wire();
  nudge(app.querySelector('.card.hl .primary'));
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  if (NEWVER) UPD.bind(app, () => doUpdate(true), NEWVER); // [업데이트] / [나중에]·✕(이번 실행에서만 숨김)
  on('#bDiag', () => startRun('diag', null, itemsFor(p, 'diag')));
  on('#bLesson', () => go('lesson/' + u.id));
  on('#bMigOk', () => { delete p.mig.f1229note; save(); vHome(); });
  on('#bUD', () => startRun('udiag', u.id, itemsFor(p, 'udiag', u.id), `${u.no}단원 시험`));
  on('#bDaily', () => startRun('daily', set.u, set.items, set.label));
  on('#bAgain', () => startRun('similar', set.u, set.items.map(x => ({ ...x, seed: (x.seed ^ 0x51ed27) >>> 0, wi: undefined })), set.label));
  on('#bPrint', () => { extraSet(p, set); printSet(set); });
  on('#bNoPrint', () => go('noprint'));
  on('#bExtra', () => startRun('extra', set.u, set.extra.items, set.extra.label));
  on('#bPaper', () => paperPhoto());
  on('#bSentAlready', alreadySent);
  on('#bWrap', () => go('wrap'));
  on('#bMom', () => askMomPrint(set));
  on('#bQuick', () => { const id = G.UNITS.find(x => p.units[x.id].viaDiag && !p.units[x.id].qc).id; startRun('quick', id, uniq(['easy', 'mid', 'mid', 'hard', 'hard'].map((lv, i) => ({ u: id, lv, seed: H32(`${p.id}|q|${id}|${i}`) })))); });
  on('#bCheck', () => startRun('check', u.id, itemsFor(p, 'check', u.id)));
  on('#bWrong', () => startRun('similar', null, p.wrong.filter(w => w.due <= today()).slice(0, 5).map((w, i) => ({ u: w.u, lv: w.lv, seed: H32(p.id + 'x' + Date.now() + i), wi: w.id }))));
  on('#bShare', () => shareDad(null));
  on('#bPhoto', () => pickMedia(set && !set.done ? set.label : ''));
  focusWire(p); todayWire(p);
  app.querySelectorAll('[data-askseen]').forEach(b => b.onclick = () => { const L = askLog(p); L.seen = (L.seen || []).concat(b.dataset.askseen).slice(-80); save(); vHome(); });
  app.querySelectorAll('[data-rvseen]').forEach(b => b.onclick = () => { p.reviewSeen = (p.reviewSeen || []).concat(b.dataset.rvseen).slice(-60); save(); vHome(); });
  app.querySelectorAll('[data-firm]').forEach(b => b.onclick = () => go('lesson/' + b.dataset.firm));
  app.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => startRun('review', b.dataset.rv, itemsFor(p, 'review', b.dataset.rv)));
}
function vLesson(uid) {
  const u = U(uid), p = P();
  const ex = G.make(uid, 'easy', 777 + u.no);
  app.innerHTML = head('home') + `<h1>${u.icon} ${u.no}. ${u.title}</h1><div class="card"><p style="font-size:1.1rem;font-weight:700">${H(u.intro)}</p><p class="sub">예시: ${H(ex.q)}</p><div id="pl" class="player"></div>${askBtnHtml()}</div>
  <div class="card" id="after" hidden><h2>미리보기 5문제</h2><p>다 맞히면 이 단원은 바로 통과! 틀려도 괜찮아요. 내일부터 같이 연습해요.</p><button class="primary" id="bPrev" style="width:100%">미리보기 시작</button></div>`;
  wire();
  player($('#pl'), ex.steps, { endLabel: '이해했어요 ✓', onEnd: () => { $('#after').hidden = false; $('#after').scrollIntoView({ behavior: 'smooth' }); } });
  setTimeout(() => speak(u.intro + ' ' + ex.steps[0].say), 50);
  $('#bPrev').onclick = () => startRun('preview', uid, itemsFor(p, 'preview', uid));
  const ab = $('#bAsk'); if (ab) ab.onclick = () => askOpen({ u: uid, label: `${u.no}단원 설명`, kind: 'lesson', q: `${u.title}: ${u.intro} (예시: ${ex.q})`, lv: 'easy', seed: 777 + u.no, es: 0, th: 0, tried: '' });
}
/* ===== 개념 카드 (시안 12/21) — ① 그림으로 보기 → ② 빈칸 따라 하기 → ③ 혼자 풀기 2문제
   교재 대신 앱이 개념을 차근차근 맡는다. 그림·음성은 생성기의 steps(fig·say), 숫자도 생성기에서. 한 화면 글은 2줄 이내.
   진도·연속 일수와 따로(side). 첫 대상: 2단원 약분 */
const CONCEPT = {
  u2: { title: '약분', lead: '분수를 더 간단하게 바꾸는 법이에요.', see: 'mid', solve: ['easy', 'mid'],
    follow: pr => { const v = pr.v; return { top: `{${v.a}/${v.b}}을 [[약분]]해요.`, sub: '분자(위)와 분모(아래)를 같은 수로 나눠요.',
      rows: [[`${v.a}과 ${v.b}를 둘 다 딱 나눌 수 있는 가장 큰 수`, 'k', v.k], [`분자: ${v.a} ÷ (방금 찾은 수) =`, 'x', v.x], [`분모: ${v.b} ÷ (방금 찾은 수) =`, 'y', v.y]],
      hint: { k: `${v.a}와 ${v.b}를 둘 다 나눌 수 있는 수 중 가장 큰 수예요.`, x: `${v.a}을 나눌 수로 나눠요.`, y: `${v.b}를 나눌 수로 나눠요.` }, end: `{${v.a}/${v.b}} = {${v.x}/${v.y}} 🎉`, after: '분자와 분모를 1 말고 같은 수로 더 나눌 수 없으면 [[기약분수]]예요.' }; } },
  // t: 그림·따라 하기·혼자 풀기에서 쓸 문제 유형(한 난이도에 유형이 섞여 있을 때)
  u3: { title: '통분', lead: '조각 크기를 똑같이 맞추는 법이에요.', see: 'mid', fo: 'hard', solve: ['easy', 'mid'], t: { see: 'lcd', follow: 'lcd', solve: ['fill', 'lcd'] },
    follow: pr => { const v = pr.v, A = v.a * v.L / v.b, C = v.c * v.L / v.d; return { top: `{${v.a}/${v.b}}과 {${v.c}/${v.d}}을 [[통분]]해요.`, sub: '아래에 곱한 수를 위에도 똑같이 곱해요.',
      rows: [[`${v.b}의 배수에도 ${v.d}의 배수에도 있는 가장 작은 수`, 'L', v.L], [`{${v.a}/${v.b}}의 아래를 그 수로 바꾸면 위 숫자는`, 'A', A], [`{${v.c}/${v.d}}의 아래를 그 수로 바꾸면 위 숫자는`, 'C', C]],
      hint: { L: `${v.b}씩 커지는 수와 ${v.d}씩 커지는 수를 써 보고 처음 같아지는 수를 찾아요.`, A: `아래가 ${v.b}에서 ${v.L}이 됐어요. 몇을 곱했을까요? ${v.a}에도 똑같이 곱해요.`, C: `아래가 ${v.d}에서 ${v.L}이 됐어요. 몇을 곱했을까요? ${v.c}에도 똑같이 곱해요.` }, end: `{${v.a}/${v.b}} = {${A}/${v.L}}, {${v.c}/${v.d}} = {${C}/${v.L}} 🎉`, after: '위와 아래에 같은 수를 곱하면 조각만 더 잘게 나뉘고 크기는 그대로예요.' }; } },
  u7: { title: '최대공약수', lead: '둘 다 나눌 수 있는 가장 큰 수를 찾는 법이에요.', see: 'mid', solve: ['mid', 'mid'],
    follow: pr => { const v = pr.v; return { top: `사탕 ${v.a}개와 젤리 ${v.b}개를 남김없이 똑같이 나눠 줘요.`, sub: '가장 많은 친구에게 나눠 주려면 몇 명일까요?',
      rows: [['나눠 줄 수 있는 가장 많은 친구 수', 'g', v.g], ['그때 한 명이 받는 사탕 수', 'x', v.a / v.g], ['그때 한 명이 받는 젤리 수', 'y', v.b / v.g]],
      hint: { g: `${v.a}의 약수와 ${v.b}의 약수를 써 보고, 둘 다에 있는 가장 큰 수를 찾아요.`, x: `사탕 ${v.a}개를 친구 수로 나눠요.`, y: `젤리 ${v.b}개를 친구 수로 나눠요.` }, end: `${v.a}와 ${v.b}의 [[최대공약수]]는 ${v.g} 🎉`, after: `그래서 {${v.a}/${v.b}}을 한 번에 약분하면 {${v.a / v.g}/${v.b / v.g}}이 돼요.` }; } },
  u9: { title: '분수 ÷ 분수', lead: '나누는 분수가 몇 번 들어가는지 찾는 법이에요.', see: 'hard', fo: 'hard', solve: ['hard', 'hard'], t: { see: 'fDivF', follow: 'fDivF2', solve: ['fDivF', 'fDivF2'] },
    follow: pr => { const v = pr.v, L = v.b * v.d, A = v.a * v.d, C = v.c * v.b, g = G.gcd(A, C), q = C === g ? `${A / g}` : `{${A / g}/${C / g}}`; return { top: `{${v.a}/${v.b}} ÷ {${v.c}/${v.d}}을 계산해요.`, sub: `조각 크기가 같으면 조각 수끼리 나누면 돼요. 아래를 ${L}로 맞춰요.`,
      rows: [[`{${v.a}/${v.b}}의 아래를 ${L}로 바꾸면 위 숫자는`, 'A', A], [`{${v.c}/${v.d}}의 아래를 ${L}로 바꾸면 위 숫자는`, 'C', C]],
      hint: { A: `아래에 ${v.d}를 곱했어요. 위 숫자 ${v.a}에도 똑같이 곱해요.`, C: `아래에 ${v.b}를 곱했어요. 위 숫자 ${v.c}에도 똑같이 곱해요.` }, end: `${A} ÷ ${C} = ${q} 🎉`, after: `뒤집어서 곱해도 똑같아요. {${v.a}/${v.b}} × {${v.d}/${v.c}} = ${q}. 이게 빠른 방법이에요.` }; } }
};
function vConcept(uid, step) {
  const C = CONCEPT[uid], u = U(uid), p = P(); if (!C || !u) return go('home');
  const T = C.t || {}, fl = C.fo || 'mid', seed = seedForType(uid, C.see, T.see, H32(`${p.id}|concept|${uid}|${today()}`)), ex = G.make(uid, C.see, seed);
  let fs0 = seedForType(uid, fl, T.follow, (seed ^ 0x51ed) >>> 0); for (let k = 0; k < 30 && G.make(uid, fl, fs0).q === ex.q; k++) fs0 = seedForType(uid, fl, T.follow, (Math.imul(fs0, 31) + 7) >>> 0); // 따라 하기는 그림 예제와 다른 수로
  const fPr = G.make(uid, fl, fs0), fo = C.follow(fPr);
  const bar = k => `<div class="cstep">${['그림으로 보기', '따라 하기', '혼자 풀기'].map((t, i) => `<span class="${i === k ? 'on' : i < k ? 'done' : ''}">${'①②③'[i]} ${t}</span>`).join('')}</div>`;
  if (step !== 'follow') {
    app.innerHTML = head('home') + `<h1>${u.icon} 개념 카드 · ${C.title}</h1>${bar(0)}<p class="sub" style="margin:0 0 8px">${H(C.lead)}</p><div id="pl" class="player"></div>
    <button class="primary" id="cGo" style="width:100%" hidden>다음: 따라 하기 ▶</button>`;
    wire();
    player($('#pl'), ex.steps, { endLabel: '이해했어요 ✓', onEnd: () => { $('#cGo').hidden = false; nudge($('#cGo')); } });
    $('#cGo').onclick = () => go(`concept/${uid}/follow`);
    return;
  }
  app.innerHTML = head('home') + `<h1>${u.icon} 개념 카드 · ${C.title}</h1>${bar(1)}
  <div class="card cfol"><p class="cq">${H(fo.top)}</p><p class="sub" style="margin:0 0 10px">${H(fo.sub)}</p>
  ${fo.rows.map(([lab, k]) => `<label class="crow"><span>${H(lab)}</span><input inputmode="numeric" autocomplete="off" data-k="${k}"></label><p class="chint" id="ch_${k}" hidden></p>`).join('')}
  <div id="cEnd" hidden><p class="cend">${H(fo.end)}</p>${fo.after ? `<p class="sub" style="text-align:center;margin:6px 0 0">${H(fo.after)}</p>` : ''}</div></div>
  <button class="primary" id="cChk" style="width:100%">확인</button>
  <button class="primary" id="cSolve" style="width:100%" hidden>다음: 혼자 풀기 2문제 ▶</button>`;
  wire();
  const want = Object.fromEntries(fo.rows.map(r => [r[1], r[2]]));
  $('#cChk').onclick = () => { let all = true;
    app.querySelectorAll('.crow input').forEach(inp => { const k = inp.dataset.k, ok = +inp.value === want[k] && inp.value.trim() !== ''; inp.classList.toggle('ok', ok); inp.classList.toggle('no', !ok);
      const h = $('#ch_' + k); h.hidden = ok; if (!ok) h.innerHTML = H(fo.hint[k]); if (!ok) all = false; });
    if (all) { $('#cEnd').hidden = false; $('#cChk').hidden = true; $('#cSolve').hidden = false; nudge($('#cSolve')); speak(G.speech(fo.end)); } };
  // 혼자 풀기: 그림·따라 하기 예제와 같은 문제가 나오지 않게 씨앗을 바꿔 가며 고른다
  const usedQ = new Set([ex.q, fPr.q]);
  $('#cSolve').onclick = () => startRun('concept', uid, uniq(C.solve.map((lv, i) => { const st = (T.solve || [])[i]; let sd = seedForType(uid, lv, st, H32(`${p.id}|cs|${uid}|${today()}|${i}`)); for (let k = 0; k < 30 && usedQ.has(G.make(uid, lv, sd).q); k++) sd = seedForType(uid, lv, st, (Math.imul(sd, 31) + 7) >>> 0); usedQ.add(G.make(uid, lv, sd).q); return { u: uid, lv, seed: sd }; })), `${u.no}단원 개념`);
}
function vMap() {
  const p = P();
  const ic = { locked: '🔒', open: '🔓', learn: '✏️', review: '🔁', done: '🏅' };
  const tx = { locked: '아직 잠겨 있어요', open: '그림 설명부터 시작해요', learn: '연습 중', review: '3일 뒤 복습 기다리는 중', done: '배지 획득!' };
  app.innerHTML = head('home') + `<h1>🗺️ 단원 지도</h1><p class="sub">4~6학년 수학을 한 칸씩 열어 가요.</p>${courseOn(p) ? `<div class="stat" style="margin:0 0 14px"><div><b>${streak(p)}</b>연속 일수 🔥</div><div><b>${G.UNITS.filter(x => p.units[x.id].badge).length}</b>배지 🏅</div><div><b>${p.wrong.length}</b>복습 대기 🔁</div></div>` : ''}
  ${[['1부 · 분수', G.UNITS.filter(u => !u.part)], ['2부 · 4~6학년 핵심', G.UNITS.filter(u => u.part)]].map(([h, us], k) => `<h2${k ? ' style="margin-top:16px"' : ''}>${h}</h2>` + us.map(u => { const s = p.units[u.id]; return `<div class="unit ${s.st === 'locked' ? 'locked' : ''}"><span class="st">${ic[s.st]}</span><span class="t"><b>${u.no}. ${u.title}</b><span class="sub">${s.st === 'review' ? (rvDLine(u, s) || `${md(s.due)}에 복습`) : tx[s.st]}${s.fast ? ' · 빠른 통과' : ''}${s.viaDiag ? ' · 진단 통과' : ''}${PROG.unitState(s) === '다지기' ? ' · 🔧 다지는 중' : ''}${s.days ? ` · ${s.days}일 연습` : ''}</span></span>${s.st !== 'locked' ? `<button class="ghost sm" data-l="${u.id}">그림 설명</button>${CONCEPT[u.id] ? `<button class="ghost sm" data-go="concept/${u.id}">개념 카드</button>` : ''}` : ''}</div>`; }).join('')).join('')}`;
  wire();
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => go('lesson/' + b.dataset.l));
}
function vWords() {
  app.innerHTML = head('home') + `<h1>📖 낱말 사전</h1><p class="sub">어려운 말을 쉬운 말과 그림으로 알려 줘요. 문제 속 <span class="w" data-w="통분">밑줄 친 말</span>을 눌러도 나와요.</p>
  ${Object.keys(G.GLOSS).map(w => `<button class="unit" style="width:100%;text-align:left" data-w2="${w}"><span class="st">📖</span><span class="t"><b>${w}</b><span class="sub">${H(G.GLOSS[w].easy)}</span></span></button>`).join('')}`;
  wire();
  app.querySelectorAll('[data-w2]').forEach(b => b.onclick = () => showWord(b.dataset.w2));
}
/* ===== 사용법 튜토리얼 (직접 해 보며 배우기) ===== */
const TOUR = [
  { t: '사용법을 알려 줄게!', say: '안녕! 나랑 같이 이 앱 쓰는 법을 하나씩 해 보자. 직접 눌러 보면서 배우는 거야.',
    demo: () => `<div class="stat"><div><b>🔥</b>연속 일수</div><div><b>🏅</b>배지</div><div><b>🔁</b>복습 대기</div></div><p class="sub" style="margin-top:10px">며칠째 하고 있는지, 배지를 몇 개 모았는지, 다시 볼 문제가 몇 개인지는 「단원 지도」 맨 위에 나와요.</p>` },
  { t: '1. 매일 할 일은 「오늘 코스」', say: '앱을 열면 오늘 코스가 있어. 1번부터 차례로 하고, 파란 버튼만 누르면 돼. 1번은 거의 매일 오늘의 문제야.',
    demo: () => `<div class="card hl" style="margin:0"><h2>오늘의 문제 · 1-01</h2><p class="sub">문제 위에 있는 <b>오늘의 번호</b>가 연습지와 같아요</p><button class="primary cbig" disabled>오늘의 문제 시작</button></div>
    <ol style="margin:12px 0 0;padding-left:20px"><li>🖨️ 연습지를 뽑거나 화면으로 문제를 봐요</li><li>✏️ 종이에 풀어요</li><li>🔍 막히면 연습지 <b>마지막 장 그림 힌트</b>를 봐요</li><li>📱 다 풀면 「답 넣기」로 답을 넣어요</li><li>📷 <b>풀이 사진</b>을 찍어 보내면 오늘의 문제 끝! 닌텐도도 열려요</li></ol>` },
  { t: '2. 분수 답 쓰는 법', say: '분수는 위 칸에 위 숫자, 아래 칸에 아래 숫자를 써. 막대 과자 6조각 중 5조각을 먹었으면? 직접 써 보자!', need: true,
    demo: () => `${G.bars([{ n: 6, f: 'aaaaa' }])}<p style="font-weight:700;text-align:center">6조각 중 5조각을 먹었어요. 분수로 쓰면?</p><div class="ans"><div class="stack"><input name="n" inputmode="numeric" placeholder="위"><hr><input name="d" inputmode="numeric" placeholder="아래"></div></div><button class="primary" data-try style="width:100%">확인</button><div data-fb></div>`,
    check: el => el.querySelector('[name=n]').value.trim() === '5' && el.querySelector('[name=d]').value.trim() === '6', ok: '잘했어! {5/6}처럼 아래는 전체 조각 수, 위는 먹은 조각 수야.', no: '위 칸에 5, 아래 칸에 6을 써 볼까?' },
  { t: '3. 통째 막대가 있을 때', say: '통째 막대가 있으면 왼쪽 통째 칸에 개수를 써. 통째 1개와 3조각 중 1조각이면? 써 보자!', need: true,
    demo: () => `${G.bars([{ n: 3, f: 'aaa', lab: '1개' }, { n: 3, f: 'b' }])}<p style="font-weight:700;text-align:center">통째 막대 1개 + 3조각 중 1조각</p><div class="ans"><div class="whole"><div class="lbl">통째</div><input name="w" inputmode="numeric"></div><div class="stack"><input name="n" inputmode="numeric" placeholder="위"><hr><input name="d" inputmode="numeric" placeholder="아래"></div></div><p class="sub" style="text-align:center">통째 막대가 없으면 왼쪽 칸은 비워 둬요</p><button class="primary" data-try style="width:100%">확인</button><div data-fb></div>`,
    check: el => el.querySelector('[name=w]').value.trim() === '1' && el.querySelector('[name=n]').value.trim() === '1' && el.querySelector('[name=d]').value.trim() === '3', ok: '완벽해! 이게 {1 1/3}이야. 이런 분수를 [[대분수]]라고 해.', no: '통째 칸에 1, 위에 1, 아래에 3을 써 볼까?' },
  { t: '4. 모르는 낱말은 눌러 봐', say: '파란 밑줄이 있는 낱말은 눌러 볼 수 있어. 통분을 눌러 봐!', need: true,
    demo: () => `<p class="qbox" style="text-align:center">${H('{1/2}과 {1/3}을 [[통분]]해 보자')}</p><p class="sub" style="text-align:center">👆 파란 밑줄 낱말을 눌러 보세요</p><div data-fb></div>`,
    word: true, ok: '맞아! 모르는 말은 언제든 눌러서 쉬운 말과 그림으로 볼 수 있어. 「📖 낱말 사전」에도 다 모여 있어.' },
  { t: '5. 도움 버튼 두 개', say: '문제가 무슨 말인지 모르겠으면 무슨 말이야 버튼, 그림으로 보고 싶으면 그림으로 보여줘 버튼을 눌러. 둘 다 눌러 봐!', need: true,
    demo: () => `<p class="qbox">${H('{1/2} + {1/3} = ?')}</p><div class="helpers"><button data-easy>🗣️ 무슨 말이야?</button><button data-pic>🖼️ 그림으로 보여줘</button></div><div class="easy" data-easybox hidden>${H('막대 과자 {1/2}만큼이랑 {1/3}만큼을 합치면 얼마가 될까? 라는 뜻이에요.')}</div><div data-pl></div><div data-fb></div>` },
  { t: '6. 틀려도 괜찮아', say: '틀리면 바로 답을 알려 주지 않고, 힌트, 그림, 풀이 순서로 도와줄 거야. 스스로 해내는 게 제일 멋진 거야.',
    demo: () => `<table style="width:100%;border-collapse:collapse;font-size:.98rem">${[['1번 틀리면', '💡 힌트 한 줄'], ['2번 틀리면', '🖼️ 그림으로 같이 보기'], ['3번 틀리면', '📖 풀이 보기 + 비슷한 문제 한 번 더']].map(r => `<tr><td style="padding:8px;border:1px solid var(--line);font-weight:800">${r[0]}</td><td style="padding:8px;border:1px solid var(--line)">${r[1]}</td></tr>`).join('')}</table>
    <div class="stat"><div><b style="color:var(--ok)">■</b>혼자 맞힘</div><div><b style="color:var(--warn)">■</b>힌트로 맞힘</div><div><b style="color:var(--bad)">■</b>다시 볼 문제</div></div><p class="sub" style="margin-top:8px">위쪽 막대 색으로 어떻게 풀었는지 보여요. 다시 볼 문제는 며칠 뒤에 새 숫자로 돌아와요.</p>` },
  { t: '7. 배지 모으기', say: '단원 확인에서 열 문제 중 여덟 개, 그리고 삼 일 뒤 복습에서 다섯 문제 중 네 개를 맞히면 배지를 받아. 배지를 받으면 나한테 그림으로 설명해 줘!',
    demo: () => `<ol style="padding-left:20px;margin:0"><li>✏️ 「오늘의 문제」로 연습 (4일 이상)</li><li>🎯 「단원 확인 도전」 10문제 중 8개 → 다음 단원이 열려요</li><li>🔁 3일 뒤 「복습」 5문제 중 4개 → 🏅 배지!</li><li>🎨 「내가 선생님」 — ${cname()}에게 그림으로 설명해 주기</li></ol><div class="badge">🏅</div>` },
  { t: '8. 이것도 알아 두자', say: '소리 버튼으로 읽어주기를 켜고 끌 수 있어. 코스에 있는 오늘 보고 보내기로 아빠한테 알려 줘. 이제 진단하러 가 볼까?',
    demo: () => `<div class="grid2"><div class="tile">🔊<span class="sub">읽어주기 켜기·끄기 (오른쪽 위)</span></div><div class="tile">📨<span class="sub">오늘 보고 보내기 (코스 안)</span></div><div class="tile">🗺️<span class="sub">단원 지도 (맨 아래)</span></div><div class="tile">📘<span class="sub">사용법 다시 보기 (맨 아래 메뉴)</span></div></div>` }
];
function vTour(i) {
  const s = TOUR[i], p = P();
  app.innerHTML = head('home') + `<div class="prog">${TOUR.map((_, k) => `<i class="${k < i ? 'ok' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
  <div class="hello" style="margin-bottom:12px">${charSvg(i === TOUR.length - 1 ? 'yay' : i ? 'explain' : 'hi', 72)}<div class="bubble">${H(s.say)}</div></div>
  <div class="card hl" id="tDemo"><h2>${s.t}</h2>${s.demo()}</div>
  <div class="row">${i ? `<button class="ghost" id="tPrev">◀ 이전</button>` : `<button class="ghost" id="tSkip">건너뛰기</button>`}<button class="primary" id="tNext" ${s.need ? 'disabled' : ''}>${i < TOUR.length - 1 ? (s.need ? '해 보면 열려요' : '다음 ▶') : (p && !p.diag ? '진단하러 가기 ▶' : '홈으로 ▶')}</button></div>`;
  wire();
  const el = $('#tDemo'), nx = $('#tNext'), fb = el.querySelector('[data-fb]');
  const pass = msg => { if (fb) { fb.innerHTML = `<div class="fb ok" style="margin-top:10px">${H(msg)}</div>`; bindWords(fb); pop(fb.firstElementChild); } nx.disabled = false; nx.textContent = '다음 ▶'; speak(msg); nudge(nx); const c = app.querySelector('.hello .chr'); if (c) c.outerHTML = charSvg('yay', 72); };
  speak(s.say);
  // 해 볼 곳 강조: 체크 버튼·낱말·두 도움 버튼, 없으면 다음 버튼
  nudge(s.need ? [...el.querySelectorAll('[data-try],.w,[data-easy],[data-pic],input')].filter(x => x.tagName !== 'INPUT' || !x.value).slice(0, 3) : nx);
  if (s.check) {
    el.querySelector('[data-try]').onclick = () => { if (s.check(el)) pass(s.ok); else { fb.innerHTML = `<div class="fb tip" style="margin-top:10px">${H(s.no)}</div>`; speak(s.no); shake(el.querySelector('[data-try]')); const c = app.querySelector('.hello .chr'); if (c) c.outerHTML = charSvg('think', 72); } };
  }
  if (s.word) el.querySelectorAll('.w').forEach(w => w.addEventListener('click', () => setTimeout(() => pass(s.ok), 50)));
  if (el.querySelector('[data-easy]')) {
    const did = { e: false, p: false };
    const upd = () => { if (did.e && did.p) pass('좋아! 막히면 이 두 버튼부터 눌러 봐. 그림 힌트를 보면 반 개로 쳐 주지만, 그래도 해내는 게 훨씬 멋져.'); };
    el.querySelector('[data-easy]').onclick = () => { el.querySelector('[data-easybox]').hidden = false; speak('막대 과자 2분의 1만큼이랑 3분의 1만큼을 합치면 얼마가 될까? 라는 뜻이에요.', true); did.e = true; upd(); };
    el.querySelector('[data-pic]').onclick = () => { const pl = el.querySelector('[data-pl]'); pl.className = 'player'; player(pl, demoSteps(), { endLabel: '그림 다 봤어요 ✓', onEnd: () => { pl.innerHTML = ''; pl.className = ''; } }); did.p = true; upd(); };
  }
  const prev = $('#tPrev'); if (prev) prev.onclick = () => vTour(i - 1);
  const skip = $('#tSkip'); if (skip) skip.onclick = () => endTour();
  nx.onclick = () => { if (i < TOUR.length - 1) { hush(); window.scrollTo(0, 0); vTour(i + 1); } else endTour(); };
}
function demoSteps() {
  return [
    { fig: G.bars([{ n: 2, f: 'a', lab: [1, 2] }, { n: 3, f: 'b', lab: [1, 3] }]), say: '조각 크기가 달라서 바로 더할 수 없어요.' },
    { fig: G.bars([{ n: 6, f: 'aaa', lab: [3, 6] }, { n: 6, f: 'bb', lab: [2, 6] }]), say: '둘 다 6조각으로 자르면([[통분]]) {3/6}과 {2/6}이 돼요.' },
    { fig: G.bars([{ n: 6, f: 'aaabb', lab: [5, 6] }]), say: '같은 크기 조각끼리 모으면 3 + 2 = 5조각. {5/6} 🎉' }
  ];
}
function endTour() { const p = P(); if (p) { p.tour = true; save(); } hush(); go('home'); }

let DRAW_TOPIC = '';
function vGallery() {
  const p = P();
  app.innerHTML = head('home') + `<h1>🎨 내가 선생님</h1><p>${cname()}에게 배운 걸 그림으로 설명해 줘요. 그림은 여기에 모여요.</p><button class="primary" data-go="draw" style="width:100%;margin-bottom:14px">새 그림 그리기</button>
  ${p.gallery.length ? `<div class="gal">${p.gallery.map((g, i) => `<img src="${g.img}" alt="${g.topic}" data-i="${i}">`).join('')}</div>` : '<p class="sub">아직 그림이 없어요. 단원을 통과하면 그려 봐요!</p>'}`;
  wire();
  app.querySelectorAll('[data-i]').forEach(im => im.onclick = () => { const g = p.gallery[+im.dataset.i]; sheet(`<h2>${g.topic || '내 그림'}</h2><p class="sub">${md(g.date)}</p><img src="${g.img}" style="width:100%;border-radius:12px;background:#fff"><div class="row" style="margin-top:10px"><button class="ghost" id="gDel">지우기</button><button class="primary" id="gSend">📨 아빠에게</button></div>`); $('#gSend').onclick = () => shareFile(dataUrlFile(g.img, 'drawing.jpg'), '내가 선생님 · ' + (g.topic || '그림')); $('#gDel').onclick = () => { if (confirm('이 그림을 지울까요?')) { p.gallery.splice(+im.dataset.i, 1); save(); closeSheet(); vGallery(); } }; });
}
function vDraw() {
  const topic = DRAW_TOPIC || '오늘 배운 것';
  app.innerHTML = head('gallery') + `<h1>✏️ ${cname()}에게 설명해 줘</h1><p>주제: <b>${topic}</b><br><span class="sub">막대 과자, 피자, 빵으로 그려서 설명해 봐요!</span></p>
  <canvas id="cv" width="800" height="600"></canvas>
  <div class="pens">${['#222222', '#8b4a1c', '#e8913a', '#43a86f', '#1f66d1', '#e0457b'].map((c, i) => `<button data-c="${c}" style="background:${c}" class="${i ? '' : 'on'}"></button>`).join('')}<button data-c="erase" style="background:#fff" title="지우개">🧽</button></div>
  <div class="row"><button class="ghost" id="cClr">다 지우기</button><button class="primary" id="cSave">저장</button></div>`;
  wire();
  const cv = $('#cv'), cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 800, 600); cx.lineCap = cx.lineJoin = 'round';
  let col = '#222222', drawing = false, last = null;
  app.querySelectorAll('.pens button').forEach(b => b.onclick = () => { col = b.dataset.c; app.querySelectorAll('.pens button').forEach(x => x.classList.toggle('on', x === b)); });
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 800 / r.width, (e.clientY - r.top) * 600 / r.height]; };
  cv.onpointerdown = e => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!drawing) return; const q = pos(e); cx.strokeStyle = col === 'erase' ? '#fff' : col; cx.lineWidth = col === 'erase' ? 28 : 6; cx.beginPath(); cx.moveTo(...last); cx.lineTo(...q); cx.stroke(); last = q; };
  cv.onpointerup = cv.onpointercancel = () => drawing = false;
  $('#cClr').onclick = () => { cx.fillStyle = '#fff'; cx.fillRect(0, 0, 800, 600); };
  $('#cSave').onclick = () => {
    const p = P(); const c2 = document.createElement('canvas'); c2.width = 480; c2.height = 360; c2.getContext('2d').drawImage(cv, 0, 0, 480, 360);
    p.gallery.unshift({ img: c2.toDataURL('image/jpeg', 0.7), topic, date: today() }); p.gallery = p.gallery.slice(0, 40); save(); DRAW_TOPIC = '';
    toast(`${cname()}: 와, 이제 알겠어! 고마워 🎉`); go('gallery');
  };
}
// 업데이트 내역(날짜별, 최신이 위)
function changelogHtml() {
  const list = (typeof CHANGELOG !== 'undefined' ? CHANGELOG : []).filter(c => c.kid);
  return typeof UPD !== 'undefined' && UPD.clHtml ? UPD.clHtml(list, H) : `<ul>${list.map(c => `<li><b>${c.d}</b> · ${c.v}<br>${c.t.map(H).join(' / ')}</li>`).join('')}</ul>`;
}
function vSettings() {
  const p = P();
  app.innerHTML = head('home') + `<h1>⚙️ 설정</h1>
  <div class="card"><h2>공부하는 사람</h2><label class="f">별명</label><input type="text" id="sNick" value="${p.nick}"><label class="f">캐릭터 이름</label><input type="text" id="sChar" value="${p.char || ''}">
  <div class="row" style="margin-top:10px"><button class="ghost" id="sSwitch">다른 사람으로 바꾸기</button></div><p class="sub" style="margin:10px 0 0;text-align:right">앱 버전 ${APP_VER}</p></div>
  <div class="card"><h2>✨ 새로 바뀐 점</h2><button class="ghost" id="sNews" style="width:100%">새로 바뀐 점 다시 보기</button></div>
  <div class="card"><h2>🔄 앱 업데이트</h2><p class="sub" style="margin:0 0 8px">지금 버전 <b>${APP_VER}</b> · 기록과 진도는 그대로 남아요.</p><button class="ghost" id="sUpd" style="width:100%">🔄 최신 버전으로 업데이트</button>
  <details style="margin-top:10px"><summary style="font-weight:800;cursor:pointer">📋 업데이트 내역</summary>${changelogHtml()}<button class="ghost sm" type="button" onclick="this.closest('details').open=false" style="width:100%;margin-top:6px">접기 ▴</button></details></div>
  <div class="card"><h2>글자 크기</h2>${typeof UI !== 'undefined' ? UI.html('fzseg') : ''}</div>
  <div class="card"><div class="switch"><span>홈 화면</span><button class="ghost sm" id="sHome">${S.set.oldHome ? '예전 홈' : '오늘 코스'}</button></div></div>
  <div class="card"><div class="switch"><span>🖨️ 프린터 없이 하기</span><button class="ghost sm" id="sNp">${NP_ON() ? '켜짐' : '꺼짐'}</button></div></div>
  <div class="card"><h2>읽어주기</h2><div class="switch"><span>소리 내어 읽기</span><button class="ghost sm" id="sTts">${S.set.tts ? '켜짐 🔊' : '꺼짐 🔇'}</button></div>
  <div class="switch"><span>읽는 속도</span><span class="row" style="flex:none;gap:6px"><button class="ghost sm ${S.set.rate < 0.95 ? 'primary' : ''}" data-r="0.85">천천히</button><button class="ghost sm ${S.set.rate >= 0.95 ? 'primary' : ''}" data-r="1">보통</button></span></div>
  <label class="f">기기 목소리 (문제 읽기용)</label><select id="sVoice">${(('speechSynthesis' in window) ? speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)) : []).map(v => `<option ${VOICE && v.name === VOICE.name ? 'selected' : ''}>${v.name}</option>`).join('') || '<option>이 기기에는 한국어 목소리가 없어요</option>'}</select>
  <p class="sub">사용법·아빠의 마음·낱말 설명은 성우 녹음으로 나와요. 숫자가 바뀌는 문제 글만 기기 목소리로 읽어요. 이름에 "Natural"이나 "Online"이 붙은 목소리가 가장 자연스러워요.</p>
  <button class="ghost sm" id="sTest" style="margin-top:10px">🔊 들어 보기</button></div>
  <div class="card"><h2>아빠 기록 시트 (구글)</h2><p class="sub">아빠가 알려 준 주소와 비밀 코드를 한 번만 넣어요.</p>
  <label class="f">시트 연결 주소</label><input type="url" id="sUrl" value="${S.set.url}" placeholder="https://script.google.com/macros/s/.../exec">
  <label class="f">비밀 코드</label><input type="password" id="sKey" value="${S.set.key}">
  <div class="row" style="margin-top:10px"><button class="ghost" id="sSend">시험으로 한 줄 보내기</button></div><p class="sub" style="margin-top:8px">보내지 못한 기록: ${S.queue.length}개 (인터넷이 되면 자동으로 보내요)</p></div>
  <div class="card"><h2>기록</h2><p class="sub">진단: ${p.diag ? `${md(p.diag.date)} · ${p.diag.score}/${p.diag.total}` : '아직'} · 공부한 날 ${Object.keys(p.log).length}일</p></div>
  <button class="primary" id="sSave" style="width:100%">저장</button>`;
  wire();
  $('#sTts').onclick = () => { S.set.tts = !S.set.tts; save(); vSettings(); };
  $('#sHome').onclick = () => { S.set.oldHome = !S.set.oldHome; save(); vSettings(); courseTabs('settings'); };
  $('#sNp').onclick = () => { S.set.noprint = !NP_ON(); save(); vSettings(); };
  if (typeof UI !== 'undefined') UI.wire(app);
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { S.set.rate = +b.dataset.r; save(); vSettings(); });
  $('#sTest').onclick = () => tts('분모가 다른 분수는 먼저 통분해요. 2분의 1은 6분의 3이에요.', true);
  const sv = $('#sVoice'); if (sv) sv.onchange = () => { S.set.voice = sv.value; save(); pickVoice(); tts('이 목소리로 문제를 읽어 줄게요. 2분의 1 더하기 3분의 1은 얼마일까요?', true); };
  $('#sSwitch').onclick = () => { S.cur = null; save(); go('start'); };
  $('#sUpd').onclick = () => doUpdate(true);
  $('#sNews').onclick = () => showNews(0);
  const keep = () => { p.nick = $('#sNick').value.trim() || p.nick; p.char = $('#sChar').value.trim() || p.char; S.set.url = $('#sUrl').value.trim(); S.set.key = $('#sKey').value.trim(); save(); };
  $('#sSave').onclick = () => { keep(); toast('저장했어요'); go('home'); };
  $('#sSend').onclick = () => { keep(); if (!S.set.url) return toast('주소를 먼저 넣어 주세요'); sendRow({ date: today(), nick: p.nick, kind: '연결 시험', unit: '-', label: '', correct: 0, half: 0, total: 0, score: 0, hints: 0, mins: 0, words: '', note: '시트 연결 확인' }); toast('보냈어요! 아빠 시트에 한 줄이 생겼는지 확인해 주세요'); };
}

/* ===== 관리자용: 상태 스냅샷(kind '상태')과 오류(kind '오류') =====
   상태: 하루 첫 실행·마무리·공부 끝(서술형·생각 문제 포함)·앱 내릴 때 현재 프로필을 보냄(하루 최대 8번, 앱 내림은 20분 간격). (별명 외 개인정보 없음. 그림 갤러리·시트 주소·비밀 코드는 빼고, 같은 날 같은 내용이면 안 보냄).
   메모 = "S1:" + base64(deflate-raw(JSON)) (CompressionStream 없으면 "J1:" + JSON), 4만 자 이하. */
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function packState(o) {
  const j = JSON.stringify(o);
  if (typeof CompressionStream === 'undefined') return 'J1:' + j;
  const cs = new Blob([j]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return 'S1:' + b64(new Uint8Array(await new Response(cs).arrayBuffer()));
}
function snapOf(p, lite) {
  const q = JSON.parse(JSON.stringify(p)); delete q.gallery; delete q.stateLast; delete q.progLast;
  const keep = (o, n) => { if (!o) return o; const ks = Object.keys(o).sort(); ks.slice(0, Math.max(0, ks.length - n)).forEach(k => delete o[k]); return o; };
  keep(q.plans, 14); keep(q.checks, 14); keep(q.wrap, 14); keep(q.act, 7);
  if (lite) { delete q.words; keep(q.log, 60); keep(q.act, 0); }
  return { v: 1, ver: APP_VER, at: new Date().toISOString(), prof: q };
}
let STATE_BUSY = false;
async function sendState(p, when) {
  if (VIEW || !p || !S.set.url || STATE_BUSY || typeof btoa === 'undefined') return;
  STATE_BUSY = true;
  try {
    const o = snapOf(p, false), h = G.hash(JSON.stringify(o.prof)).toString(36), d = today(); // 보낸 시각(at)은 빼고 비교
    const L = p.stateLast && p.stateLast.d === d ? p.stateLast : { d, h: '', n: 0, t: 0 };
    if (L.h === h) return;
    if ((L.n || 0) >= 8) return;
    if (when === '앱 내림' && Date.now() - (L.t || 0) < 20 * 60e3) return; // 앱 내림만 20분 간격(공부 끝·서술형 제출은 바로)
    let memo = await packState(o);
    if (memo.length > 40000) memo = await packState(snapOf(p, true));
    if (memo.length > 40000) return;
    p.stateLast = { d, h, n: (L.n || 0) + 1, t: Date.now() }; save();
    sendRow({ date: d, nick: p.nick, kind: '상태', unit: when, label: APP_VER, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: memo });
  } catch (e) { } finally { STATE_BUSY = false; }
}
// 오류: 앱 버전 | 기기·브라우저 | 화면 | 메시지 앞 200자. 같은 메시지는 하루 최대 3번
function devName() {
  const u = navigator.userAgent || '', ios = /OS (\d+)[_.](\d+)/.exec(u), and = /Android (\d+)/.exec(u);
  const os = /iPhone|iPad|iPod/.test(u) && ios ? `iOS ${ios[1]}.${ios[2]}` : and ? `Android ${and[1]}` : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : '기타';
  const br = /KAKAOTALK/i.test(u) ? '카톡' : /SamsungBrowser/.test(u) ? '삼성' : /CriOS|Chrome\//.test(u) ? '크롬' : /FxiOS|Firefox\//.test(u) ? '파이어폭스' : /Safari\//.test(u) ? '사파리' : '기타';
  const sa = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone ? ' 홈화면' : '';
  return `${os} ${br}${sa}`;
}
function reportErr(msg) {
  if (VIEW) return;
  try {
    msg = String(msg || '알 수 없는 오류').replace(/\s+/g, ' ').slice(0, 200);
    const d = today(), k = 'm3dho-err', h = G.hash(msg).toString(36);
    let st = {}; try { st = JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { }
    if (st.d !== d || !st.c) st = { d, c: {} }; // 같은 문구는 기기당 하루 최대 3번(관리 앱 '하루 3번 이상이면 올림' 판정용, 전송량 상한)
    if ((st.c[h] || 0) >= 3) return;
    st.c[h] = (st.c[h] || 0) + 1; localStorage.setItem(k, JSON.stringify(st));
    const scr = (location.hash || '#home').slice(0, 30), p = P && S.profiles ? P() : null;
    sendRow({ date: d, nick: p ? p.nick : '', kind: '오류', unit: scr, label: APP_VER, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: `${APP_VER} | ${devName()} | ${scr} | ${msg}` });
  } catch (e) { }
}
window.addEventListener('error', e => reportErr((e && e.message ? e.message : 'error') + (e && e.filename ? ` @${String(e.filename).split('/').pop()}:${e.lineno}` : '')));
window.addEventListener('unhandledrejection', e => { const r = e && e.reason; reportErr('Promise: ' + (r && r.message ? r.message : String(r))); });
/* ===== 진도 줄(kind '진도') =====
   시트 「한눈에」는 진단으로 건너뛴 단원을 못 봐서 0%로 센다 → 앱이 아는 단원별 상태를 한 줄로 보낸다(개인정보 없음).
   메모 예: "u1:다시0 u2:진단100 u3:진단100 u4:연습45 u5:잠김0 …"  (상태 + 진행 %)
   상태: 완료(배지) · 진단(진단 통과, 빠른 점검 전) · 복습(단원 확인 통과, 3일 뒤 복습 전) · 연습(오늘의 문제 중) · 다시(빠른 점검으로 다시 열림) · 시작(새 단원, 그림 설명 전) · 잠김 */
const progMemo = p => PROG.progMemo(G.UNITS, p.units); // 단원 상태·%는 prog.js(보호자 앱·아침 요약과 같은 규칙)
// 진도가 바뀌었거나 그날 처음이면 한 줄 보낸다(같은 날 같은 내용이면 안 보냄)
function syncProg(p) {
  if (!p || !p.diag) return;
  const m = progMemo(p), d = today();
  if (p.progLast && p.progLast.d === d && p.progLast.m === m.memo) return;
  p.progLast = { d, m: m.memo }; save();
  sendRow({ date: d, nick: p.nick, kind: '진도', unit: '', label: `${m.done}/${G.UNITS.length}`, correct: m.done, half: '', total: G.UNITS.length, score: m.pct, hints: '', mins: '', words: '', note: m.memo });
}
/* ===== 새로 바뀐 점(12월 10일) — 업데이트 뒤 처음 열 때 1회, 설정 「새로 바뀐 점 다시 보기」. 문구는 승인본 그대로 ===== */
const NEWS_ID = '2026-12-10';
const NEWS = [{"t": "✍️ 서술형 문제가 생겼어", "b": ["오늘의 문제 마지막 ⑩번은 서술형이야.", "답만 쓰는 게 아니라, 어떻게 풀었는지 종이에 5칸으로 써 보는 거야.", "① 무엇을 구하는지 ② 식 ③ 계산 ④ 답(단위까지) ⑤ 왜 그렇게 했는지", "처음 1주는 연습지 첫 장에 있는 예시를 보고 **똑같이 따라 써도 괜찮아!**"]}, {"t": "✍️ 종이에 쓰고, 앱에 옮겨 써", "b": ["서술형과 생각 문제는 종이에 먼저 풀어. 그다음 앱 칸에 그대로 옮겨 써. 길게 써도 괜찮아.", "다 쓰면 모범 답안을 보고 ○/△로 스스로 체크해. 체크는 솔직하게 해도 돼."]}, {"t": "📝 답 모양이 적혀 있어", "b": ["문제 밑에 「대분수로 답해요」처럼 작은 글씨가 생겼어.", "그 모양으로 쓰면 돼. 혹시 다른 모양으로 써도 값이 맞으면 정답이고,", "내가 바른 모양을 알려 줄게."]}, {"t": "✏️ 문장 문제는 먼저 「구하는 것」", "b": ["긴 문장 문제는 풀기 전에 연습지에 「구하는 것」을 먼저 쓰고, 조건에 밑줄을 그어 봐.", "앱에서 답을 확인하면 구하는 것은 노랑, 조건은 파랑으로 보여 줘."]}, {"t": "🧠 생각 문제가 생겼어", "b": ["이미 끝낸 단원에서 하루 1개, 계산 문제 대신 '생각 문제'가 나와.", "답만 쓰는 게 아니라 왜 그런지 내 말로 써 보는 문제야.", "친구의 틀린 풀이를 고쳐 보기도 하고, 맞는 식을 골라 보기도 해."]}, {"t": "👨 아빠가 확인해 줘", "b": ["다 하고 카톡을 보내면 아빠가 읽고 칸마다 확인해.", "다음에 앱을 열면 아빠 한마디와 결과가 보여.", "오늘 공부 완료와 연속 기록은 제출하는 순간 바로 인정돼."]}, {"t": "🔧 다지는 중 · 🔄 새 버전 카드", "b": ["빠른 점검에서 헷갈린 단원은 「다지는 중」이 돼. 진도는 그대로고, 헷갈린 것만 한 번 더 연습하는 거야.", "앞으로 새 버전이 나오면 홈 위에 파란 카드가 떠. [업데이트]를 눌러 줘!"]}];
const NEWS_NP = { t: '🖨️ 프린터가 쉬는 동안엔 공책에 풀어', b: ['프린터가 고장 나서 당분간 연습지를 못 뽑아. 홈의 「🖨️ 프린터 없이 하기」를 누르면 문제가 크게 나와. 공책에 번호랑 문제를 쓰고 풀면 돼. 막히면 같은 화면에서 그림 힌트를 볼 수 있어. 다 풀면 공책을 찍어서 보내 줘!'] };
NEWS.unshift(NEWS_NP);
const NEWS_RV = { t: '🔁 복습 날이 생겼어', b: ['단원 확인을 통과하면 3일 뒤가 「복습 날」이야. 그날은 복습 5문제를 먼저 풀고, 오늘의 문제는 그만큼 줄어. 4개 맞히면 🏅 배지! 홈에 복습까지 며칠 남았는지 보여 줄게.'] };
NEWS.unshift(NEWS_RV);
const NEWS_RV_ID = '2026-12-11-rv';
// 🎯 집중 연습: 방학 동안 규칙을 한 번에 안내(1번)
const NEWS_FC = { t: '방학 동안 이렇게 해요', b: ['홈에 「집중 연습」이 생겼어. 오늘의 문제와 따로, 한 세트에 5문제야.', '첫 코스는 원이야. 3일 동안 80% 넘게 맞히면 통과! 그다음 코스는 네가 골라.', '하루에 몇 세트 할지도 네가 정해. 일주일에 4번 이상만 해 줘.', '시간 재기 코스는 10문제를 15분 안에 푸는 연습이야. 처음 일주일은 시간만 보여 줄게.', '방학 동안(1월 말까지) 이 규칙은 그대로야.'] };
const NEWS_FC_ID = '2026-12-14-fc';
const fcNewsSeen = () => { try { return localStorage.getItem('m3dho-news-fc') === NEWS_FC_ID; } catch (e) { return true; } };
const rvNewsSeen = () => { try { return localStorage.getItem('m3dho-news-rv') === NEWS_RV_ID; } catch (e) { return true; } };
// 1월 안내(12/21 차장님 문구 그대로 · 쉬운 말, 한 줄에 한 가지) — 카드 2장
const NEWS_J1 = { t: '1월 4일부터 진짜 시작!', b: ['홈에 「오늘 코스」가 생겼어. 1번부터 차례로 하면 돼.', '1월 2일까지는 연습이야. 편하게 해.', '1월 4일부터 진짜 시작. 월~토는 공부, 일요일은 쉬어.', '저녁 8시 전에 코스에 있는 「오늘 보고 보내기」까지 해 줘.'] };
const NEWS_J2 = { t: '이렇게 바뀌어', b: ['「다지는 중」 단원은 오늘의 문제 10개 중 9개를 혼자 맞히면 성공(힌트는 1개까지)! 문제 푼 날 2번 연달아 성공하면 다음 단원!', '5단원부터는 새 단원 시험 10문제를 먼저 봐. 9개 맞히면 바로 통과!', '이 시험은 하루에 1번만 볼 수 있어.', '못 넘어도 괜찮아. 오늘의 문제를 4일 풀고 「단원 확인 도전」을 하면 돼.', '연습지를 다 풀면 2가지를 확인해. 분수의 위아래를 바꿔 쓰지 않았니? 약분했니?'] };
// 4단원 버튼 안내(12/30 차장님 승인 문구)
const NEWS_B4 = { t: '4단원부터는 버튼을 눌러야 넘어가', ok: '알겠어!', b: ['오늘의 문제를 4일 풀면 홈에 「단원 확인 도전」이 떠.', '그 버튼을 눌러서 10문제 중 8개를 맞히면 다음 단원이 열려. 힌트를 연 문제는 반 개야. 못 넘으면 내일 또 해 보자.', '5단원부터는 새 단원 시험이 먼저야. 10문제 중 9개를 맞히면 바로 다음 단원! 못 넘으면 4일 풀고 이 버튼을 눌러.', '2번 연달아 성공해서 넘어가는 건 「다지는 중」 단원만이야.', '「빠른 점검」은 4단원 「단원 확인 도전」에 통과한 다음에 해. 5단원 새 단원 시험보다 먼저야.'] };
const NEWS_B4_ID = '2026-12-30-b4';
// 오늘 코스 안내
const NEWS_C1 = { t: '홈이 「오늘 코스」로 바뀌었어', ok: '알겠어!', b: ['1번부터 차례로 해. 파란 버튼만 누르면 다음으로 넘어가.', '오늘의 문제를 풀고 풀이 사진까지 보내면 닌텐도가 열려.', '집중 연습은 일주일에 4번이야. 힘든 날은 넘겨도 돼.', '맨 위에 이번 주 목표가 보여. 일주일에 한 단원씩 끝내자!', '다른 것은 맨 아래 「메뉴」에 다 있어.'] };
const NEWS_C1_ID = '2026-12-31-c1';
const NEWS_J1_ID = '2026-12-21-j1', NEWS_J2_ID = '2026-12-21-j2';
const seenK = (k, id) => () => { try { return localStorage.getItem(k) === id; } catch (e) { return true; } };
const j1Seen = seenK('m3dho-news-j1', NEWS_J1_ID), j2Seen = seenK('m3dho-news-j2', NEWS_J2_ID), b4Seen = seenK('m3dho-news-b4', NEWS_B4_ID), c1Seen = () => !courseOn(P()) || isSun(today()) || seenK('m3dho-news-c1', NEWS_C1_ID)();
const NEWS_NP_ID = '2026-12-11-np';
const npNewsSeen = () => { try { return localStorage.getItem('m3dho-news-np') === NEWS_NP_ID; } catch (e) { return true; } };
const newsSeen = () => { try { return localStorage.getItem('m3dho-news') === NEWS_ID && npNewsSeen() && rvNewsSeen() && fcNewsSeen() && j1Seen() && j2Seen() && b4Seen() && c1Seen(); } catch (e) { return true; } };
function showNews(i) {
  if (!$('#sheetIn')) return;
  // 12월 10일 카드를 이미 본 아이에게는 새 프린터 카드 1장만
  // 12월 10일 카드를 이미 본 아이에게는 아직 안 본 새 카드(복습 날·프린터)만 한 장씩
  const oldSeen = (() => { try { return localStorage.getItem('m3dho-news') === NEWS_ID; } catch (e) { return false; } })();
  const extras = [[NEWS_C1, 'm3dho-news-c1', NEWS_C1_ID, c1Seen], [NEWS_J1, 'm3dho-news-j1', NEWS_J1_ID, j1Seen], [NEWS_J2, 'm3dho-news-j2', NEWS_J2_ID, j2Seen], [NEWS_B4, 'm3dho-news-b4', NEWS_B4_ID, b4Seen], [NEWS_FC, 'm3dho-news-fc', NEWS_FC_ID, fcNewsSeen], [NEWS_RV, 'm3dho-news-rv', NEWS_RV_ID, rvNewsSeen], [NEWS_NP, 'm3dho-news-np', NEWS_NP_ID, npNewsSeen]].filter(x => !x[3]());
  if (!i && oldSeen && extras.length) { const [c, key, id] = extras[0], b = t => hx(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), more = extras.length > 1;
    sheet(`<div class="news"><div class="hello">${charSvg('yay', 64)}<h2 style="margin:0">${hx(c.t)}</h2></div>${c.b.map(x => `<p>${b(x)}</p>`).join('')}<div class="row" style="margin-top:12px"><button class="primary" id="nNext">${more ? '다음 ▶' : c.ok || '알겠어! 시작하기'}</button></div></div>`);
    $('#shClose').hidden = true; $('#nNext').onclick = () => { try { localStorage.setItem(key, id); } catch (e) { } if (more) showNews(0); else closeSheet(); }; return; }
  i = i || 0; const c = NEWS[i], last = i === NEWS.length - 1, b = t => hx(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  sheet(`<div class="news"><p class="sub" style="margin:0 0 6px">새로 바뀐 점 ${i + 1}/${NEWS.length}</p><div class="hello">${charSvg(last ? 'yay' : 'smile', 64)}<h2 style="margin:0">${hx(c.t)}</h2></div>${c.b.map(x => `<p>${b(x)}</p>`).join('')}
  <div class="row" style="margin-top:12px">${i ? '<button class="ghost" id="nPrev">◀ 이전</button>' : ''}<button class="primary" id="nNext">${last ? '알겠어! 시작하기' : '다음 ▶'}</button></div></div>`);
  $('#shClose').hidden = true;
  const pv = $('#nPrev'); if (pv) pv.onclick = () => showNews(i - 1);
  $('#nNext').onclick = () => { if (!last) return showNews(i + 1); try { localStorage.setItem('m3dho-news', NEWS_ID); localStorage.setItem('m3dho-news-np', NEWS_NP_ID); localStorage.setItem('m3dho-news-rv', NEWS_RV_ID); } catch (e) { } closeSheet(); };
}
/* ===== 아빠 검토 결과(서술형·생각 문제) =====
   POST {key, action:'reviews'} → {ok, reviews:[{rid,marks,total,max,note,at}]} (docs/gas_review_contract.md). 못 받으면 조용히 「아빠 검토 중」 */
let REV_AT = 0; // 마지막으로 확인한 때: 홈을 열거나 앱이 다시 보일 때 5분마다
function fetchReviews() {
  if (VIEW || Date.now() - REV_AT < 300000 || !S.set.url || !S.set.key || !navigator.onLine) return; REV_AT = Date.now();
  fetch(S.set.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: S.set.key, action: 'reviews' }) })
    .then(r => r.json()).then(j => {
      if (!j || j.ok !== true || !Array.isArray(j.reviews)) return;
      const mine = new Set(); S.profiles.forEach(q => { Object.keys(q.reviewLog || {}).forEach(k => mine.add(k)); Object.keys((q.asks && q.asks.log) || {}).forEach(k => mine.add(k + '#qa')); });
      S.reviews = S.reviews || {}; let add = false;
      j.reviews.forEach(r => { if (!r || !mine.has(r.rid)) return; const m = typeof r.marks === 'string' ? (() => { try { return JSON.parse(r.marks); } catch (e) { return []; } })() : r.marks;
        if (!S.reviews[r.rid] || S.reviews[r.rid].at !== r.at) add = true; S.reviews[r.rid] = { marks: m || [], total: r.total, max: r.max, note: r.note || '', at: r.at }; });
      if (add) { save(); if ((location.hash.slice(1) || 'home') === 'home' && !RUN) vHome(); }
    }).catch(() => { });
}
const MK = { 1: '○', 0.5: '△', 0: '✕' };
function reviewCards(p) {
  const seen = p.reviewSeen || [];
  return Object.entries(p.reviewLog || {}).filter(([rid]) => S.reviews && S.reviews[rid] && !seen.includes(rid)).map(([rid, l]) => { const r = S.reviews[rid];
    return `<div class="card rvk"><h2>👨 아빠 검토 완료 · ${md(l.d)} ${l.kind}</h2>${r.note ? `<p class="rvnote">💬 ${hx(r.note)}</p>` : ''}
    <table class="rvtb"><tr><th>칸</th><th>내 체크</th><th>아빠</th></tr>${l.cols.map((c, k) => `<tr><td>${hx(c)}</td><td>${MK[l.self[k]] || '–'}</td><td><b>${MK[r.marks[k]] || '–'}</b></td></tr>`).join('')}</table>
    <p class="sub" style="margin:6px 0 8px">아빠 확인 ${r.total}/${r.max}</p><button class="primary" data-rvseen="${hx(rid)}" style="width:100%">확인했어 👍</button></div>`; }).join('');
}
/* ===== 약속·계획 (①단계) =====
   목적: 하교 후 계획 없이 게임만 하지 않게, 스스로 공부하는 습관. 엄마 대신 앱이 챙긴다(따뜻한 말만, 늦음은 회색으로만).
   마무리 순서 고정: 답 입력 → 풀이 사진 → 내일 계획(1분) → 오늘 약속 셀프 체크 → 빵빵이 밥 */
const hx = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tm = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const mt = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const nowHM = () => { const d = new Date(); return mt(d.getHours() * 60 + d.getMinutes()); };
const PT = { free: { e: '🟩', n: '자유', c: 'pf' }, study: { e: '🟦', n: '독서실·수학', c: 'ps' }, game: { e: '🟨', n: '닌텐도', c: 'pg' } };
const DEF_RULES = [{ t: '독서실에서 연습지 1장', pen: '' }, { t: '8시 전에 답 입력과 사진', pen: '' }, { t: '수학 끝나기 전엔 닌텐도 안 하기', pen: '' }];
const DEF_SAFE = ['실명·학교·사는 곳·얼굴 사진 올리지 않기', '개인톡·만나자는 제안은 바로 아빠에게', '모르는 링크 누르지 않기'];
// 하교는 보통 17시(차장님 확인). 독서실 시간은 가정값 → 일요일 작전 회의 때 아이가 고친다
const DEF_PLAN = { from: '17:00', to: '22:30', due: '20:00', blocks: [{ k: 'free', a: '17:00', b: '17:30', n: '자유' }, { k: 'study', a: '17:30', b: '19:30', n: '독서실·수학' }, { k: 'free', a: '19:30', b: '20:00', n: '자유' }, { k: 'game', a: '20:30', b: '21:30', n: '닌텐도' }] };
const isGameRule = t => /닌텐도|게임/.test(t || '');
// "어기면"이 닌텐도 시간 줄이기면 줄일 분(예: "다음 날 닌텐도 30분 줄이기", "닌텐도 1시간 빼기")
const cutMin = pen => { pen = pen || ''; if (!/닌텐도|게임/.test(pen) || !/줄|빼|없/.test(pen)) return 0; const h = /(\d+)\s*시간/.exec(pen), m = /(\d+)\s*분/.exec(pen); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) || 30; };
function prom(p) { if (!p.prom) { p.prom = { rules: DEF_RULES.map(r => ({ ...r })), safe: DEF_SAFE.slice() }; save(); } return p.prom; }
const isSunday = () => new Date().getDay() === 0;
const clone = o => JSON.parse(JSON.stringify(o));
// 다음 날 계획의 바탕: 이미 있으면 그대로, 없으면 가장 최근 계획(닌텐도 줄임은 원래대로 되돌린 것) → 없으면 기본
function basePlan(p, d) {
  p.plans = p.plans || {};
  if (p.plans[d]) return clone(p.plans[d]);
  const last = Object.keys(p.plans).filter(k => k < d).sort().pop();
  const pl = clone(last ? p.plans[last] : DEF_PLAN);
  if (pl.cut) { const g = pl.blocks.find(b => b.k === 'game'); if (g && pl.gOrig) g.b = pl.gOrig; delete pl.cut; delete pl.gOrig; delete pl.gmax; }
  return pl;
}
const planNote = pl => [`하교 ${pl.from}`, ...pl.blocks.filter(b => tm(b.b) > tm(b.a)).map(b => `${PT[b.k].e}${String(b.n || PT[b.k].n).replace(/[|~]/g, '')} ${b.a}~${b.b}`), `⬜마감 ${pl.due}`, `잘 때 ${pl.to}`, ...(pl.cut ? [`닌텐도 ${pl.cut}분 줄임`] : [])].join(' | ');
// 시간 막대: 하교~잘 때. marks: [{t,cls,label}]
function planBar(pl, opt = {}) {
  const ts = [tm(pl.from), tm(pl.to), tm(pl.due), ...pl.blocks.filter(b => tm(b.b) > tm(b.a)).flatMap(b => [tm(b.a), tm(b.b)])]; // 칸이 하교 전·잘 때 뒤로 나가도 막대에 보이게
  const A = Math.floor(Math.min(...ts) / 30) * 30, B = Math.max(A + 60, Math.ceil(Math.max(...ts) / 30) * 30), W = B - A, pc = x => (Math.min(B, Math.max(A, x)) - A) / W * 100;
  const segs = (opt.segs || pl.blocks).filter(b => tm(b.b) > tm(b.a)).map(b => { const l = pc(tm(b.a)), w = pc(tm(b.b)) - l; return `<i class="pb ${PT[b.k].c}" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%">${w > 9 ? PT[b.k].e : ''}</i>`; }).join('');
  const marks = (opt.marks || [{ t: pl.due, cls: 'due' }]).map(m => `<b class="${m.cls}" style="left:${pc(tm(m.t)).toFixed(2)}%"></b>`).join('');
  const step = W > 420 ? 120 : 60, ticks = [];
  for (let t = Math.ceil(A / 60) * 60; t <= B; t += step) ticks.push(`<span style="left:${pc(t).toFixed(2)}%${pc(t) < 4 ? ';transform:none' : ''}">${t / 60 % 24}시</span>`);
  return `${opt.label ? `<div class="plab">${opt.label}</div>` : ''}<div class="pbar">${segs}${marks}</div>${opt.axis === false ? '' : `<div class="pax">${ticks.join('')}</div>`}`;
}
const planLegend = pl => `<div class="pleg">${pl.blocks.filter(b => tm(b.b) > tm(b.a)).map(b => `<span>${PT[b.k].e} ${hx(b.n || PT[b.k].n)} ${b.a}~${b.b}</span>`).join('')}<span>⬜ 답 입력 마감 ${pl.due}</span></div>`;
// 닌텐도 열쇠: 그날 답 입력 + 풀이 사진을 마치면 열린다(약속과는 따로). 오늘의 문제가 없는 날(새 단원 설명 날)은 오늘 공부 기록이 있으면
// 한 번 열린 날은 다시 닫지 않는다: 새 단원 설명을 끝낸 뒤 「오늘의 문제 미리 하기」를 시작해도 그대로
function keyOpen(p) { const s = p.sets && p.sets.daily, d = today(); if (p.keyDay === d) return true; const o = s && s.date === d ? !!(s.done && s.photo) : !!p.log[d]; if (o) p.keyDay = d; return o; }
const wrapOf = p => { p.wrap = p.wrap || {}; return p.wrap[today()] || (p.wrap[today()] = {}); };
function actLog(p, e) { p.act = p.act || {}; (p.act[today()] = p.act[today()] || []).push(e); const ks = Object.keys(p.act).sort(); while (ks.length > 14) delete p.act[ks.shift()]; save(); }
// 홈: 열쇠 + 오늘 마무리 + 오늘 계획 카드
function homePlanHtml(p, part) {
  const open = keyOpen(p), w = wrapOf(p), d = today(), pl = p.plans && p.plans[d];
  if (part === 'plan') return homePlanCard(p, pl, open, w);
  let h = `<div class="gkey ${open ? 'on' : ''}">${open ? '오늘 닌텐도 OK ✅' : '🔒 수학 끝내면 열려요'}</div>`;
  if (open && !w.fed) h += `<div class="card hl"><h2>🌙 오늘 마무리 (1분)</h2><ol class="road">${[['plan', '📅 내일 계획'], ['check', '🤝 오늘 약속 체크'], ['fed', `🍞 ${hx(cname())} 밥 주기`]].map(([k, t], i, a) => { const done = !!w[k], now = !done && a.slice(0, i).every(x => w[x[0]]); return `<li class="${done ? 'done' : now ? 'now' : ''}">${done ? '✅ ' : ''}${t}${now ? ' <b>← 지금</b>' : ''}</li>`; }).join('')}</ol><button class="primary" id="bWrap" style="width:100%;margin-top:8px">마무리 이어서 하기</button></div>`;
  return h;
}
function homePlanCard(p, pl, open, w) {
  const d = today(); let h = '';
  if (pl) {
    const acts = (p.act && p.act[d]) || [], segs = acts.filter(a => a.k === 'study').map(a => ({ k: 'study', a: a.a, b: tm(a.b) > tm(a.a) ? a.b : mt(tm(a.a) + 10) }));
    const fin = acts.filter(a => a.k === 'photo').map(a => a.t)[0], late = fin ? tm(fin) - tm(pl.due) : null;
    const st = fin ? (late <= 0 ? '계획대로 ✅' : `${late}분 늦음`) : '아직이에요';
    h += `<div class="card"><h2>📅 오늘 계획</h2>${planBar(pl, { label: '계획', axis: false })}${planBar(pl, { label: '실제', segs, marks: [{ t: pl.due, cls: 'due' }, ...(fin ? [{ t: fin, cls: 'fin' }] : [])] })}${planLegend(pl)}<p class="pst">${st}</p>${pl.cut ? `<p class="sub" style="margin:4px 0 0">🟨 어제 약속 때문에 닌텐도가 ${pl.cut}분 줄었어요</p>` : ''}</div>`;
  } else if (open && w.fed) h += `<p class="sub" style="text-align:center">🍞 오늘 마무리 끝! 내일 계획은 내일 홈에 보여요.</p>`;
  return h;
}
// 마무리 흐름(#wrap): 계획 → 체크 → 밥. 앞 단계를 마쳐야 다음으로
function vWrap() {
  const p = P(); if (!keyOpen(p)) return go('home');
  const w = wrapOf(p);
  if (!w.plan) return vPlanEdit(p);
  if (!w.check) return vCheck(p);
  return vFeed(p);
}
const timeOpts = (v, lo = 12 * 60, hi = 23 * 60 + 30) => { let o = ''; for (let t = lo; t <= hi; t += 30) o += `<option ${mt(t) === v ? 'selected' : ''}>${mt(t)}</option>`; return o; };
// 계획 화면 회색 안내(막지 않음): 아이가 스스로 알아채게만
function planNotes(pl) {
  const bs = pl.blocks.filter(b => tm(b.b) > tm(b.a)), n = [], g = bs.find(b => b.k === 'game');
  if (bs.some(b => tm(b.a) < tm(pl.from))) n.push('하교 전 시간이 들어 있어요');
  if (bs.some(b => tm(b.b) > tm(pl.to))) n.push('잘 때 뒤 시간이 들어 있어요');
  if (bs.some((b, i) => bs.some((c, j) => j > i && tm(b.a) < tm(c.b) && tm(c.a) < tm(b.b)))) n.push('칸끼리 시간이 겹쳐요');
  if (g && tm(pl.due) > tm(g.a)) n.push('답 입력 마감이 닌텐도 시작보다 늦어요');
  return n.length ? `<p class="pnote">${n.join(' · ')}</p>` : '';
}
function vPlanEdit(p) {
  const d = addDays(today(), 1), pl = basePlan(p, d);
  const draw = () => { $('#pPrev').innerHTML = planBar(pl) + planLegend(pl) + planNotes(pl); };
  const rvTom = G.UNITS.find(x => p.units[x.id].st === 'review' && p.units[x.id].due === d);
  app.innerHTML = head('home') + `<p class="sub">오늘 마무리 1/3</p><h1>📅 내일 계획 (${md(d)})</h1>${rvTom ? `<div class="card hl rvtom" style="padding:10px 14px"><b>📌 내일은 ${rvTom.no}단원 복습 날이야!</b></div>` : ''}<p class="sub" style="margin:-4px 0 10px">시각만 골라요. 칸 이름은 바꿔도 돼요. 어제 계획이 미리 들어가 있어요.</p>
  <div class="card"><div id="pPrev"></div></div>
  <div class="card ped"><div class="prow"><span>🏫 하교</span><select data-f="from">${timeOpts(pl.from)}</select><span>🛏️ 잘 때</span><select data-f="to">${timeOpts(pl.to)}</select></div>
  ${pl.blocks.map((b, i) => `<div class="prow"><span>${PT[b.k].e}</span><input type="text" maxlength="8" data-n="${i}" value="${hx(b.n || PT[b.k].n)}"><select data-a="${i}">${timeOpts(b.a)}</select><span>~</span><select data-b="${i}" ${b.k === 'game' && pl.gmax != null ? 'data-lock="1"' : ''}>${timeOpts(b.b)}</select></div>`).join('')}
  <div class="prow"><span>⬜</span><span style="flex:1;font-weight:700">답 입력 마감</span><select data-f="due">${timeOpts(pl.due)}</select></div>
  ${pl.gmax != null ? `<p class="sub" style="margin:6px 0 0">🔒 어제 약속 때문에 닌텐도는 ${pl.gmax}분까지예요</p>` : ''}
  <p class="sub" style="margin:6px 0 0">칸을 안 쓰려면 시작과 끝을 같게 골라요.</p></div>
  <button class="primary" id="pSave" style="width:100%">이 계획으로 할래요</button>`;
  wire(); draw();
  const fix = () => { const g = pl.blocks.find(b => b.k === 'game'); if (g && pl.gmax != null && tm(g.b) - tm(g.a) > pl.gmax) { g.b = mt(tm(g.a) + pl.gmax); app.querySelector(`[data-b="${pl.blocks.indexOf(g)}"]`).value = g.b; toast(`닌텐도는 ${pl.gmax}분까지예요`); } };
  app.querySelectorAll('select,input').forEach(e => e.onchange = e.oninput = () => {
    if (e.dataset.f) pl[e.dataset.f] = e.value; else if (e.dataset.a) pl.blocks[e.dataset.a].a = e.value; else if (e.dataset.b) pl.blocks[e.dataset.b].b = e.value; else if (e.dataset.n) pl.blocks[e.dataset.n].n = e.value.trim();
    fix(); draw();
  });
  $('#pSave').onclick = () => {
    if (tm(pl.to) <= tm(pl.from)) return toast('잘 때는 하교보다 늦어야 해요');
    if (pl.blocks.some(b => tm(b.b) < tm(b.a))) return toast('끝 시각이 시작보다 빨라요');
    pl.blocks.forEach(b => { if (!b.n) b.n = PT[b.k].n; });
    p.plans[d] = pl; wrapOf(p).plan = true; save();
    sendRow({ date: today(), nick: p.nick, kind: '계획', unit: '', label: d, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: planNote(pl) });
    vWrap();
  };
}
function vCheck(p) {
  const rules = prom(p).rules.filter(r => r.t), ans = rules.map(() => null);
  app.innerHTML = head('home') + `<p class="sub">오늘 마무리 2/3</p><h1>🤝 오늘 약속 체크</h1><p class="sub" style="margin:-4px 0 10px">솔직하게 눌러요. 못 지킨 날도 솔직하게 말하면 괜찮아요.</p>
  ${rules.map((r, i) => `<div class="card chk"><p style="font-weight:800;margin:0 0 4px">${i + 1}. ${hx(r.t)}</p>${r.pen ? `<p class="sub" style="margin:0 0 8px">어기면: ${hx(r.pen)}</p>` : ''}<div class="row"><button class="ghost" data-k="${i}" data-v="1">지켰어요</button><button class="ghost" data-k="${i}" data-v="0">못 지켰어요</button></div></div>`).join('')}
  <button class="primary" id="cSave" style="width:100%" disabled>다 했어요</button>`;
  wire();
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { ans[b.dataset.k] = b.dataset.v === '1'; app.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('sel', x === b)); $('#cSave').disabled = ans.some(a => a === null); });
  $('#cSave').onclick = () => {
    const kept = ans.filter(Boolean).length, d = today(), tom = addDays(d, 1);
    p.checks = p.checks || {}; p.checks[d] = { kept, total: rules.length, r: ans };
    // 못 지킨 줄의 "어기면"이 닌텐도 시간 줄이기면 → 내일 계획 닌텐도 칸을 줄인다(되돌릴 수 없음)
    const cut = Math.max(0, ...rules.map((r, i) => ans[i] ? 0 : cutMin(r.pen)));
    const pl = p.plans && p.plans[tom];
    if (cut && pl && !pl.cut) { const g = pl.blocks.find(b => b.k === 'game'); if (g) { const len = Math.max(0, tm(g.b) - tm(g.a)); pl.gOrig = g.b; pl.cut = cut; pl.gmax = Math.max(0, len - cut); g.b = mt(tm(g.a) + pl.gmax); sendRow({ date: d, nick: p.nick, kind: '계획', unit: '', label: tom, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: planNote(pl) }); } }
    wrapOf(p).check = true; save();
    sendRow({ date: d, nick: p.nick, kind: '약속체크', unit: '', label: `${kept}/${rules.length}`, correct: kept, half: '', total: rules.length, score: kept, hints: '', mins: '', words: '', note: rules.map((r, i) => `${ans[i] ? '✅' : '❌'} ${r.t}`).join(' · ') });
    vWrap();
  };
}
function vFeed(p) {
  const c = (p.checks || {})[today()], all = c && c.kept === c.total, w = wrapOf(p);
  const mood = all ? 'yay' : 'think', say = all ? `약속 다 지켰네! 고마워, 맛있게 먹을게 😋` : `솔직하게 말해 줘서 고마워. 내일 같이 다시 해 보자!`;
  app.innerHTML = head('home') + `<p class="sub">오늘 마무리 3/3</p><div class="card hl feed" style="text-align:center"><div class="fstage"><span class="bread" id="fBread">🍞</span>${charSvg(w.fed ? mood : 'smile', 130)}</div>
  <h1 id="fMsg">${w.fed ? say : `${hx(cname())}에게 밥 줄 시간!`}</h1><p class="sub" id="fSub">${w.fed ? (all ? '기뻐요' : '아쉬워요') : `오늘 약속 ${c ? c.kept + '/' + c.total : ''} · 계획도 세웠어요`}</p>
  ${w.fed ? '' : `<button class="primary" id="fGo" style="width:100%;font-size:1.2rem;padding:16px">🍞 밥 주기</button>`}</div>
  <button class="${w.fed ? 'primary' : 'ghost'}" data-go="home" style="width:100%">홈으로</button>`;
  wire();
  const b = $('#fGo'); if (b) { nudge(b); b.onclick = () => { w.fed = true; save(); sendState(p, '마무리'); $('#fBread').classList.add('eat'); b.remove(); setTimeout(() => { const img = app.querySelector('.fstage .chr'); img.src = CHAR_IMG[mood]; pop(img); $('#fMsg').textContent = say; $('#fSub').textContent = all ? '기뻐요' : '아쉬워요'; speak(say); }, 650); }; }
}
// 약속 화면(#promise): 일요일 작전 회의 때만 고친다
function vPromise() {
  const p = P(), pr = prom(p), edit = isSunday();
  const rules = [0, 1, 2].map(i => pr.rules[i] || { t: '', pen: '' }), safe = [0, 1, 2].map(i => pr.safe[i] || '');
  app.innerHTML = head('home') + `<h1>🤝 우리 약속</h1>${edit ? '<p class="sub" style="margin:-4px 0 10px">오늘은 일요일 작전 회의 날! 약속을 고칠 수 있어요.</p>' : '<p class="pst" style="margin:-4px 0 10px">일요일 작전 회의 때 고쳐요</p>'}
  ${courseOn(p) ? homePlanHtml(p, 'plan') : ''}
  <div class="card"><h2>고정 약속 (최대 3줄)</h2><p class="sub" style="margin:0 0 8px">닌텐도·게임 약속은 1줄만 써요.</p>
  ${rules.map((r, i) => edit ? `<div class="pr"><b>${i + 1}</b><div style="flex:1"><input type="text" maxlength="30" data-t="${i}" value="${hx(r.t)}" placeholder="약속"><input type="text" maxlength="30" data-p="${i}" value="${hx(r.pen)}" placeholder="어기면: 예) 닌텐도 30분 줄이기" style="margin-top:6px"></div></div>`
    : r.t ? `<div class="pr"><b>${i + 1}</b><div><p style="margin:0;font-weight:700">${hx(r.t)}</p><p class="sub" style="margin:0">어기면: ${r.pen ? hx(r.pen) : '(일요일에 정해요)'}</p></div></div>` : '').join('')}</div>
  <div class="card"><h2>🛡️ 안전 약속 (오픈카톡)</h2>${safe.map((s, i) => edit ? `<input type="text" maxlength="40" data-s="${i}" value="${hx(s)}" style="margin-bottom:6px">` : s ? `<p style="margin:0 0 4px">• ${hx(s)}</p>` : '').join('')}</div>
  ${edit ? '<button class="primary" id="prSave" style="width:100%">약속 저장</button>' : ''}`;
  wire();
  const sv = $('#prSave'); if (sv) sv.onclick = () => {
    const nr = rules.map((_, i) => ({ t: app.querySelector(`[data-t="${i}"]`).value.trim(), pen: app.querySelector(`[data-p="${i}"]`).value.trim() })).filter(r => r.t);
    if (nr.filter(r => isGameRule(r.t)).length > 1) return toast('닌텐도·게임 약속은 1줄만 써요');
    pr.rules = nr; pr.safe = safe.map((_, i) => app.querySelector(`[data-s="${i}"]`).value.trim()).filter(Boolean); save(); toast('약속을 저장했어요 🤝'); go('home');
  };
}

/* ===== 출력 연습지 ===== */
// 표기 체크 2개(12/21 승인): 연습지 끝에 고정. 분자·분모를 거꾸로 쓰는 실수, 약분 안 한 정답이 잦아서
const MARK_CHK = ['분자를 위(앞)에 썼나', '약분했나'];
const markChkP = () => `<div class="pmark">${MARK_CHK.map(t => `<span>☐ ${t}</span>`).join('')}</div>`;
function printSet(set) {
  const p = P();
  const ex = set.extra ? { ...set.extra, date: set.date, u: set.u, dv: set.dv } : null;
  // 한 면 인쇄 기준: 서술형·생각 문제 → 오늘의 문제 → (추가 연습지) → 힌트·정답 한 장
  $('#print').innerHTML = printPages(set, p, false) + (ex ? printPages(ex, p, true) : '') + hintPage([{ set, tag: `오늘 ${set.label}` }, ...(ex ? [{ set: ex, tag: `추가 ${ex.label}` }] : [])], set.label);
  // 쪽 번호: 아이폰 사파리는 @page 쪽 번호를 안 찍을 수 있어 각 쪽(.pg = A4 한 장) 아래에 직접 넣는다
  const pgs = [...document.querySelectorAll('#print .pg')]; pgs.forEach((el, i) => el.insertAdjacentHTML('beforeend', `<div class="pno">${i + 1}/${pgs.length}</div>`));
  setTimeout(() => window.print(), 100);
}
// 연습지 문제 쪽(한 면 인쇄). 그림 힌트·거꾸로 정답은 hintPage 한 장에 모음. extra면 추가 연습지(지난 단원 + 이번 단원 보통·어려움)
// 서술형 쪽(첫 장): 예시 답안 1개 + 오늘 서술형 5칸 + 생각 문제. 힌트·정답은 마지막 장
function essayPage(set, p, pr, no, tk) {
  const ex = G.make(set.u, 'mid', (pr.seed ^ 0x2468ace) >>> 0, 3), e = pr.es, st = e.stage, hx2 = t => H(t).replace(/class="w"/g, 'style="font-weight:800"');
  const row = (k, lab, val) => `<div class="esr"><b>${k}</b><span class="lab">${lab}</span><span class="val">${val || ''}</span></div>`;
  const filled = x => [row('①', '구하는 것', hx2(x.es.ask)), row('②', '식', hx2(x.es.expr)), row('③', '계산', hx2(x.es.calc)), row('④', '답(단위)', hx2(x.es.ans)), row('⑤', '이유', hx2(x.es.why))].join('');
  const blankRows = [row('①', '구하는 것'), row('②', '식', st === 2 ? hx2(e.expr) : ''), row('③', '계산', ''), row('④', '답(단위)', st === 2 ? `답: ______${e.unit ? ' ' + hx2(e.unit) : ''}` : ''), row('⑤', '이유', '')].join('');
  return `
  <div class="pg"><h3><span>3Dho LAB 수학 · ✍️ 서술형 <b>${set.label}</b></span><span>${md(set.date)} · ${p ? p.nick : set.dv ? '' : '시험 출력'}</span></h3>
  <div class="esx"><div class="esh">📖 예시 답안 (이렇게 써요)</div><p>${hx2(ex.q)}</p>${filled(ex)}</div>
  <div class="esq"><div class="esh">${no} 오늘의 서술형 · ${ES_STAGE[st]}</div><p>${hx2(pr.q)}</p><p class="pfmt">(${G.fmtOf(pr)}${e.unit ? ` · 단위 ${hx2(e.unit)}` : ''})${st === 1 ? ' · 위 예시처럼 따라 써요' : ''}</p>${blankRows}</div>
  ${tk ? `<div class="esq thq"><div class="esh">${tk.no} 🧠 생각 문제 · ${U(tk.pr.u).no}단원 ${U(tk.pr.u).title}</div><p>${hx2(tk.pr.q)}</p><p class="pfmt">(${G.fmtOf(tk.pr)})</p>${tk.pr.inp === 'choice' ? `<div class="pch">${tk.pr.choices.map(c => `<span>○ ${hx2(c)}</span>`).join('')}</div>` : tk.pr.inp === 'none' ? '' : '<div class="pfmt">바르게 고친 답: ______________</div>'}<div class="pwhy">까닭:</div><div class="pline"></div><div class="pline"></div><div class="pline"></div></div>` : ''}
  ${markChkP()}<p class="pnext">다 쓰면: 앱에 ④ 답${tk ? '·생각 문제 답' : ''} → 쓴 것 옮겨 쓰기 → 모범 답안 보고 ○/△ → 📷 풀이 사진 · 막히면 마지막 장 힌트</p></div>`;
}
function printPages(set, p, extra) {
  const prs = set.items.map(it => G.make(it.u, it.lv, it.seed, it.es, it.th));
  // 문제가 10개를 넘거나(복습 포함) 문제 글이 긴 단원(그래프 등)이면 3칸으로 촘촘하게: 앞·뒷면이 각각 A4 한 장에 들어가야 쪽 번호가 맞다
  const tl = prs.reduce((a, pr) => a + G.speech(pr.q).length, 0), dense = prs.filter(x => !x.es && !x.th).length > 8 || tl > 550, xdense = tl > 1000; // xdense: 그래프처럼 아주 긴 글 13문제
  const circ = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬'.split('');
  const blank = pr => pr.inp === 'choice' ? `<div class="pch">${pr.choices.map(c => `<span>○ ${H(c)}</span>`).join('')}</div>` : pr.inp === 'mixed' ? `<div style="margin-top:1mm">답: <span class="pbox"></span> <span style="display:inline-flex;flex-direction:column;vertical-align:middle;gap:0.6mm"><span class="pbox"></span><span style="border-top:1.5px solid #000"></span><span class="pbox"></span></span></div>` : pr.inp === 'frac' ? `<div style="margin-top:3mm">답: <span style="display:inline-flex;flex-direction:column;vertical-align:middle;gap:1mm"><span class="pbox"></span><span style="border-top:1.5px solid #000"></span><span class="pbox"></span></span></div>` : `<div style="margin-top:3mm">답: <span class="pbox" style="width:22mm"></span></div>`;
  const ei = prs.findIndex(x => x.es), ti = prs.findIndex(x => x.th), tk = ti >= 0 ? { pr: prs[ti], no: circ[ti] } : null;
  const side = [ei, ti].filter(i => i >= 0).sort((a, b) => a - b).map(i => circ[i]).join('·');
  return `${ei >= 0 ? essayPage(set, p, prs[ei], circ[ei], tk) : ''}
  <div class="pg"><h3><span>3Dho LAB 수학 · ${extra ? '➕ 추가 연습지' : '오늘의 번호'} <b>${set.label}</b></span><span>${md(set.date)} · ${p ? p.nick : set.dv ? '' : '시험 출력'}</span></h3>
  <p style="margin:0 0 2.5mm">${extra ? `시간이 남으면 풀어요(선택). 지난 단원 + ${U(set.u).no}단원 보통·어려움 문제예요. 앱에서 「추가 연습지 답 입력」으로 답을 넣을 수 있어요.` : `${U(set.u).no}. ${U(set.u).title} · 다 풀면 앱에서 <b>${set.label}</b> → 「풀기·답 입력」으로 답을 넣어요.`} 막히면 마지막 장 힌트를 봐요 🔍</p>
  <div style="display:flex;gap:4mm;align-items:center;border:1.5px solid #000;border-radius:3mm;padding:2.5mm 4mm;margin:0 0 4mm;font-size:12pt"><b style="white-space:nowrap">엄마 확인 ☐</b><span style="white-space:nowrap">칭찬 한마디:</span><span style="flex:1;border-bottom:1px solid #000;height:6mm"></span></div>
  ${side ? `<p class="pside">${side} ${ti >= 0 ? '🧠 생각 문제와 ' : ''}✍️ 서술형은 <b>맨 앞 장</b>에 있어요</p>` : ''}
  <div class="pq${dense ? ' dense' : ''}${xdense ? ' xdense' : ''}${tl > 600 || prs.filter(x => !x.es && !x.th).length > 10 ? ' plong' : ''}">${prs.map((pr, i) => pr.es || pr.th ? '' : `<div${pr.th ? ' class="pth"' : ''}><span class="n">${circ[i]}</span>${set.items[i].wi ? '🔁 ' : ''}${pr.th ? '🧠 <b>생각 문제</b> · ' : ''}${H(pr.q).replace(/class="w"/g, 'style="font-weight:800"')}<div class="pfmt">(${G.fmtOf(pr)})</div><div class="peasy">💡 쉽게 말하면: ${H(pr.easy).replace(/class="w"/g, 'style="font-weight:700"')}</div>${pr.askQ ? '<div class="pask">✏️ 구하는 것: ______________ <span>(조건에 밑줄 긋기)</span></div>' : ''}${pr.th ? `${pr.inp === 'none' ? '' : blank(pr)}<div class="pwhy">까닭:</div><div class="pline"></div><div class="pline"></div><div class="pline"></div>` : blank(pr)}</div>`).join('')}</div>
  ${markChkP()}<p class="pnext">${extra ? '다 풀면: 앱 「➕ 추가 연습지 답 입력」(선택)' : '다 풀면: 앱에 답 입력 → 📷 사진 찍어 아빠에게'}</p></div>`;
}
// 힌트·정답 한 장: 집 프린터는 양면이 안 돼서, 모든 그림 힌트(서술형·생각 문제·오늘의 문제·추가 연습지)를 마지막 한 장에 모은다. 정답은 맨 아래 거꾸로
function hintPage(parts, label) {
  const hx2 = t => H(t).replace(/class="w"/g, 'style="font-weight:800"'), circ = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬'.split('');
  const sec = parts.map(pt => { const prs = pt.set.items.map(it => G.make(it.u, it.lv, it.seed, it.es, it.th));
    return { tag: pt.tag, items: prs.map((pr, i) => `<div><b>${circ[i]}</b> ${hx2(pr.hint1)}${pr.steps[0].fig}</div>`).join(''),
      ans: prs.map((pr, i) => `${circ[i]} ${pr.th ? (pr.inp === 'none' ? '(까닭 쓰기)' : hx2(pr.ansT)) : pr.es ? `② ${hx2(pr.es.expr)} ④ ${hx2(pr.es.ans)}` : hx2(pr.ansT)}`).join(' &nbsp; ') }; });
  const many = parts.reduce((a, pt) => a + pt.set.items.length, 0) > 20; // 복습이 섞여 많은 날은 5칸
  return `<div class="pg"><h3><span>🔍 막히면 보는 그림 힌트 · ${label}</span><span>한 장에 모두</span></h3>
  ${sec.map(x => `<div class="phs">${x.tag}</div><div class="ph4${many ? ' ph5' : ''}">${x.items}</div>`).join('')}
  <div class="pans">${sec.map(x => `<div><b>${x.tag} 정답 (거꾸로)</b> · ${x.ans}</div>`).join('')}</div></div>`;
}

/* ===== 🔁 3일 뒤 복습(복습 날) 안내 — 승인 문구 그대로, ○ 자리만 실제 단원·날짜 ===== */
const mdS = s => { const [, m, d] = s.split('-'); return `${+m}/${+d}`; };
const daysTo = s => Math.round((new Date(s + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
function rvPassCard(due) {
  if (VIEW === 'admin') return;
  const [, m, d] = due.split('-');
  sheet(`<div class="news"><div class="hello">${charSvg('yay', 64)}<h2 style="margin:0">🔁 왜 3일 뒤에 또 풀까?</h2></div><p>사람은 배운 걸 3일쯤 지나면 반쯤 잊어버려. 그때 다시 꺼내 보면 머릿속에 꽉 박혀서 오래가! 그래서 ${+m}월 ${+d}일에 5문제 중 4개를 맞히면 🏅 배지를 줄게. 그날은 복습부터 하고 오늘의 문제는 조금 줄여 줄게.</p></div>`);
}
// 홈·단원 지도: 통과 다음 날부터 복습 날 전날까지 "🔁 ○단원 복습까지 D-n (M/D)"
const rvDLine = (u, s) => { const n = s && s.st === 'review' && s.due ? daysTo(s.due) : 0; return n >= 1 && n <= 2 ? `🔁 ${u.no}단원 복습까지 D-${n} (${mdS(s.due)})` : ''; };
/* ===== 🙋 물어보기 =====
   막히면 → 막힌 곳 고르기(문제 뜻·첫걸음·답 확인·개념) + 어디까지 해 봤는지 → 「Gemini에게 묻기」(공유 창, 안 되면 복사 + 젬미나이 열기. API 호출 없음)
   → 돌아오면 이해됐어요 / 아직 → 더 쉽게·그림으로·다른 예로(횟수 제한 없음) → 그래도 모르면 「아빠에게 물어보기」
   시트: kind '질문' 줄(메모 끝 ⟦{qid,stage,stuck,u,q,tried,…}⟧). 아빠 답장 = 관리 앱 action 'review'(rid = qid#qa, 한마디 = 답장) → 아이 앱 reviews로 받음
   질문 1개마다 ⭐, 물어본 날 기록. 아이 화면 문구(ASK_T)는 승인 전까지 ASK.on=false로 숨김 */
const ASK = { on: false };
const ASK_T = {
  btn: '🙋 물어보기', title: '🙋 물어보기', stuckQ: '어디가 막혔어요?', triedL: '어디까지 해 봤는지 (안 써도 돼요)',
  gemini: 'Gemini에게 묻기', dad: '아빠에게 물어보기',
  back: 'Gemini 설명을 봤나요?', ok: '이해됐어요 👍', not: '아직 모르겠어요',
  more: '이렇게 다시 물어봐요', easier: '더 쉽게', picture: '그림으로', example: '다른 예로',
  okToast: '잘했어요! 물어본 것도 실력이에요 ⭐', copied: '질문을 복사했어요. Gemini 입력창을 길게 눌러 [붙여넣기] 하세요.',
  dadSent: '아빠에게 보냈어요. 답장이 오면 홈에 알려 줄게요.', star: '물어봐서 ⭐ 하나!',
  homeLine: (days, stars) => `🙋 물어본 날 ${days}일 · ⭐ ${stars}`, replyT: '📩 아빠 답장이 왔어요', replyOk: '확인했어요'
};
const STUCK = [['meaning', '문제 뜻', '문제가 무슨 뜻인지 모르겠어요'], ['first', '첫걸음', '어디서부터 시작해야 할지 모르겠어요'], ['check', '답 확인', '제 답이 맞는지, 어디가 틀렸는지 모르겠어요'], ['concept', '개념', '이 단원의 개념 자체가 헷갈려요']];
const FOLLOW = { easier: '아직 잘 모르겠어요. 더 쉬운 말로, 더 작은 단계로 다시 설명해 주세요.', picture: '아직 잘 모르겠어요. 막대나 원 같은 그림을 글자로 그려서 보여 주세요.', example: '아직 잘 모르겠어요. 비슷하지만 더 쉬운 다른 예로 먼저 보여 주세요.' };
const askPlain = t => String(t == null ? '' : t).replace(/\{(\d+) (\d+)\/(\d+)\}/g, '$1과 $2/$3').replace(/\{(\d+)\/(\d+)\}/g, '$1/$2').replace(/\[\[|\]\]/g, '').replace(/<[^>]+>/g, '');
const askBtnHtml = () => ASK.on && !VIEW ? `<button id="bAsk" class="askb">${ASK_T.btn}</button>` : '';
const askLog = p => { p.asks = p.asks || { log: {}, days: [], stars: 0, seen: [] }; return p.asks; };
function askPrompt(a, follow) {
  const st = STUCK.find(x => x[0] === a.stuck) || STUCK[1];
  let t = `저는 초등학교 6학년이에요. 아래 수학 문제를 공부하다가 막혔어요.\n\n[문제] ${askPlain(a.q)}\n[막힌 곳] ${st[2]}\n[내가 해 본 것] ${a.tried ? a.tried : '(아직 못 써 봤어요)'}\n\n부탁해요:\n- 초등학교 6학년이 이해할 수 있는 쉬운 말로 설명해 주세요.\n- 답을 바로 알려 주지 말고, 첫 단계 힌트부터 알려 주세요.\n- 한 번에 한 단계씩만 말해 주세요. 제가 해 보고 다시 물어볼게요.\n- 몇 번을 다시 물어봐도 괜찮다고 말해 주세요.`;
  if (follow && FOLLOW[follow]) t += `\n\n${FOLLOW[follow]}`;
  return t;
}
function askRow(p, a, stage) {
  const st = STUCK.find(x => x[0] === a.stuck) || STUCK[1], j = { qid: a.qid, stage, stuck: a.stuck, u: a.u, label: a.label || '', kind: a.kind || '', q: askPlain(a.q), tried: a.tried || '', lv: a.lv, seed: a.seed, es: a.es || 0, th: a.th || 0, follows: a.follows || 0 };
  sendRow({ date: today(), nick: p.nick, kind: '질문', unit: U(a.u).title, label: a.label || '', correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: `${stage === 'dad' ? '아빠에게' : 'Gemini'} · ${st[1]} ⟦${JSON.stringify(j)}⟧` });
}
// 질문 1개 = ⭐ 1개 + 물어본 날
function askStar(p, a) { const L = askLog(p); if (a.star) return; a.star = true; L.stars = (L.stars || 0) + 1; if (!L.days.includes(today())) L.days.push(today()); while (L.days.length > 120) L.days.shift(); save(); toast(ASK_T.star); }
async function askShare(text) {
  if (navigator.share) { try { await navigator.share({ text }); return 'share'; } catch (e) { if (e && e.name === 'AbortError') return 'abort'; } }
  let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { }
  if (!ok) try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); ta.remove(); } catch (e) { }
  try { window.open('https://gemini.google.com/app', '_blank', 'noopener'); } catch (e) { }
  return ok ? 'copy' : 'fail';
}
function askOpen(ref) {
  const p = P(); if (!p || VIEW) return; const L = askLog(p);
  const n = Object.keys(L.log).filter(k => k.startsWith(today() + '#')).length + 1, qid = `${today()}#Q${n}`;
  const a = { qid, d: today(), u: ref.u, label: ref.label, kind: ref.kind, q: ref.q, lv: ref.lv, seed: ref.seed, es: ref.es, th: ref.th, tried: ref.tried || '', stuck: '', stage: '', follows: 0 };
  askStep1(p, a);
}
function askKeep(p, a) { const L = askLog(p); L.log[a.qid] = a; const ks = Object.keys(L.log).sort(); while (ks.length > 60) delete L.log[ks.shift()]; save(); }
function askStep1(p, a) {
  sheet(`<div class="ask"><h2>${ASK_T.title}</h2><p class="askq">${H(a.q)}</p><p style="font-weight:800;margin:10px 0 6px">${ASK_T.stuckQ}</p>
  <div class="askst">${STUCK.map(([k, l]) => `<button data-st="${k}" class="${a.stuck === k ? 'sel' : ''}">${l}</button>`).join('')}</div>
  <label class="sub" style="display:block;margin-top:10px">${ASK_T.triedL}<textarea id="askTr" rows="3" style="width:100%;font-size:16px">${hx(a.tried)}</textarea></label>
  <button class="primary" id="askG" style="width:100%;margin-top:10px" ${a.stuck ? '' : 'disabled'}>${ASK_T.gemini}</button>
  <button class="ghost" id="askD" style="width:100%;margin-top:8px" ${a.stuck ? '' : 'disabled'}>${ASK_T.dad}</button><p class="sub" id="askM" style="margin:6px 0 0"></p></div>`);
  document.querySelectorAll('.askst button').forEach(b => b.onclick = () => { a.stuck = b.dataset.st; document.querySelectorAll('.askst button').forEach(x => x.classList.toggle('sel', x === b)); $('#askG').disabled = $('#askD').disabled = false; });
  $('#askTr').oninput = e => { a.tried = e.target.value; };
  $('#askG').onclick = () => askGemini(p, a, '');
  $('#askD').onclick = () => askDad(p, a);
}
async function askGemini(p, a, follow) {
  if (!a.stage) { a.stage = 'gemini'; askKeep(p, a); askRow(p, a, 'gemini'); askStar(p, a); }
  if (follow) { a.follows = (a.follows || 0) + 1; askKeep(p, a); }
  const r = await askShare(askPrompt(a, follow));
  askStep2(p, a, r === 'copy' ? ASK_T.copied : '');
}
function askStep2(p, a, msg) {
  sheet(`<div class="ask"><h2>${ASK_T.back}</h2>${msg ? `<p class="askbig">${msg}</p>` : ''}<div class="row"><button class="primary" id="askOk">${ASK_T.ok}</button><button class="ghost" id="askNo">${ASK_T.not}</button></div>
  <div id="askMore" hidden><p style="font-weight:800;margin:12px 0 6px">${ASK_T.more}</p><div class="askst">${['easier', 'picture', 'example'].map(k => `<button data-f="${k}">${ASK_T[k]}</button>`).join('')}</div>
  <button class="ghost" id="askD2" style="width:100%;margin-top:10px">${ASK_T.dad}</button></div></div>`);
  $('#askOk').onclick = () => { a.ok = true; askKeep(p, a); closeSheet(); toast(ASK_T.okToast); };
  $('#askNo').onclick = () => { $('#askMore').hidden = false; };
  document.querySelectorAll('#askMore [data-f]').forEach(b => b.onclick = () => askGemini(p, a, b.dataset.f));
  $('#askD2').onclick = () => askDad(p, a);
}
function askDad(p, a) {
  if (a.stage === 'dad') return toast(ASK_T.dadSent);
  if (!a.stage) askStar(p, a);
  a.stage = 'dad'; askKeep(p, a); askRow(p, a, 'dad');
  sheet(`<div class="ask"><h2>${ASK_T.dad}</h2><p class="askbig">${ASK_T.dadSent}</p></div>`);
}
// 홈: 아빠 답장 카드 + 물어본 날·⭐ 줄
function askHomeHtml(p) {
  const L = p.asks; if (!L) return '';
  const rv = S.reviews || {}, news = Object.values(L.log).filter(a => rv[a.qid + '#qa'] && !L.seen.includes(a.qid));
  return news.map(a => `<div class="card hl askr"><h2>${ASK_T.replyT}</h2><p class="sub">${H(a.q)}</p><p style="font-weight:700">${hx(rv[a.qid + '#qa'].note || '')}</p><button class="primary" data-askseen="${hx(a.qid)}" style="width:100%">${ASK_T.replyOk}</button></div>`).join('')
    + (ASK.on && L.stars ? `<p class="sub" style="text-align:center;margin:0 0 10px">${ASK_T.homeLine(L.days.length, L.stars)}</p>` : '');
}
/* ===== 🎯 집중 연습(겨울방학, ~1월 말) — 진도(오늘의 문제)와 따로 =====
   첫 코스는 「원」 고정, 그다음은 아이가 고름. 한 세트 = 5문제(계산 4 + 설명 쓰기 1, 설명 쓰기 코스는 3 + 2), 시간 재기 = 10문제(계산 8 + 설명 2)·15분
   하루 몇 세트 할지는 아이가 정함. 코스 통과 = 그 코스를 한 날 3일 연속(연습한 날 기준) 하루 정답률 80% 이상
   시간 재기: 처음 7일은 시간만 보여 주고, 그 뒤엔 15분 안 + 80% 이상이어야 그날 통과(15분이 지나도 끊지 않음)
   방학 동안(~2월 말) 규칙·화면 고정(1월 10일 전후 점검 때 문항만 추가). 기록: 시트 '집중 연습' 줄, 설명 쓰기는 '생각 문제' 줄(아빠 검토) */
const FOCUS_C = {
  circle: { name: '원', calc: [['u12', 'cpi'], ['u12', 'ccd'], ['u12', 'ccr'], ['u12', 'cdc'], ['u12', 'cad'], ['u12', 'car'], ['u12', 'cra']], ex: ['u12'] },
  ratio: { name: '비례배분', calc: [['u15', 'rsh'], ['u15', 'rmap'], ['u15', 'rrev'], ['u15', 'mid']], ex: ['u15'] },
  div: { name: '나눗셈', calc: [['u9', 'dnf'], ['u9', 'dff'], ['u10', 'drd']], ex: ['u10', 'u9'] },
  explain: { name: '설명 쓰기', calc: null, ex: ['u12', 'u15', 'u10', 'u9'] },
  timed: { name: '시간 재기', calc: null, ex: ['u12', 'u15', 'u10', 'u9'], timed: true }
};
// 코스 선 아이콘(이모지 대신)
const FOCUS_IC = { circle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 12h8"/></svg>', ratio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h9M4 16h16M15 5v6M11 13v6"/></svg>', div: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><circle cx="12" cy="7" r="1.2"/><circle cx="12" cy="17" r="1.2"/></svg>', explain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/></svg>', timed: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7"/><path d="M12 13V9M10 3h4"/></svg>', skip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l7 6-7 6zM13 6l7 6-7 6"/></svg>' };
const lic = svg => `<span class="lic">${svg}</span>`;
const FOCUS_ORDER = ['circle', 'ratio', 'div', 'explain', 'timed'], FOCUS_END = '2027-02-28', FOCUS_MIN = 15; // 방학 규칙 고정: 중학교 입학 전(2월 말)까지
const FOCUS_T = {
  card: '집중 연습', sub: '방학 동안 · 일주일에 4번', now: c => `지금 코스: ${c}`, prog: n => `통과까지 3일 중 ${n}일`, go: n => n ? '5문제 한 세트 더' : '5문제 시작', goT: '10문제 15분 시작', today: n => `오늘 ${n}세트 했어요`,
  pick: '다음 코스를 골라요', passed: '통과한 코스', allDone: '모든 코스 통과! 원하는 코스를 다시 골라도 돼요.',
  finOk: '오늘 이 코스 통과 조건을 채웠어요', finNo: '좋아요! 한 세트 더 해도 되고, 내일 다시 해도 돼요.', pass: c => `${c} 코스 통과! 다음 코스를 골라요.`,
  time: (m, sec) => `${m}:${String(sec).padStart(2, '0')} / ${FOCUS_MIN}:00`, timeUp: '시간 끝 — 남은 문제도 풀어 봐요', skip: '건너뛰기 (나중에 다시)',
  reach: '뒤쪽 설명 문제까지 왔어요!'
};
function focusSt(p) { p.focus = p.focus || { cur: 'circle', done: [], hist: {}, start: {}, sets: {} }; return p.focus; }
const focusOn = p => !VIEW && p && p.diag && today() <= FOCUS_END;
function focusItems(p, c, k) {
  const C = FOCUS_C[c], d = today(), sd = i => H32(`${p.id}|f|${c}|${d}|${k}|${i}`), R0 = G.rng(sd('r'));
  const pool = C.calc || FOCUS_ORDER.filter(x => FOCUS_C[x].calc).flatMap(x => FOCUS_C[x].calc);
  const nCalc = c === 'timed' ? 8 : c === 'explain' ? 3 : 4, nEx = c === 'timed' || c === 'explain' ? 2 : 1, its = [];
  const bag = []; while (bag.length < nCalc) bag.push(...pool.slice().sort(() => R0() - 0.5));
  bag.slice(0, nCalc).forEach(([u, lv], i) => its.push({ u, lv, seed: sd(i) }));
  const exs = C.ex.slice().sort(() => R0() - 0.5);
  for (let i = 0; i < nEx; i++) its.push({ u: exs[i % exs.length], lv: 'mid', seed: sd('e' + i), th: 2 });
  return uniq(its);
}
function focusStart(p) {
  const F0 = focusSt(p), c = F0.cur; if (!c) return;
  if (!F0.start[c]) F0.start[c] = today();
  const n = (F0.sets[today()] || 0) + 1, label = `집중${today().slice(5).replace('-', '')}-${n}`;
  save(); startRun('focus', FOCUS_C[c].calc ? FOCUS_C[c].calc[0][0] : 'u12', focusItems(p, c, n), label);
  RUN.focus = { c, timed: !!FOCUS_C[c].timed, t0: Date.now(), grace: daysTo(F0.start[c]) > -7 };
}
// 하루 결과 누적 → 3일 연속(연습한 날) 80% 이상이면 통과
function focusFinish(p, r, score, total, secs) {
  const F0 = focusSt(p), c = r.focus.c, d = today(), mins = (Date.now() - r.focus.t0) / 60000;
  F0.sets[d] = (F0.sets[d] || 0) + 1; const ks = Object.keys(F0.sets).sort(); while (ks.length > 60) delete F0.sets[ks.shift()];
  const H0 = (F0.hist[c] = F0.hist[c] || {}), day = H0[d] || (H0[d] = { n: 0, ok: 0, inTime: false });
  day.n += total; day.ok += score; if (!r.focus.timed || r.focus.grace || mins <= FOCUS_MIN) day.inTime = true;
  const good = x => x.n && x.ok / x.n >= 0.8 && (!FOCUS_C[c].timed || x.inTime);
  const last3 = Object.keys(H0).sort().slice(-3), passNow = last3.length === 3 && last3.every(k => good(H0[k]));
  let title = '집중 연습 끝!', msg = good(day) ? FOCUS_T.finOk : FOCUS_T.finNo, extra = `<p class="sub">${FOCUS_T.now(FOCUS_C[c].name)} · ${FOCUS_T.prog(focusStreak(F0, c))}</p>`;
  if (r.focus.timed) extra = `<p style="font-weight:800">${FOCUS_T.reach}</p><p class="sub">${lic(FOCUS_IC.timed)}${FOCUS_T.time(Math.floor(mins), Math.round((mins % 1) * 60))}</p>` + extra;
  if (passNow && !F0.done.includes(c)) { F0.done.push(c); F0.cur = null; msg = FOCUS_T.pass(FOCUS_C[c].name); }
  save(); return { title, msg, extra };
}
function focusStreak(F0, c) { const H0 = F0.hist[c] || {}, good = x => x.n && x.ok / x.n >= 0.8 && (!FOCUS_C[c].timed || x.inTime); let n = 0; for (const k of Object.keys(H0).sort().reverse()) { if (good(H0[k])) n++; else break; } return Math.min(3, n); }
function focusCardHtml(p) {
  if (!focusOn(p)) return '';
  const F0 = focusSt(p), n = F0.sets[today()] || 0;
  if (!F0.cur) { const left = FOCUS_ORDER.filter(x => !F0.done.includes(x)), list = left.length ? left : FOCUS_ORDER;
    return `<div class="card focus"><h2>${lic(ICON.focus)}${FOCUS_T.card} <span class="sub">${FOCUS_T.sub}</span></h2><p style="font-weight:800;margin:0 0 8px">${left.length ? FOCUS_T.pick : FOCUS_T.allDone}</p><div class="fpick">${list.map(x => `<button class="ghost" data-fc="${x}">${lic(FOCUS_IC[x])}${FOCUS_C[x].name}</button>`).join('')}</div>${F0.done.length ? `<p class="sub" style="margin:8px 0 0">${FOCUS_T.passed}: ${F0.done.map(x => FOCUS_C[x].name).join(' · ')}</p>` : ''}</div>`; }
  const C = FOCUS_C[F0.cur];
  return `<div class="card focus"><h2>${lic(ICON.focus)}${FOCUS_T.card} <span class="sub">${FOCUS_T.sub}</span></h2><p style="font-weight:800;margin:0">${lic(FOCUS_IC[F0.cur])}${FOCUS_T.now(C.name)}</p><p class="sub" style="margin:2px 0 8px">${FOCUS_T.prog(focusStreak(F0, F0.cur))}${n ? ' · ' + FOCUS_T.today(n) : ''}</p>
  <button class="${n ? 'ghost' : 'primary'}" id="bFocus" style="width:100%">${C.timed ? FOCUS_T.goT : FOCUS_T.go(n)}</button></div>`;
}
function focusWire(p) {
  const b = $('#bFocus'); if (b) b.onclick = () => focusStart(p);
  app.querySelectorAll('[data-fc]').forEach(x => x.onclick = () => { const F0 = focusSt(p); F0.cur = x.dataset.fc; save(); vHome(); });
}
// 시간 재기: 문제 화면 위 시간 줄 + 건너뛰기
let FTIMER = null;
function focusTimerUi(it) {
  clearInterval(FTIMER); FTIMER = null;
  if (!RUN || !RUN.focus || !RUN.focus.timed) return '';
  const tick = () => { const el = $('#ftime'); if (!el || !RUN || !RUN.focus) { clearInterval(FTIMER); return; } const s2 = Math.floor((Date.now() - RUN.focus.t0) / 1000), m = Math.floor(s2 / 60);
    el.textContent = FOCUS_T.time(m, s2 % 60) + (!RUN.focus.grace && m >= FOCUS_MIN ? ' · ' + FOCUS_T.timeUp : ''); const bar = $('#ftbar'); if (bar) bar.style.width = Math.min(100, s2 / (FOCUS_MIN * 60) * 100) + '%'; };
  setTimeout(tick, 0); FTIMER = setInterval(tick, 1000);
  const canSkip = !it.th && RUN.i < RUN.items.length - 1;
  return `<div class="ftime">${lic(FOCUS_IC.timed)}<span id="ftime"></span><i><b id="ftbar"></b></i>${canSkip ? `<button class="ghost sm" id="bSkip">${lic(FOCUS_IC.skip)}${FOCUS_T.skip}</button>` : ''}</div>`;
}
/* ===== 📋 오늘 할 일(겨울방학, Rev1.0) — 홈 맨 위 =====
   매일 3칸: 수학 오늘의 문제 · 국어 구몬 2장(+사진) · 영어 문장 쓰기 Day 1개. 집중 연습은 「이번 주 n/4」만. 「이번 주 n/6일」(일요일 쉼, 세 칸 모두 완료한 날)
   상태: done 완료(채운 칸) · part 일부(반 칸) · none 안 함(옅은 대시) · rest 쉬는 날(빈칸). 신호등 색·이모지 없이 남색 한 가지와 얇은 선 아이콘
   「오늘 보고 보내기」 하루 1통: ① 글 → ② 사진(수학 풀이·구몬) → 보냈어요 ✔ → 시트 '하루 요약' 줄. 수학 풀이 사진도 이 흐름으로(풀이 사진 완료 기록)
   영어: 같은 오리진의 localStorage 'eng-write'를 읽기만 함(서버 없음). 운영: 12/31~1/3 연습(경고 없음), 1/4부터 정식, 2/28까지 */
const TODAY_FROM = '2026-12-31', TODAY_LIVE = '2027-01-04', TODAY_END = '2027-02-28', REPORT_HOUR = 20;
const TD_T = {
  title: '오늘 할 일', math: '수학', mathSub: '오늘의 문제', gumon: '국어', gumonSub: '구몬 2장 + 사진', eng: '영어', engSub: '문장 쓰기 Day 1개',
  st: { done: '완료', part: '일부', none: '안 함', rest: '쉬는 날', star: '완료 · 3장 이상', unknown: '확인 불가' },
  week: (n) => `이번 주 ${n}/${weekOpen(today())}일`, focus: (n) => `집중 연습 이번 주 ${n}/4`, sunday: '오늘은 쉬는 날이에요',
  pages: '오늘 한 장 수', p3: '3장 이상', photo: '구몬 사진 찍기', photoOk: '구몬 사진 찍었어요', engNone: '영어 앱에서 아직 시작 안 했어요', engOpen: '영어 문장 쓰기 열기', engSelf: '영어 Day 했어요', engUndo: '직접 체크 취소', engSelfSub: '직접 체크',
  report: '오늘 보고 보내기', reported: '오늘 보고를 보냈어요', late: '오늘 보고를 아직 안 보냈어요',
  rTitle: '오늘 보고 보내기', r1: '① 오늘 한 일 글 보내기', r2: '② 사진 보내기', rMath: '수학 풀이 사진 고르기', rGumon: '구몬 사진 고르기', rDone: '단톡방에 글과 사진이 올라갔으면 아래를 눌러요', rOk: '보냈어요',
  picked: '고름', rOne: '이 기기는 사진을 한 번에 못 보내요. 사진을 한 장씩 보내요.', rSaved: '오늘 보고를 보냈어요. 수고했어요'
};
const ICON = {
  math: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h6M8 4v6M14 7h5M5 17h6M14 15l5 5M19 15l-5 5"/></svg>',
  gumon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/></svg>',
  eng: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/></svg>',
  focus: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2-7z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h4l2-2h4l2 2h4v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
};
const tdOn = () => !VIEW && today() >= TODAY_FROM && today() <= TODAY_END || !!window.__TD_FORCE;
const tdLive = () => today() >= TODAY_LIVE || !!window.__TD_FORCE;
const isSun = d => new Date(d + 'T00:00:00').getDay() === 0 || PROG.REST.includes(d); // 쉬는 날: 일요일 + 1/1·설 연휴(prog.js REST, 12/31 승인)
function tdLog(p) { p.today = p.today || {}; const ks = Object.keys(p.today).sort(); while (ks.length > 21) delete p.today[ks.shift()]; return p.today; }
const tdDay = (p, d) => { const L = tdLog(p); return L[d] || (L[d] = {}); };
// 영어 문장 쓰기 앱(같은 오리진) 기록 — 영어 세션 확정 형식 v2:
// localStorage 'eng-write' = {"v":2,"log":{"YYYY-MM-DD":{"date","day":1~8,"status":"partial"|"done","at"}},"days":{…},"wrong":{…}}
// 그날 = log[오늘]. 없으면 시작 전(안 함). v가 2가 아니면(형식이 바뀜) '확인 불가'로 표시하고 넘어감
function engOf(d) { try { const raw = localStorage.getItem('eng-write'); if (!raw) return { state: 'none' }; const j = JSON.parse(raw); if (!j || j.v !== 2) return { state: 'unknown' };
  const e = j.log && j.log[d]; if (!e) return { state: 'none' }; return { state: e.status === 'done' ? 'done' : 'part', day: e.day != null ? e.day : '' }; } catch (e) { return { state: 'unknown' }; } }
// 영어에서 그날 한 것(보고 글·주간 표용): 영어 앱 기록을 읽기만 함. 없거나 못 읽으면 빈 글
// 문장 쓰기 완료는 status가 아니라 days로 본다(단어가 남으면 status가 partial로 바뀜). 단어는 그날 본 것을 세어 하다 만 날도 나온다
function engMore(d) { try { const rd = k => JSON.parse(localStorage.getItem(k) || '{}') || {}, j = rd('eng-mid'), w = rd('eng-write'), e = engOf(d), row = {};
  (j.rows || []).forEach(r => { if (r.date === d) row[r.what] = r; });
  const out = Object.keys(w.days || {}).filter(k => w.days[k] === d).map(k => `문장 쓰기 Day ${k}`), n = Object.values(j.words || {}).filter(x => x.last === d).length, r = k => row[k], nth = t => String(t || '').replace(/(\d+)번째/, '모두 $1번 들음');
  if (e.day && (w.days || {})[e.day] !== d) out.push(`문장 쓰기 Day ${e.day}${e.state === 'done' ? '' : ' 하는 중'}`);
  if (r('아는 단어 고르기')) out.push(`단어 고르기 ${r('아는 단어 고르기').total}개(아는 단어 ${r('아는 단어 고르기').right}개)`);
  if (n || r('단어')) out.push(`단어 ${n || parseInt(r('단어').prog, 10)}개${r('단어') ? '' : ' 하는 중'}`);
  if (r('단어 확인')) out.push(`단어 확인 ${r('단어 확인').right}/${r('단어 확인').total}`);
  if (r('이야기 듣기')) out.push(`이야기 듣기(${nth(r('이야기 듣기').prog)})`); else if (((rd('dad-eng').daily || {})[d] || {}).story) out.push('이야기 듣기');
  if (r('장면 말하기')) out.push(`장면 말하기(${r('장면 말하기').prog})`);
  return out.join(' · ').replace(/[⟦⟧]/g, '') || (e.state === 'done' && new Date(d + 'T00:00:00').getDay() === 6 ? '토요일은 쉬는 날' : ''); } catch (x) { return ''; } }
// 영어 대비책(12/21): 아이폰 홈 화면 앱은 저장 공간이 사파리·다른 아이콘과 따로일 수 있어 eng-write를 못 읽을 수 있다.
// 자동으로 못 읽으면(none·unknown) 아이가 「영어 Day 했어요」를 직접 눌러 대신한다(하루 요약에 '직접 체크'). 자동으로 읽히면 버튼은 숨긴다.
const ENG_URL = '../3dho-lab-english/mid.html'; // 1/2부터 「오늘 10분」(차장님 1/2 결정, 1/11에서 당김)
function engEff(p, d) { const a = engOf(d); if (a.state === 'done' || a.state === 'part') return { ...a, src: 'auto' };
  const D = (tdLog(p)[d] || {}); return D.engSelf ? { state: 'done', day: '', src: 'self', auto: a.state } : { ...a, src: 'none' }; }
function mathOf(p, d) { const s0 = p.sets && p.sets.daily; if (s0 && s0.date === d) return { state: s0.done && s0.photo ? 'done' : s0.done || (RUN && RUN.kind === 'daily') ? 'part' : 'none', label: s0.label };
  return { state: p.log[d] ? 'done' : 'none' }; }
function gumonOf(p, d) { const g = (tdLog(p)[d] || {}).gumon || {}; const n = g.n || 0; return { state: n >= 2 ? 'done' : n === 1 ? 'part' : 'none', n, photo: !!g.photo, star: n >= 3 }; }
const tdState = (p, d) => isSun(d) ? { math: 'rest', gumon: 'rest', eng: 'rest' } : { math: mathOf(p, d).state, gumon: gumonOf(p, d).state, eng: engEff(p, d).state };
function weekDays(d) { const t = new Date(d + 'T00:00:00'), mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return [...Array(7)].map((_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return ds(x); }); }
const weekOpen = d => weekDays(d).filter(x => !isSun(x)).length; // 이번 주에 공부하는 날 수(쉬는 날 뺌: 보통 6, 새해 주 5, 설 주 4)
function weekFull(p, d) { return weekDays(d).filter(x => x <= d && !isSun(x)).filter(x => { const s0 = tdState(p, x); return s0.math === 'done' && s0.gumon === 'done' && s0.eng === 'done'; }).length; }
function weekFocus(p, d) { const F0 = p.focus; if (!F0) return 0; return weekDays(d).filter(x => x <= d && (F0.sets[x] || 0) > 0).length; }
const cell = (st, label) => `<span class="tdc ${st}" aria-label="${hx(label)}">${st === 'done' ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>' : ''}</span>`;
function todayCardHtml(p) {
  if (!tdOn()) return '';
  const d = today(), sun = isSun(d), m = mathOf(p, d), g = gumonOf(p, d), e = engEff(p, d), rep = (tdLog(p)[d] || {}).report, late = tdLive() && !sun && !rep && new Date().getHours() >= REPORT_HOUR;
  const row = (k, name, sub, st, extra) => `<div class="tdr"><span class="tdi">${ICON[k]}</span><span class="tdn"><b>${name}</b><small>${sub}</small></span><span class="tds">${hx(TD_T.st[st === 'done' && k === 'gumon' && g.star ? 'star' : st])}</span>${cell(sun ? 'rest' : st === 'unknown' ? 'none' : st, `${name} ${TD_T.st[st]}`)}${extra || ''}</div>`;
  return `<section class="card tdcard${late ? ' late' : ''}" aria-label="${TD_T.title}"><div class="tdh"><h2>${TD_T.title}</h2><span class="tdw">${sun ? TD_T.sunday : TD_T.week(weekFull(p, d))}</span></div>
  ${late ? `<p class="tdlate">${TD_T.late}</p>` : ''}
  ${row('math', TD_T.math, m.label ? `${TD_T.mathSub} ${m.label}` : TD_T.mathSub, m.state)}
  <details class="tdg"${g.state === 'done' && g.photo ? '' : ' open'}><summary>${row('gumon', TD_T.gumon, TD_T.gumonSub + (g.n ? ` · ${g.n >= 3 ? '3장+' : g.n + '장'}` : ''), g.state)}</summary>
    <div class="tdgb"><span class="tdl">${TD_T.pages}</span><div class="tdseg" role="group" aria-label="${TD_T.pages}">${[[1, '1장'], [2, '2장'], [3, TD_T.p3]].map(([v, l]) => `<button type="button" data-gn="${v}" aria-pressed="${g.n === v || (v === 3 && g.n >= 3) ? 'true' : 'false'}">${l}</button>`).join('')}</div>
    <button type="button" class="ghost tdph" id="tdGPhoto">${ICON.cam}<span>${g.photo ? TD_T.photoOk : TD_T.photo}</span></button></div></details>
  ${row('eng', TD_T.eng, e.src === 'self' ? TD_T.engSelfSub : e.day !== '' && e.day != null ? `Day ${e.day}` : TD_T.engSub, e.state)}
  ${sun ? '' : `<div class="tdeb"><a class="ghost sm tdel" href="${ENG_URL}" id="tdEngOpen">${TD_T.engOpen}</a>${e.src === 'auto' ? '' : e.src === 'self' ? `<button type="button" class="ghost sm" id="tdEngSelf" aria-pressed="true">${TD_T.engUndo}</button>` : `<button type="button" class="ghost sm" id="tdEngSelf" aria-pressed="false">${TD_T.engSelf}</button>`}</div>`}
  <div class="tdf"><span class="tdi">${ICON.focus}</span><span>${TD_T.focus(weekFocus(p, d))}</span></div>
  <button type="button" class="${rep ? 'ghost' : 'primary'} tdrep" id="tdReport">${ICON.send}<span>${rep ? TD_T.reported : TD_T.report}</span></button></section>`;
}
let TD_FILES = { math: null, gumon: null };
function todayWire(p) {
  if (!$('.tdcard')) return;
  const d = today();
  app.querySelectorAll('[data-gn]').forEach(b => b.onclick = () => { const D = tdDay(p, d); D.gumon = D.gumon || {}; D.gumon.n = +b.dataset.gn; save(); vHome(); });
  const gp = $('#tdGPhoto'); if (gp) gp.onclick = () => pickFile('image/*', f => { TD_FILES.gumon = f; const D = tdDay(p, d); D.gumon = D.gumon || {}; D.gumon.photo = true; save(); vHome(); });
  const es = $('#tdEngSelf'); if (es) es.onclick = () => { const D = tdDay(p, d); if (D.engSelf) delete D.engSelf; else D.engSelf = new Date().toISOString(); save(); vHome(); };
  const rb = $('#tdReport'); if (rb) rb.onclick = () => todayReport(p);
}
function pickFile(accept, cb) { const f = document.createElement('input'); f.type = 'file'; f.accept = accept; f.onchange = () => { const x = f.files && f.files[0]; if (x) cb(x); }; f.click(); }
function todayText(p, d) {
  const m = mathOf(p, d), g = gumonOf(p, d), e = engEff(p, d), s0 = p.sets && p.sets.daily, row = s0 && s0.date === d && s0.row;
  const lines = [`[3Dho 오늘 보고] ${p.nick} ${md(d)}`,
    `수학: ${TD_T.st[m.state]}${row ? ` · ${row.label} 혼자 ${row.correct} / 힌트 ${row.half} / 전체 ${row.total}` : ''}`,
    `국어 구몬: ${g.n ? (g.n >= 3 ? '3장 이상' : g.n + '장') : TD_T.st.none}${g.photo ? ' · 사진 있음' : ''}`,
    `영어: ${TD_T.st[e.state]}${e.src === 'self' ? ' (직접 체크)' : ''}${engMore(d) ? ' · ' + engMore(d) : ''}`,
    `집중 연습: 오늘 ${(p.focus && p.focus.sets[d]) || 0}세트 · 이번 주 ${weekFocus(p, d)}/4`,
    `수학·구몬·영어 다 한 날: 이번 주 ${weekFull(p, d)}/${weekOpen(d)}일`];
  return lines.join('\n');
}
function todayReport(p) {
  const d = today();
  const can = f => !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
  const s0 = p.sets && p.sets.daily, sent = courseOn(p) && !(s0 && s0.date === d && s0.done && !s0.photo) && !(gumonOf(p, d).n && !gumonOf(p, d).photo);
  const draw = () => {
    const fs0 = [TD_FILES.math, TD_FILES.gumon].filter(Boolean), multi = fs0.length > 1 && navigator.canShare && navigator.canShare({ files: fs0 });
    sheet(`<div class="tdsheet"><h2>${TD_T.rTitle}</h2><pre class="tdtxt">${hx(todayText(p, d))}</pre>
    <button class="primary" id="trTxt" style="width:100%">${TD_T.r1}</button>
    ${sent ? '' : `<div class="row" style="margin-top:8px"><button class="ghost" id="trM" aria-pressed="${!!TD_FILES.math}">${ICON.cam} ${TD_T.rMath}${TD_FILES.math ? ` · ${TD_T.picked}` : ''}</button><button class="ghost" id="trG" aria-pressed="${!!TD_FILES.gumon}">${ICON.cam} ${TD_T.rGumon}${TD_FILES.gumon ? ` · ${TD_T.picked}` : ''}</button></div>
    <button class="primary" id="trImg" style="width:100%;margin-top:8px" ${fs0.length ? '' : 'disabled'}>${TD_T.r2}</button>${fs0.length > 1 && !multi ? `<p class="sub">${TD_T.rOne}</p>` : ''}`}
    <div id="trDoneBox" hidden><p class="sub" style="margin:10px 0 4px;text-align:center">${TD_T.rDone}</p><button class="primary" id="trDone" style="width:100%">${TD_T.rOk}</button></div></div>`);
    $('#trTxt').onclick = () => { shareText(todayText(p, d)); $('#trDoneBox').hidden = false; if (sent) { $('#trDoneBox p').textContent = '단톡방에 글이 올라갔으면 아래를 눌러요'; nudge($('#trDone')); } };
    if (!sent) $('#trM').onclick = () => pickFile('image/*', f => { TD_FILES.math = f; draw(); });
    if (!sent) $('#trG').onclick = () => pickFile('image/*', f => { TD_FILES.gumon = f; const D = tdDay(p, d); D.gumon = D.gumon || {}; D.gumon.photo = true; save(); draw(); });
    if (!sent) $('#trImg').onclick = async () => {
      const text = `[3Dho 오늘 보고] ${p.nick} ${md(d)}`;
      if (multi) { navigator.share({ files: fs0, text }).catch(() => { }); }
      else for (const f of fs0) { if (can(f)) { try { await navigator.share({ files: [f], text }); } catch (e) { } } }
      if (TD_FILES.math) markPhoto(p, '하루 보고로 보냄');
      $('#trDoneBox').hidden = false;
    };
    $('#trDone').onclick = () => {
      const D = tdDay(p, d), m = mathOf(p, d), g = gumonOf(p, d), e = engEff(p, d);
      D.report = { at: new Date().toISOString() }; save();
      const sum = { d, math: m.state, label: m.label || '', gumon: g.n, gumonPhoto: g.photo, eng: e.state, engDay: e.day != null ? e.day : '', engMore: engMore(d), ...(e.src === 'self' ? { engSelf: true } : {}), focus: (p.focus && p.focus.sets[d]) || 0, mathPhoto: !!TD_FILES.math || !!(p.sets && p.sets.daily && p.sets.daily.date === d && p.sets.daily.photo), week: weekFull(p, d), focusWeek: weekFocus(p, d), trial: !tdLive() };
      sendRow({ date: d, nick: p.nick, kind: '하루 요약', unit: '', label: d, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: `수학 ${TD_T.st[m.state]} · 구몬 ${g.n}장 · 영어 ${TD_T.st[e.state]}${e.src === 'self' ? '(직접 체크)' : ''}${sum.engMore ? ` (${sum.engMore})` : ''} · 집중 ${sum.focus}세트 ⟦${JSON.stringify(sum)}⟧` });
      closeSheet(); toast(TD_T.rSaved); if ((location.hash.slice(1) || 'home') === 'home') vHome(); else go('home');
    };
  };
  draw();
}
/* ===== 🖨️ 프린터 없이 하기(집 프린터가 쉬는 동안) =====
   오늘의 문제·생각 문제·서술형을 한 화면에 큰 글씨로 → 공책에 번호·문제·풀이를 쓰고 → 답 입력·사진(공책 사진도 markPhoto로 인정)은 그대로.
   문제마다 [그림 힌트](연습지 마지막 장과 같은 내용), 정답은 맨 아래 거꾸로. 시트에는 그날 '연습지' 줄 메모에 "프린터 없이(공책)". 설정에서 끄면 홈 버튼 숨김 */
const NP_ON = () => S.set.noprint !== false;
function vNoPrint() {
  const p = P(), set = p && p.sets && p.sets.daily;
  if (!set || set.date !== today()) return go('home');
  if (!set.np) { set.np = true; save(); sendRow({ date: today(), nick: p.nick, kind: '연습지', unit: U(set.u).title, label: set.label, correct: '', half: '', total: set.items.length, score: '', hints: '', mins: '', words: '', note: `프린터 없이(공책) · ${dadLink(set)}` }); }
  const circ = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬'.split(''), bold = t => H(t).replace(/class="w"/g, 'style="font-weight:800"');
  const prs = set.items.map(it => G.make(it.u, it.lv, it.seed, it.es, it.th));
  const esRows = (x, fill) => [['①', '구하는 것', 'ask'], ['②', '식', 'expr'], ['③', '계산', 'calc'], ['④', '답(단위)', 'ans'], ['⑤', '이유', 'why']].map(([k, lab, f]) => `<div class="npr"><b>${k}</b> ${lab}${fill ? ` <span>${bold(x.es[f])}</span>` : ''}</div>`).join('');
  const one = (pr, i) => {
    let b = `<div class="npq"><span class="npn">${circ[i]}</span>${set.items[i].wi ? '🔁 ' : ''}${pr.es ? '✍️ <b>서술형</b> · ' : pr.th ? `🧠 <b>생각 문제</b> · ${U(pr.u).no}단원 ` : ''}${bold(pr.q)}</div><p class="npf">(${G.fmtOf(pr)}${pr.es && pr.es.unit ? ` · 단위 ${bold(pr.es.unit)}` : ''})</p>`;
    if (pr.inp === 'choice') b += `<div class="npc">${pr.choices.map(c => `<span>○ ${bold(c)}</span>`).join('')}</div>`;
    if (pr.es) { const ex = G.make(set.u, 'mid', (pr.seed ^ 0x2468ace) >>> 0, 3); b += `<div class="npx"><div class="sub"><b>📖 예시 답안 (이렇게 써요)</b></div><p>${bold(ex.q)}</p>${esRows(ex, true)}</div><div class="npx">${esRows(pr, false)}</div>`; }
    return `<div class="card npi">${b}<button class="ghost sm" data-nh="${i}">🔍 그림 힌트</button><div class="nph" id="nh${i}" hidden>${bold(pr.hint1)}${pr.steps[0].fig}</div></div>`;
  };
  const ans = prs.map((pr, i) => `${circ[i]} ${pr.th ? (pr.inp === 'none' ? '(까닭 쓰기)' : bold(pr.ansT)) : pr.es ? `② ${bold(pr.es.expr)} ④ ${bold(pr.es.ans)}` : bold(pr.ansT)}`).join(' &nbsp; ');
  app.innerHTML = head('home') + `<h1>🖨️ 프린터 없이 하기</h1><p class="sub">${U(set.u).no}. ${U(set.u).title} · ${set.label}</p>
  <div class="card hl nphow"><h2>공책 쓰는 법</h2><div class="npl">① 4/5 ○ 3/7 ← 번호와 문제 그대로</div><div class="npl"> 풀이: 통분하면 28/35, 15/35 → 4/5가 커요</div><div class="npl">⑩ 서술형: 「①구하는 것 ②식 ③계산 ④답 ⑤이유」 칸 이름을 공책에 먼저 쓰고 채워요</div></div>
  <button class="primary npgo" style="width:100%;margin-bottom:12px">✏️ 답 입력하러 가기</button>
  ${prs.map(one).join('')}
  <div class="card npchk"><h2>다 쓰고 확인해요</h2>${MARK_CHK.map(t => `<label class="npck"><input type="checkbox"> ${t}</label>`).join('')}</div>
  <div class="card"><div class="sub"><b>오늘 ${set.label} 정답 (거꾸로)</b></div><div class="npa">${ans}</div></div>
  <button class="primary npgo" style="width:100%">✏️ 답 입력하러 가기</button>`;
  wire();
  app.querySelectorAll('[data-nh]').forEach(b => b.onclick = () => { const h = $('#nh' + b.dataset.nh); h.hidden = !h.hidden; });
  app.querySelectorAll('.npgo').forEach(b => b.onclick = () => startRun('daily', set.u, set.items, set.label));
}
// 보호자 시험 출력: 프로필 없이 1단원 예시 10문제로 프린터·양면 방향 확인 (guide.html에서 연결)
function vPrintTest() {
  app.innerHTML = head() + `<h1>🖨️ 시험 출력</h1><div class="card hl"><p>프린터 확인용 예시 연습지예요(1단원 10문제). 아이 기록에는 남지 않아요.</p>
  <ul><li>앞 장들: 문제와 답 쓰는 칸 (한 면 인쇄)</li><li>마지막 장: 막히면 보는 그림 힌트를 한 장에 모두, 맨 아래 정답은 거꾸로</li></ul>
  <p class="sub">양면 인쇄가 되면 "긴 쪽으로 넘기기"를 고르세요. 단면이면 2장이 나와요.</p>
  <button class="primary" id="bPT" style="width:100%">시험 출력하기</button></div>`;
  wire();
  $('#bPT').onclick = () => printSet({ date: today(), u: 'u1', label: '시험', items: ['easy', 'easy', 'easy', 'easy', 'mid', 'mid', 'mid', 'mid', 'hard', 'hard'].map((lv, i) => ({ u: 'u1', lv, seed: 777 + i * 13 })) });
}

/* ===== 앱 업데이트 ===== */
// 새 버전 확인: 서버의 changelog.js 맨 위 버전과 지금 버전(APP_VER)을 비교. 기록·진도(localStorage)와 녹음 캐시는 건드리지 않는다.
let NEWVER = null, NEWLIST = null, SWREG = null;
try { localStorage.removeItem('m3dho-dismiss'); } catch (e) { } // 예전 영구 숨김은 쓰지 않는다(나중에 = 이번 실행만)
const latestRemote = () => fetch('changelog.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => (/v:\s*'([^']+)'/.exec(t) || [])[1] || null).catch(() => null);
function markNew(v, list) { if (list) NEWLIST = list; if (!v || v === APP_VER || NEWVER === v) return; NEWVER = v; if ((location.hash.slice(1) || 'home') === 'home' && !RUN) vHome(); } // 홈에서만 띠를 띄운다(문제 푸는 중엔 X)
async function checkUpdate() { const list = await UPD.fetchList(); markNew(list && list[0] ? list[0].v : null, list); }
if (!VIEW) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
async function doUpdate(manual) {
  try { if (SWREG) await SWREG.update(); } catch (e) { }
  const v = await latestRemote();
  if (v && v !== APP_VER) {
    toast('새 버전으로 바꾸는 중…');
    const w = SWREG && (SWREG.installing || SWREG.waiting);
    if (w && 'serviceWorker' in navigator) { try { w.postMessage('skip'); } catch (e) { } await new Promise(r => { const t = setTimeout(r, 3000); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); r(); }, { once: true }); }); }
    location.reload(); return;
  }
  if (manual) toast(v ? `최신 버전이에요 (${APP_VER})` : '인터넷이 연결되면 다시 눌러 주세요');
}
if (!VIEW && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(reg => {
  SWREG = reg;
  reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'activated' && navigator.serviceWorker.controller) checkUpdate(); }); });
}).catch(() => { }));
if (!VIEW) setTimeout(checkUpdate, 1500);
if (!VIEW) { setTimeout(fetchReviews, 2500); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') fetchReviews(); }); }
// 업데이트 직후 한 번: "v…로 업데이트됐어요 · 바뀐 점"
if (!VIEW) (() => { let last = null; try { last = localStorage.getItem('m3dho-ver'); localStorage.setItem('m3dho-ver', APP_VER); } catch (e) { }
  if (!last || last === APP_VER || typeof CHANGELOG === 'undefined') return;
  // 지난 버전 이후 아이용(kid:true) 항목만. 없으면 한 줄만. 한 버전에 한 번, 4초 뒤 사라짐
  const items = UPD.pending(CHANGELOG, last, true);
  setTimeout(() => toast(items.length ? `새 버전으로 업데이트됐어요 · ${items.map(c => c.t[0]).join(' / ')}` : '새 버전으로 업데이트됐어요', 4000), 800); })();

/* ===== 라우터 ===== */
function route() { const h = location.hash.slice(1) || 'home'; try { return routeTo(h); } finally { courseTabs(h); } }
function routeTo(h) {
  hush(); closeSheet();
  if (h === 'printtest') return vPrintTest();
  if (h.startsWith('dv/')) { window.scrollTo(0, 0); return vDadView(h.slice(3)); }
  if (!P() && !['start'].includes(h)) { if (h !== 'start') { vStart(); return; } }
  window.scrollTo(0, 0);
  if (h === 'start') return vStart();
  if (h === 'home') return vHome();
  if (/^dad[123]$/.test(h)) return vDad(+h[3] - 1);
  if (h === 'name') return vName();
  if (h === 'run') return routeRun();
  if (h.startsWith('lesson/')) return vLesson(h.split('/')[1]);
  if (h.startsWith('concept/')) return vConcept(h.split('/')[1], h.split('/')[2]);
  if (COURSE_VIEWS[h] && courseOn(P())) return COURSE_VIEWS[h]();
  if (h.startsWith('again/')) return vCourseAgain(h.split('/')[1]);
  if (h === 'map') return vMap();
  if (h === 'words') return vWords();
  if (h === 'gallery') return vGallery();
  if (h === 'draw') return vDraw();
  if (h === 'settings') return vSettings();
  if (h === 'wrap') return vWrap();
  if (h === 'noprint') return vNoPrint();
  if (h === 'promise') return vPromise();
  if (h === 'tour') return vTour(0);
  vHome();
}
// 보기 전용·시험 모드 띠
if (VIEW) { const b = document.createElement('div'); b.className = 'viewbar ' + VIEW; const at = window.parent && window.parent.ADMIN_AT ? new Date(window.parent.ADMIN_AT) : null;
  b.textContent = VIEW === 'admin' ? `👀 보기 전용 · ${at && !isNaN(at) ? `${at.getMonth() + 1}월 ${at.getDate()}일 ${at.getHours()}시 ${at.getMinutes()}분` : ''} 상태 · 저장·전송 안 함` : '🧪 시험 모드 · 기록은 이 기기 시험용에만, 시트로 안 보내요';
  document.body.prepend(b); }
route();
