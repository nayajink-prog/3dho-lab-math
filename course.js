/* course.js v1.0 (2026-12-31) — 아이 홈 「오늘 코스」(A안, 12/31 승인)
   할 일을 순서대로 한 줄씩 보여 주고 파란 버튼은 하나만. 무엇이 언제 뜨는지(통과 기준·문제 수·진도 규칙)는 app.js 그대로 쓰고, 여기서는 순서와 화면만 정한다.
   설정 「홈 화면」에서 예전 홈으로 되돌릴 수 있다(S.set.oldHome). COURSE_ON = false면 모두 예전 홈.
   app.js보다 먼저 읽힌다: 아래 함수들은 불릴 때 app.js의 값을 쓴다 */
const COURSE_ON = true;
const AGAIN_DAYS = 5; // 이 단원 오늘의 문제를 5일 채웠는데 아직이면(6일째부터) 그림 설명 다시 보기
const courseOn = p => COURSE_ON && !!p && !!p.diag && !S.set.oldHome;

/* ---- 오늘 한 것 기록 ---- */
function courseDay(p) { const d = today(); if (!p.course || p.course.d !== d) p.course = { d, done: {}, skip: {} }; return p.course; }
// 문제 풀이가 끝날 때(app.js finishRun): 종류별로 오늘 한 것과 통과 여부만 적는다
function courseMark(p, r, full, score, sc) {
  const k = { review: 'review', quick: 'quick', udiag: 'udiag', preview: 'lesson', check: 'check', focus: 'focus' }[r.kind], c = courseDay(p);
  if (k) c.done[k] = { u: r.u, ok: r.kind === 'check' ? score >= 8 : r.kind === 'udiag' ? full >= UD.pass : r.kind === 'preview' ? full === sc.length : full >= 4 };
  if (['daily', 'check'].includes(r.kind)) sc.forEach(x => { if (x.sc < 1 && x.t) { const m = (p.miss = p.miss || {}), o = (m[x.u] = m[x.u] || {}); o[x.t] = (o[x.t] || 0) + 1; } }); // 많이 틀린 유형(그림 설명 다시 보기에서 먼저)
}
const missTop = (p, uid) => { const o = (p.miss || {})[uid]; return o ? Object.keys(o).sort((a, b) => o[b] - o[a])[0] : null; };

/* ---- 순서 정하기 ---- */
function courseSteps(p) {
  const d = today(), c = courseDay(p), done = c.done, u = curUnit(p), o = u ? p.units[u.id] : null, firm = !!o && PROG.unitState(o) === '다지기';
  const had = p.sets && p.sets.daily && p.sets.daily.date === d ? p.sets.daily : null;
  const set = had || (done.lesson ? null : todaySet(p)); // 미리보기를 한 날은 오늘의 문제가 내일부터(원하면 「더 하고 싶을 때」에서)
  if (set && !set.extra) extraSet(p, set);
  const passed = !!(done.check && done.check.ok), later = passed || !!(had && had.done); // 오늘 몫을 끝낸 뒤 새로 열린 것은 내일 코스로(오늘 하고 싶으면 「더 하고 싶을 때」)
  const st = [], ex = [], no = id => U(id).no;
  const add = (k, rank, t, sub, btn, isDone, act, o2) => st.push({ k, rank, t, sub, btn, done: !!isDone, act, ...o2 });
  const run = (kind, uid, items, label) => () => startRun(kind, uid, items || itemsFor(p, kind, uid), label);

  // 3일 뒤 복습(오늘의 문제에 합쳐지지 않은 날만)
  const rv = dueReviews(p).filter(x => !(set && set.rv === x.id));
  if (done.review && !rv.length) add('review', 1, '3일 뒤 복습', '', '', true);
  rv.forEach(x => add('review', 1, `${x.no}단원 3일 뒤 복습`, '5문제 중 4개 맞히면 배지!', '복습 시작', false, run('review', x.id)));

  // 빠른 점검 · 새 단원 시험 · 그림 설명
  const quick = courseQuick(p), exam = udOffer(p, u) && udToday(p) < UD.perDay, lesson = !!o && o.st === 'open' && !udOffer(p, u);
  const qStep = quick && { t: `${quick.no}단원 빠른 점검`, sub: '힌트 없이 5문제. 4개 맞히면 그대로!', act: () => courseQuickRun(p, quick) };
  const eStep = exam && { t: `${u.no}단원 새 단원 시험`, sub: '10문제 중 9개 맞히면 바로 통과!', act: run('udiag', u.id, null, `${u.no}단원 시험`) };
  const lStep = lesson && { t: firm ? `${u.no}단원 그림 설명 보고 다지기` : `${u.no}단원 그림 설명`, sub: '그림 설명 + 문제 5개', act: () => go('lesson/' + u.id) };
  // 빠른 점검은 오늘의 문제를 끝낸 뒤에도 코스에 남는다(단원 확인 도전을 막 통과한 날만 내일로)
  if (done.quick) add('quick', set ? 7.5 : 2, `${no(done.quick.u)}단원 빠른 점검`, '', '', true);
  else if (qStep) passed ? ex.push(qStep) : add('quick', set ? 7.5 : 2, qStep.t, qStep.sub, '빠른 점검 시작', false, qStep.act);
  if (done.udiag) add('udiag', 3, `${no(done.udiag.u)}단원 새 단원 시험`, '', '', true);
  else if (eStep) later ? ex.push(eStep) : add('udiag', 3, eStep.t, eStep.sub, '새 단원 시험 보기', false, eStep.act);
  if (done.lesson) add('lesson', 4, `${no(done.lesson.u)}단원 그림 설명`, '', '', true);
  else if (lStep) later ? ex.push(lStep) : add('lesson', 4, lStep.t, lStep.sub, '그림 설명 보기', false, lStep.act);

  // 한 단원에 오래 머물 때
  if (done.again) add('again', 5, '그림 설명 다시 보기', '', '', true);
  else if (o && o.st === 'learn' && o.days >= AGAIN_DAYS && set && !set.done) add('again', 5, '그림 설명 다시 보기', `${u.no}단원 · 5분이면 돼요`, '그림 설명 보기', false, () => go('again/' + u.id), { skip: '그림 설명은 넘기기' });

  // 오늘의 문제(답 + 풀이 사진) → 단원 확인 도전
  if (set) {
    const n = f => set.items.filter(f).length, th = n(x => x.th), es = n(x => x.es), r5 = n(x => x.rv), calc = set.items.length - th - es - r5;
    add('daily', 6, '오늘의 문제', set.done ? '답 넣기 끝! 풀이 사진만 보내면 돼요' : `${r5 ? `복습 ${r5} · ` : ''}계산 ${calc}${th ? ` · 생각 ${th}` : ''}${es ? ` · 서술형 ${es}` : ''} → 사진 보내기`,
      set.done ? '풀이 사진 찍어 보내기' : '오늘의 문제 시작', set.done && set.photo, () => set.done ? paperPhoto() : go('today'));
  } else if (done.lesson && o && o.st === 'learn') ex.push({ t: '오늘의 문제 미리 하기', act: () => { todaySet(p); go('today'); } });
  const same = set && u && u.id === set.u && o.st === 'learn' && !firm;
  if (done.check) add('check', 7, `${no(done.check.u)}단원 확인 도전`, '', '', true, null, { end: done.check.ok ? '통과' : '내일 또' });
  else if (same && o.days + (set.done ? 0 : 1) >= CHECK_DAYS) add('check', 7, `${u.no}단원 확인 도전`, '10개 중 8개 맞히면 통과! 힌트를 연 문제는 반 개', '단원 확인 도전하기', false,
    () => o.days >= CHECK_DAYS ? startRun('check', u.id, itemsFor(p, 'check', u.id)) : toast('오늘의 문제를 먼저 끝내면 열려요'), { lock: o.days < CHECK_DAYS });

  // 집중 연습: 주 4번이 될 때까지
  if (focusOn(p)) {
    const F0 = focusSt(p), wk = weekFocus(p, d), today1 = (F0.sets[d] || 0) > 0, C = F0.cur && FOCUS_C[F0.cur], left = 4 - wk;
    const start = () => F0.cur ? focusStart(p) : go('focus'), days = weekDays(d).filter(x => x >= d && !isSun(x)).length;
    const sub = !C ? '다음 코스를 골라요' : `${F0.cur === 'circle' ? '동그라미(원)' : C.name} 문제 ${C.timed ? 10 : 5}개 · ${left > 1 && days <= left ? `이번 주 ${left}번 남았어` : `이번 주 ${['첫', '두', '세', '네'][wk] || ''} 번째`}`;
    if (today1 || wk < 4) add('focus', 8, '집중 연습', sub, C ? '집중 연습 시작' : '코스 고르기', today1, start, { skip: '집중 연습은 넘기기' });
    if (today1 || wk >= 4) ex.push({ t: C ? '집중 연습 한 세트 더' : '집중 연습 다음 코스 고르기', act: start });
  }
  // 구몬 · 영어 · 오늘 보고(방학 「오늘 할 일」 기간)
  if (tdOn()) {
    const g = gumonOf(p, d), e = engEff(p, d), rep = !!tdDay(p, d).report;
    add('gumon', 9, '국어 구몬', '2장 풀고 사진 보내기', '구몬 기록하기', done.gumon || (g.state === 'done' && g.photo), () => go('gumon'), { skip: '구몬은 넘기기', end: g.n === 1 ? '1장' : '' });
    add('eng', 10, '영어', '오늘 10분', '영어 하러 가기', e.state === 'done' || done.eng, () => go('eng'), { skip: '영어는 넘기기' });
    add('report', 11, '오늘 보고 보내기', '가족 단톡방에 오늘 한 일 보내기', '오늘 보고 보내기', rep, () => todayReport(p));
  }
  add('wrap', 12, '1분 마무리', '내일 계획 · 약속 체크 · 밥 주기', '마무리 시작', !!wrapOf(p).fed, () => keyOpen(p) ? go('wrap') : toast('수학을 끝내면 열려요'), { lock: !keyOpen(p) });

  if (set && set.extra && !set.extra.done) ex.push({ t: `추가 연습지 답 넣기 (${set.extra.label})`, act: run('extra', set.u, set.extra.items, set.extra.label) });
  const wd = p.wrong.filter(w => w.due <= d).length;
  if (wd && (!set || set.done)) ex.push({ t: `다시 볼 문제 ${wd}개`, act: () => startRun('similar', null, p.wrong.filter(w => w.due <= today()).slice(0, 5).map((w, i) => ({ u: w.u, lv: w.lv, seed: H32(p.id + 'x' + Date.now() + i), wi: w.id }))) });
  if (set && set.done) ex.push({ t: '오늘의 문제 한 번 더', act: () => startRun('similar', set.u, set.items.map(x => ({ ...x, seed: (x.seed ^ 0x51ed27) >>> 0, wi: undefined })), set.label) });

  st.sort((a, b) => a.rank - b.rank);
  if (isSun(d)) return { steps: [], extras: st.filter(x => !x.done && !x.lock && !['report', 'gumon', 'eng'].includes(x.k)).map(x => ({ t: x.t, act: x.act })).concat(ex.filter(x => !/^집중 연습 한 세트/.test(x.t) || (focusSt(p).sets[d] || 0) > 0)), set, sun: true };
  st.forEach(x => { x.skipped = !x.done && !!c.skip[x.k]; });
  return { steps: st, extras: ex, set, cur: st.findIndex(x => !x.done && !x.skipped) };
}
// 빠른 점검이 나올 단원(app.js 홈과 같은 조건: 하루 1단원, 4단원을 하는 동안은 숨김)
function courseQuick(p) {
  const q = G.UNITS.find(x => p.units[x.id].viaDiag && !p.units[x.id].qc), t = G.UNITS.some(x => p.units[x.id].qc && p.units[x.id].qc.date === today());
  const u4 = p.units.u4, hold = !!u4 && ['open', 'learn'].includes(u4.st) && PROG.unitState(u4) !== '다지기';
  return q && !t && !hold ? q : null;
}
const courseQuickRun = (p, q) => startRun('quick', q.id, uniq(['easy', 'mid', 'mid', 'hard', 'hard'].map((lv, i) => ({ u: q.id, lv, seed: H32(`${p.id}|q|${q.id}|${i}`) }))));

/* ---- 이번 주 목표 한 줄 ---- */
function courseGoal(p) {
  const g = PROG.goalOf(PROG.passedOf(G.UNITS.slice(0, 10).map(x => PROG.unitState(p.units[x.id]))), today()), u = curUnit(p);
  if (g.passed >= 10) return ['1번부터 10번 단원까지 다 끝냈어!', ''];
  const left = `남은 단원 ${10 - g.passed}개`;
  if (g.passed >= g.target) return [`이번 주 목표 끝! 10단원 중 ${g.passed}개 통과`, ''];
  return [`이번 주: ${u ? u.no : g.passed + 1}단원 끝내기`, left];
}
function courseSay(p, R) {
  if (R.sun) return '';
  const x = R.steps[R.cur], c = courseDay(p), n = R.steps.slice(0, R.cur < 0 ? R.steps.length : R.cur).filter(y => y.done).length, u = curUnit(p);
  const sk = R.steps.filter(y => y.skipped).length;
  if (!x) { const tm = courseTomorrow(p); return sk ? `수고했어! ${tm || `넘긴 ${sk}개는 내일 또 하자.`}` : `다 했어! ${tm || '내일 또 만나.'}`; }
  if (tdOn() && tdLive() && !tdDay(p, today()).report && new Date().getHours() >= REPORT_HOUR) return x.k === 'report' ? '8시가 지났어. 오늘 보고를 보내자!' : '8시가 지났어. 할 수 있는 만큼 하고 보고를 보내자.';
  if (x.k === 'again') return `${u.no}단원이 어렵지? 그림부터 다시 보자.`;
  if (x.k === 'lesson' && c.done.udiag && !c.done.udiag.ok) return '괜찮아! 그림 설명부터 같이 보자.';
  if (x.k === 'daily' && R.set.done) return '거의 다 했어. 풀이 사진만 보내자!';
  if (!n) {
    let y = addDays(today(), -1); while (isSun(y)) y = addDays(y, -1);
    const last = Object.keys(p.log).sort().filter(k => k < today()).pop();
    if (last && last < y) return '어제 쉬어도 괜찮아. 오늘은 1번부터 하면 돼.';
    if (x.k === 'daily' && u && u.id === R.set.u && !p.units[u.id].days && PROG.unitState(p.units[u.id]) !== '다지기') return `${u.no}단원 시작! 4일 풀면 단원 확인 도전이 나와.`;
    return '1번부터 차례로 하면 오늘 끝!';
  }
  return c.done.check && !c.done.check.ok && x.k === 'focus' ? '아깝다! 다음에 또 도전하면 돼. 이제 집중 연습!' : `다음은 ${x.t}`;
}

/* ---- 단원 길: 지금 단원이 끝날 때까지 남은 칸 · 도전하는 날 · 다음에 할 것 (표시만. 통과 기준·문제 수는 app.js 그대로) ---- */
const courseDate = k => `${md(k)} ${'일월화수목금토'[new Date(k + 'T00:00:00').getDay()]}요일`;
// from부터(그날 포함) 공부하는 날 n번째 날짜. 쉬는 날은 건너뛴다
function courseNth(from, n) { let k = from; for (let i = 0; i < 90; i++, k = addDays(k, 1)) if (!isSun(k) && --n <= 0) return k; return k; }
function coursePath(p, R) {
  const u = curUnit(p); if (!u || R.sun || u.no > 10) return null;
  const o = p.units[u.id], d = today(), c = courseDay(p).done, set = p.sets && p.sets.daily && p.sets.daily.date === d ? p.sets.daily : null, did = !!(set && set.done), from = did ? addDays(d, 1) : d;
  const box = (label, st) => ({ label, st });
  if (PROG.unitState(o) === '다지기') {
    const n = Math.min(1, (o.fstreak && o.fstreak.n) || 0);
    return { t: `${u.no}단원 다지기`, s: `오늘의 문제 10개 중 9개를 혼자 맞히면 성공! ${n ? '한 번만 더 하면 끝' : '2번 이어서 하면 끝'}`, b: [box('1번째', n ? 'ok' : 'now'), box('2번째', n ? 'now' : ''), box('끝!', 'goal')] };
  }
  // 오늘 코스에 남아 있을 때만 '오늘'(오늘 몫을 끝낸 뒤 열린 것은 courseSteps가 다음 공부 날로 미룬다)
  const todo = k => R.steps.some(x => x.k === k && !x.done);
  if (udOffer(p, u)) { const l = !todo('udiag'); return { t: `${u.no}단원`, s: `${l ? '다음 공부 날' : '오늘'} 새 단원 시험! 통과하면 바로 ${u.no + 1}단원`, b: [box('시험', 'now'), box(u.no < 10 ? `${u.no + 1}단원` : '끝!', 'goal')] }; }
  const n = Math.min(CHECK_DAYS, o.days), open = o.st === 'open', left = CHECK_DAYS - n;
  const b = [...Array(CHECK_DAYS)].map((_, i) => box(`${i + 1}일`, i < n ? 'ok' : i === n && !open ? 'now' : '')).concat(box('도전', left ? 'goal' : 'now goal'));
  if (open) b.unshift(box('그림', 'now'));
  // 그림 설명을 한 날의 오늘의 문제는 다음 공부 날부터
  const at = courseNth(open || (c.lesson && !did) ? addDays(d, 1) : from, Math.max(1, left) + (open && !todo('lesson') ? 1 : 0)), failed = c.check && !c.check.ok;
  const when = failed ? courseNth(addDays(d, 1), 1) : left ? at : courseNth(d, 1);
  return { t: `${u.no}단원`, s: failed ? `${courseDate(when)}에 다시 도전!` : when === d ? `${left ? '오늘의 문제를 끝내면 ' : ''}오늘 도전! 8점이면 통과` : `오늘의 문제를 매일 하면 ${courseDate(when)}에 도전!`, b };
}
function coursePathHtml(p, R) {
  const x = coursePath(p, R), g = courseGoal(p); if (!x) return `<div class="cgoal"><span>${g[0]}</span><small>${g[1]}</small></div>`;
  const nm = { ok: '끝', now: '지금', goal: '목표', 'now goal': '지금' };
  return `<section class="cpath" aria-label="단원 길"><div class="cph"><b>${g[0]}</b><small>${g[1]}</small></div>
  <ol>${x.b.map(y => `<li class="${y.st}"${y.st ? ` aria-label="${y.label} ${nm[y.st]}"` : ''}>${y.st === 'ok' ? '✓' : y.label}</li>`).join('')}</ol><p>${x.t} · ${x.s}</p></section>`;
}
// 오늘 코스를 마쳤을 때: 다음 공부 날에 할 것 한 줄
function courseTomorrow(p) {
  const d = today(), k = courseNth(addDays(d, 1), 1), u = curUnit(p); if (!u) return '';
  const o = p.units[u.id], rv = G.UNITS.find(x => p.units[x.id].st === 'review' && p.units[x.id].due <= k);
  const t = PROG.unitState(o) === '다지기' ? (o.st === 'open' ? `${u.no}단원 그림 설명` : `${u.no}단원 다지기`) : udUnit(u) && o.st === 'open' && !o.ud ? `${u.no}단원 새 단원 시험` : o.st === 'open' ? `${u.no}단원 그림 설명` : o.days >= CHECK_DAYS ? `${u.no}단원 확인 도전` : `${u.no}단원 ${o.days + 1}일째${o.days + 1 === CHECK_DAYS ? '와 확인 도전' : ''}`;
  const q = o.st === 'open' && u.no > 4 && PROG.unitState(o) !== '다지기' && G.UNITS.find(x => p.units[x.id].viaDiag && !p.units[x.id].qc); // 새 단원을 여는 날은 빠른 점검이 먼저
  return `${k === addDays(d, 1) ? '내일은' : `${k > addDays(d, 2) ? '푹 쉬고 ' : ''}${courseDate(k)}에는`} ${rv ? `${rv.no}단원 복습, ` : ''}${q ? `${q.no}단원 빠른 점검, ` : ''}${t}!`;
}

/* ---- 홈 ---- */
function vCourseHome() {
  const p = P(), R = courseSteps(p), key = keyOpen(p), N = R.steps.length, dn = R.steps.filter(x => x.done).length, end = !R.sun && R.cur < 0, cur = R.steps[R.cur];
  const ki = Math.max(0, R.steps.findIndex(x => x.k === 'daily')) + 1;
  const sub = G.UNITS.map(x => rvDLine(x, p.units[x.id])).filter(Boolean), u = curUnit(p), o = u && p.units[u.id];
  if (!coursePath(p, R) && R.set && u && u.id === R.set.u && o.st === 'learn' && PROG.unitState(o) !== '다지기' && o.days < CHECK_DAYS && !R.steps.some(x => x.k === 'check')) sub.push(`단원 확인 도전까지 오늘의 문제 ${CHECK_DAYS - o.days}일 더 (${o.days}/${CHECK_DAYS}일)`);
  G.UNITS.filter(x => PROG.unitState(p.units[x.id]) === '다지기' && !(u && x.id === u.id && coursePath(p, R))).forEach(x => sub.push(`${x.no}단원 다지는 중 · 2번 중 ${(p.units[x.id].fstreak && p.units[x.id].fstreak.n) || 0}번 성공`));
  const say = courseSay(p, R), late = cur && cur.k !== 'report' && /^8시가/.test(say); // 저녁 8시 뒤에는 보고로 바로 가는 길도 둔다
  app.innerHTML = head() + `${NEWVER && !UPD.later(NEWVER) ? UPD.cardHtml(UPD.pending(NEWLIST, APP_VER, true), H) : ''}${reviewCards(p)}${askHomeHtml(p)}
  ${p.tour ? '' : `<div class="card"><h2>처음이면 사용법부터!</h2><button class="ghost cw" data-go="tour">사용법 보기</button></div>`}
  ${p.mig && p.mig.f1229note && U(p.mig.f1229note.to) ? `<div class="card hl mignote"><p style="margin:0 0 8px;font-weight:800">${H(MIG1229_NOTE(U(p.mig.f1229note.from), U(p.mig.f1229note.to)))}</p><button class="ghost sm" id="bMigOk" style="width:100%">알겠어요</button></div>` : ''}
  ${R.sun ? `<div class="card hl cone">${charSvg('smile', 110)}<h1>오늘은 쉬는 날</h1><p>${isSunday() ? '일요일은' : '오늘은'} 안 해도 괜찮아.<br>하고 싶으면 아래에서 골라.</p></div>`
    : `<div class="csay">${charSvg(end ? 'yay' : 'smile', 48)}<p>${hx(say)}</p></div>${coursePathHtml(p, R)}
  <section class="card hl crs" aria-label="오늘 코스"><div class="ch"><h2>${end ? '오늘 끝!' : '오늘 코스'}</h2><span>${N}개 중 ${dn}개 끝</span></div><div class="cbar"><i style="width:${Math.round(dn / N * 100)}%"></i></div>
  <span class="ckey ${key ? 'on' : ''}">${key ? '오늘 닌텐도 OK' : `${ki}번을 끝내면 닌텐도가 열려요`}</span>
  ${cur ? `<button class="primary cbig" id="cGo">${cur.btn}</button>${cur.skip ? `<button class="cskip" id="cSkip">${cur.skip}</button>` : ''}${late ? '<button class="cskip" id="cRep">오늘 보고부터 보내기</button>' : ''}` : ''}
  <ol class="cst">${R.steps.map((x, i) => `<li><button type="button" class="${x.done ? 'done' : i === R.cur ? 'now' : ''}" data-cs="${i}" ${x.done ? 'disabled' : ''}><span class="n">${x.done ? x.end === '내일 또' ? '↻' : '✓' : i + 1}</span><span class="t"><b>${x.t}</b>${i === R.cur ? `<small>${x.sub}</small>` : ''}</span><span class="r">${x.done ? x.end || '끝' : i === R.cur ? '지금' : x.skipped ? '넘김' : '›'}</span></button></li>`).join('')}</ol></section>`}
  ${sub.map(t => `<p class="sub csub">${t}</p>`).join('')}
  ${R.extras.length ? `<details class="cmore"${end || R.sun ? ' open' : ''}><summary><span>더 하고 싶을 때</span><span aria-hidden="true">▾</span></summary>${R.extras.map((x, i) => `<button class="ghost" data-cx="${i}">${x.t}</button>`).join('')}</details>` : ''}`;
  wire(); nudge($('#cGo'));
  if (NEWVER) UPD.bind(app, () => doUpdate(true), NEWVER);
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#cGo', () => cur.act());
  on('#cSkip', () => { courseDay(p).skip[cur.k] = 1; save(); vHome(); });
  on('#cRep', () => todayReport(p));
  on('#bMigOk', () => { delete p.mig.f1229note; save(); vHome(); });
  app.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { const x = R.steps[+b.dataset.cs]; if (!x.done) x.act(); });
  app.querySelectorAll('[data-cx]').forEach(b => b.onclick = () => R.extras[+b.dataset.cx].act());
  app.querySelectorAll('[data-askseen]').forEach(b => b.onclick = () => { const L = askLog(p); L.seen = (L.seen || []).concat(b.dataset.askseen).slice(-80); save(); vHome(); });
  app.querySelectorAll('[data-rvseen]').forEach(b => b.onclick = () => { p.reviewSeen = (p.reviewSeen || []).concat(b.dataset.rvseen).slice(-60); save(); vHome(); });
}
// 결과 화면의 파란 버튼: 홈으로 대신 「다음: ○○」
function courseNext(p) { if (!courseOn(p)) return null; const R = courseSteps(p); return R.sun || R.cur < 0 ? null : R.steps[R.cur]; }

/* ---- 단계 화면 ---- */
function vCourseToday() {
  const p = P(), set = p.sets && p.sets.daily; if (!set || set.date !== today()) return go('home'); if (set.done) return go('home');
  const np = NP_ON(), c = courseDay(p), seen = !!c.done.seen; // 문제를 보고 왔으면 파란 버튼을 「답 넣기」로 옮긴다
  app.innerHTML = head('home') + `<h1>오늘의 문제 · ${set.label}</h1><section class="card hl"><h2>① 문제를 보고 종이에 풀어요</h2>
  ${np ? `<button class="${seen ? 'ghost' : 'primary'} cbig" id="ctNp">화면으로 보고 공책에 풀기</button>` : ''}<button class="${np || seen ? 'ghost' : 'primary cbig'} cw" id="ctPrint">연습지 뽑기</button><button class="ghost cw" id="ctMom">엄마에게 출력 부탁하기</button>
  <h2 style="margin-top:20px">② 다 풀었으면</h2><button class="${seen ? 'primary' : 'ghost'} cbig" id="ctGo">답 넣기</button></section>`;
  wire(); nudge(app.querySelector('.crs .primary, .card .primary'));
  const saw = () => { c.done.seen = { ok: true }; save(); }, n = $('#ctNp'); if (n) n.onclick = () => { saw(); go('noprint'); };
  $('#ctPrint').onclick = () => { saw(); extraSet(p, set); printSet(set); vCourseToday(); };
  $('#ctMom').onclick = () => { saw(); askMomPrint(set); vCourseToday(); };
  $('#ctGo').onclick = () => startRun('daily', set.u, set.items, set.label);
}
function vCourseGumon() {
  const p = P(), d = today(), D = tdDay(p, d), g = D.gumon = D.gumon || {}; if (!tdOn()) return go('home');
  app.innerHTML = head('home') + `<h1>국어 구몬</h1><section class="card hl"><h2>① 몇 장 했어?</h2><div class="row" role="group" aria-label="오늘 한 장 수" style="margin:0 0 18px">${[[1, '1장'], [2, '2장'], [3, '3장 이상']].map(([v, l]) => `<button class="${g.n === v ? 'primary' : 'ghost'}" data-gn="${v}" aria-pressed="${g.n === v}">${l}</button>`).join('')}</div>
  <h2>② 사진 보내기</h2><button class="primary cbig" id="cgPic" ${g.n ? '' : 'disabled'}>${g.photo ? '사진 다시 보내기' : '사진 찍어 보내기'}</button></section>
  <button class="${g.photo ? 'primary' : 'ghost'} cw" id="cgOk" ${g.n ? '' : 'disabled'}>${g.photo ? '구몬 끝!' : '사진 없이 끝내기'}</button>`;
  wire();
  app.querySelectorAll('[data-gn]').forEach(b => b.onclick = () => { g.n = +b.dataset.gn; save(); vCourseGumon(); });
  $('#cgPic').onclick = () => pickFile('image/*', f => gumonSheet(f, () => { g.photo = true; save(); closeSheet(); toast('구몬 사진 보냈어요!'); vCourseGumon(); }));
  $('#cgOk').onclick = () => { courseDay(p).done.gumon = { ok: g.n >= 2 }; save(); go('home'); };
}
// 구몬 사진은 고른 자리에서 바로 보낸다(앱을 나갔다 오면 고른 사진이 사라지기 때문)
function gumonSheet(file, onSent) {
  const url = URL.createObjectURL(file), can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  sheet(`<h2>구몬 사진 보내기</h2><p style="font-weight:800;margin:0 0 8px">카톡 가족 단톡방에 보내요</p><img src="${url}" alt="" style="width:100%;max-height:40vh;object-fit:contain;border-radius:12px">
  <button class="primary" id="gsGo" style="width:100%;margin-top:10px">사진 보내기</button><p class="sub" id="gsHelp" style="margin:8px 0 0;text-align:center" hidden>단톡방에 올라갔으면 눌러요</p><button class="primary" id="gsOk" style="width:100%;margin-top:6px" hidden>보냈어요</button>`);
  $('#gsGo').onclick = () => { if (can) navigator.share({ files: [file], text: `[3Dho 구몬] ${P().nick} ${md(today())}` }).catch(() => { }); else $('#gsHelp').textContent = '이 기기에서는 바로 못 보내요. 카톡에 사진을 직접 올린 뒤 눌러요'; $('#gsHelp').hidden = $('#gsOk').hidden = false; nudge($('#gsOk')); };
  $('#gsOk').onclick = onSent;
}
function vCourseEng() {
  const p = P(), d = today(), e = engEff(p, d), c = courseDay(p), went = !!c.done.went || e.state === 'done'; if (!tdOn()) return go('home'); // 영어 앱에 다녀왔으면 파란 버튼을 「다 했어요」로
  app.innerHTML = head('home') + `<h1>영어</h1><section class="card hl"><h2>① 영어 오늘 10분을 해요</h2><a class="${went ? 'ghost' : 'primary'} cbig" href="${ENG_URL}" id="tdEngOpen">영어 열기</a>
  <h2 style="margin-top:20px">② 다 하면 「오늘 코스로」를 눌러 돌아와요</h2><button class="${went ? 'primary' : 'ghost'} cbig" id="ceOk">다 했어요</button></section>`;
  wire(); nudge(app.querySelector('.card .primary'));
  $('#tdEngOpen').onclick = () => { c.done.went = { ok: true }; save(); };
  // 영어 앱 기록이 '일부'여도 아이가 다 했다고 하면 다음으로 간다(보고에는 영어 앱 기록대로 '일부'로 나감)
  $('#ceOk').onclick = () => { c.done.eng = { ok: true }; if (e.src !== 'auto' || e.state !== 'done') tdDay(p, d).engSelf = new Date().toISOString(); save(); go('home'); };
}
function vCourseFocus() { const p = P(); if (!focusOn(p)) return go('home'); app.innerHTML = head('home') + `<h1>집중 연습</h1>${focusCardHtml(p)}`; wire(); focusWire(p); app.querySelectorAll('[data-fc]').forEach(x => x.onclick = () => { focusSt(p).cur = x.dataset.fc; save(); focusStart(p); }); }
// 그림 설명 다시 보기: 많이 틀린 유형의 예시로. 미리보기 문제가 없어 진도에는 영향이 없다
function vCourseAgain(uid) {
  const u = U(uid), p = P(); if (!u) return go('home');
  const t = missTop(p, uid), lv = t ? lvForType(uid, t) : 'easy', ex = G.make(uid, lv, seedForType(uid, lv, t, H32(`${p.id}|again|${uid}|${today()}`)));
  app.innerHTML = head('home') + `<h1>${u.no}. ${u.title}</h1><div class="card"><p style="font-size:1.1rem;font-weight:700">${H(u.intro)}</p><p class="sub">예시: ${H(ex.q)}</p><div id="pl" class="player"></div></div><button class="primary cbig" id="caOk" hidden>다 봤어요</button>`;
  wire();
  player($('#pl'), ex.steps, { endLabel: '이해했어요 ✓', onEnd: () => { $('#caOk').hidden = false; $('#caOk').scrollIntoView({ behavior: 'smooth', block: 'center' }); nudge($('#caOk')); } });
  $('#caOk').onclick = () => { courseDay(p).done.again = { u: uid, ok: true }; save(); go('home'); };
}
function vCourseMenu() {
  const p = P();
  app.innerHTML = head('home') + `<h1>메뉴</h1>` + [['공부할 때', [['words', '낱말 사전', '모르는 말 찾기'], ['gallery', '내가 선생님', '그림으로 설명하기']]], ['가족', [['', '사진·영상 보내기', '아빠에게'], ['promise', '우리 약속·계획', ''], ['dad1', '아빠의 마음', '']]], ['앱', [['tour', '사용법', ''], ['settings', '설정', '글자 크기 · 소리']]]]
    .map(([h, l]) => `<div class="cmenu"><h2>${h}</h2>${l.map(([g, a, b]) => `<button type="button" ${g ? `data-go="${g}"` : 'id="cmPhoto"'}><span>${a}</span><small>${b} ›</small></button>`).join('')}</div>`).join('');
  wire(); $('#cmPhoto').onclick = () => { const s = p.sets && p.sets.daily; pickMedia(s && s.date === today() && !s.done ? s.label : ''); };
}
const COURSE_VIEWS = { today: vCourseToday, gumon: vCourseGumon, eng: vCourseEng, focus: vCourseFocus, menu: vCourseMenu };

// 영어를 수학 앱 안의 전체 화면 틀(iframe)로 연다(1/2 차장님 승인). 홈 화면 앱에서 영어 주소로 바로 가면 아이폰이 웹 창을 따로 띄워서다.
// 같은 주소라 틀 안에서도 기록 저장 공간이 같다. 닫을 때 영어가 오늘 끝났으면 코스 칸을 바로 채운다.
function engClose(draw = true) {
  const b = document.getElementById('engBox'); if (!b) return; b.remove(); document.documentElement.style.overflow = '';
  const p = P(), d = today(); if (!draw || !p) return;
  if (courseOn(p) && engOf(d).state === 'done') { courseDay(p).done.eng = { ok: true }; save(); if (location.hash === '#eng') return go('home'); }
  route();
}
function engOpen(url) {
  if (document.getElementById('engBox')) return; hush();
  const b = document.createElement('div'); b.id = 'engBox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', '영어');
  b.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)'; b.style.background = getComputedStyle(document.body).backgroundColor;
  b.innerHTML = '<div style="flex:none;padding:6px 12px;border-bottom:1px solid rgba(128,136,148,.35)"><button type="button" class="ghost sm" id="engBack">◀ 오늘 코스로</button></div><iframe title="영어" allow="microphone; autoplay" style="flex:1;width:100%;min-height:0;border:0;display:block"></iframe>';
  const f = b.querySelector('iframe'); b.querySelector('#engBack').onclick = () => engClose();
  f.onload = () => { try {
    const w = f.contentWindow, doc = f.contentDocument; if (w.location.href === 'about:blank') return; if (/\/3dho-lab-math\//.test(w.location.pathname)) return engClose(); // 틀 안에서 수학이 또 열리지 않게
    const s = doc.createElement('style'); s.textContent = ':root{padding-top:0!important}header{top:0!important}body::before{display:none!important}a[href*="3dho-lab-math"].back{display:none!important}'; doc.head.appendChild(s);
    doc.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && /\/3dho-lab-math\//.test(a.pathname)) { e.preventDefault(); engClose(); } }, true);
  } catch (e) { } };
  document.body.appendChild(b); document.documentElement.style.overflow = 'hidden'; f.src = url;
}
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#tdEngOpen'); if (a && !VIEW) { e.preventDefault(); engOpen(a.getAttribute('href')); } });
window.addEventListener('hashchange', () => engClose(false));
// 새 폰: 처음 화면 맨 아래에 「쓰던 기록 되살리기」(영어의 백업 화면을 그대로 쓴다)
window.addEventListener('load', () => {
  if (VIEW || typeof ENGSYNC === 'undefined') return; const draw = vStart, add = () => {
    if (document.getElementById('stRestore') || (S.profiles && S.profiles.length)) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'stRestore'; b.className = 'ghost'; b.style.cssText = 'width:100%;margin-top:14px'; b.textContent = '쓰던 기록 되살리기'; b.onclick = () => engOpen('../3dho-lab-english/write.html?from=mid#backup'); app.appendChild(b); };
  vStart = function () { const r = draw.apply(this, arguments); add(); return r; }; if (!P()) add();
  // 백업: 공부하는 동안 2분마다 바뀐 것만 보낸다(앱을 내리거나 켤 때는 sync.js가 보냄). 멈췄으면 홈 맨 위에 알린다
  setInterval(() => { if (document.visibilityState === 'visible' && !document.getElementById('engBox')) ENGSYNC.push(); }, 120000);
  const home = vHome, warn = () => {
    const c = ENGSYNC._.conf(); if (!c || !(c.st === 'ask' || c.bad || (c.since && Date.now() - c.since > 3 * 864e5)) || document.getElementById('bkWarn') || (location.hash && location.hash !== '#home')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'bkWarn'; b.className = 'ghost'; b.style.cssText = 'width:100%;margin-bottom:12px'; b.textContent = '백업이 멈췄어요. 아빠에게 보여 주세요'; b.onclick = () => engOpen('../3dho-lab-english/write.html?from=mid#backup'); const t = app.querySelector('header'); if (t) t.after(b); else app.prepend(b); };
  vHome = function () { const r = home.apply(this, arguments); warn(); return r; }; if (P()) warn();
});
// 영어 화면에서 백업을 되살리면 수학 기록도 바뀐다: 메모리에 든 예전 기록이 덮어쓰지 않게 바로 바꾸고 다시 연다
window.addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || !document.getElementById('engBox')) return; try { S = JSON.parse(e.newValue); } catch (x) { return; } location.reload(); });

// 영어 앱에 갔다가 뒤로 와서 화면이 그대로 복원되면 다시 그린다(파란 버튼이 「다 했어요」로 옮겨 가게)
window.addEventListener('pageshow', e => { if (e.persisted && courseOn(P()) && ['#eng', '#home', ''].includes(location.hash) && !RUN) route(); });
/* ---- 아래 고정 메뉴 3칸 ---- */
function courseTabs(h) {
  const p = P(), show = courseOn(p) && !RUN && !/^(run|start|name|printtest|tour|draw|dv\/|lesson\/|again\/|concept\/)/.test(h);
  let n = document.getElementById('ctab'); document.body.classList.toggle('hastab', !!show);
  if (!show) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement('nav'); n.id = 'ctab'; n.setAttribute('aria-label', '아래 메뉴'); document.body.appendChild(n); }
  const on = h === 'map' ? 'map' : ['menu', 'words', 'gallery', 'promise', 'settings', 'dad1', 'dad2', 'dad3'].includes(h) ? 'menu' : 'home';
  n.innerHTML = [['home', '오늘', '<path d="M4 11l8-7 8 7v9H4z"/>'], ['map', '단원 지도', '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>'], ['menu', '메뉴', '<path d="M4 7h16M4 12h16M4 17h16"/>']]
    .map(([k, t, i]) => `<button type="button" class="${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''} data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${t}</button>`).join('');
  n.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
}
