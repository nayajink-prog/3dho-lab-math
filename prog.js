/* 3Dho LAB 수학 — 진도·요약 공통 규칙 v1.0 (2026-12-10)
   아이 앱(app.js)·보호자 앱(guide.html)·아침 요약 스크립트(tools/build_summary.mjs)가 같은 함수·같은 기준을 쓴다.
   브라우저에서는 전역 PROG, Node에서는 module.exports. */
(function (root) {
  'use strict';
  const CHECK_DAYS = 4;
  const PLAN = { start: '2026-12-08', startDone: 3, goal: '2027-02-12', total: 10 }; // 12/30 차장님: 2/12까지 1~10단원(전체 단원 수는 16 그대로)
  // 주 목표(12/31 승인): 토요일까지 통과할 단원. 새 단원 시험이나 단원 확인 도전을 통과하면 '통과'(배지는 3일 뒤 복습까지)
  const GOALS = [['2027-01-02', 4], ['2027-01-09', 5], ['2027-01-16', 6], ['2027-01-23', 7], ['2027-01-30', 8], ['2027-02-06', 9], ['2027-02-12', 10]], GOAL_START = 3;
  const passedOf = states => states.filter(st => ['완료', '진단', '복습'].includes(st)).length;
  function goalOf(passed, d) { const t = GOALS.find(g => g[0] >= d) || GOALS[GOALS.length - 1], b = GOALS.filter(g => g[0] < d).pop(); return { passed, target: t[1], by: t[0], behind: Math.max(0, (b ? b[1] : GOAL_START) - passed) }; }
  const UNIT_TITLES = ['분수의 뜻과 크기 비교', '약분과 기약분수', '통분', '분모가 다른 덧셈·뺄셈', '대분수와 가분수', '소수와 분수', '약수와 배수', '분수의 곱셈', '분수의 나눗셈', '소수의 곱셈·나눗셈', '각도와 삼각형·사각형', '넓이 (직사각형·삼각형·원)', '부피와 겉넓이', '비와 비율', '비례식과 비례배분', '그래프 (띠·원그래프)'];
  // 문제 유형(gen.js의 t) → 보호자·아이가 알아듣는 이름
  const TNAME = {
    'u1.meaning': '분수로 나타내기', 'u1.same': '크기 비교(분모가 같을 때)', 'u1.unit': '크기 비교(분자가 1일 때)', 'u1.diff': '크기 비교(분모가 다를 때)',
    'u2.reduce': '약분해서 기약분수로', 'u3.fill': '분모 맞춰 분자 구하기', 'u3.lcd': '가장 작은 공통분모',
    'u4.add': '분모가 다른 덧셈', 'u4.sub': '분모가 다른 뺄셈', 'u5.toImp': '대분수를 가분수로', 'u5.toMix': '가분수를 대분수로',
    'u6.d2f': '소수를 분수로', 'u6.f2d': '분수를 소수로', 'u7.notDiv': '약수 찾기', 'u7.mul': '배수 찾기', 'u7.gcd': '최대공약수', 'u7.bus': '최소공배수 생활 문제', 'u7.lcm': '최소공배수',
    'u8.fxk': '분수 × 자연수', 'u8.kxf': '자연수 × 분수', 'u8.fxf': '분수 × 분수',
    'u9.nDivN': '나눗셈을 분수로', 'u9.fDivN': '분수 ÷ 자연수', 'u9.fDivF': '분수 ÷ 분수(분모가 같을 때)', 'u9.fDivF2': '분수 ÷ 분수',
    'u10.dxk': '소수 × 자연수', 'u10.dxd': '소수 × 소수', 'u10.dDivk': '소수 ÷ 자연수', 'u10.dDivd': '소수 ÷ 소수',
    'u11.tri': '삼각형 나머지 각', 'u11.quad': '사각형 나머지 각', 'u11.line': '직선 위의 각', 'u11.iso': '이등변삼각형 각',
    'u12.rect': '직사각형 넓이', 'u12.par': '평행사변형 넓이', 'u12.tri': '삼각형 넓이', 'u12.circle': '원 넓이', 'u12.trap': '사다리꼴 넓이',
    'u13.vol': '직육면체 부피', 'u13.cubeV': '정육면체 부피', 'u13.cubeS': '정육면체 겉넓이', 'u13.surf': '직육면체 겉넓이',
    'u14.ratio': '비로 나타내기', 'u14.rate': '비율을 소수로', 'u14.pct': '백분율',
    'u15.eq': '비례식에서 □ 구하기', 'u15.prop': '비례식 □ 구하기(곱셈)', 'u15.share': '비례배분',
    'u16.max': '띠그래프 읽기', 'u16.count': '원그래프로 수 구하기', 'u16.len': '띠그래프 길이'
  };
  const typeName = (uid, t) => TNAME[`${uid}.${t}`] || t;

  /* ---- 단원 상태(아이 앱 프로필 기준) ----
     완료(배지) · 진단(진단 통과, 빠른 점검 전) · 다지기(빠른 점검 못 넘음: 숫자는 그대로 두고 '다지는 중'으로 표시) ·
     복습(단원 확인 통과, 3일 뒤 복습 전) · 연습(오늘의 문제 중) · 시작(새 단원, 그림 설명 전) · 잠김 */
  function unitState(u) {
    if (!u) return '잠김';
    if (u.st === 'done') return u.viaDiag ? '진단' : '완료';
    if (u.st === 'review') return '복습';
    if ((u.st === 'open' || u.st === 'learn') && (u.firm || u.reopened)) return '다지기';
    if (u.st === 'learn') return '연습';
    if (u.st === 'open') return '시작';
    return '잠김';
  }
  function unitPct(u, st) {
    if (st === '완료' || st === '진단' || st === '다지기') return 100; // 다지는 중: 진행률은 깎지 않는다
    if (st === '복습') return 80;
    if (st === '연습') return Math.min(60, Math.round(((u && u.days) || 0) / CHECK_DAYS * 60));
    return 0;
  }
  const DONE = st => st === '완료' || st === '진단' || st === '다지기';
  // 아이 앱 '진도' 줄 메모: "u1:다지기100[same,diff] u2:진단100 … u4:연습45 …"
  function progMemo(UNITS, units) {
    const xs = UNITS.map(x => { const u = units[x.id], st = unitState(u); return { id: x.id, st, pct: unitPct(u, st), firm: st === '다지기' && u.firm && u.firm.types ? u.firm.types : null }; });
    const done = xs.filter(x => DONE(x.st)).length, pct = Math.round(xs.reduce((a, x) => a + x.pct, 0) / xs.length);
    // 진단으로 건너뛴 단원의 빠른 점검(통과·불합격·남음만, 점수는 넣지 않음). parseProg는 모르는 조각을 건너뛰어 예전 화면도 그대로 읽는다
    const qc = UNITS.map(x => { const u = units[x.id], q = u && u.qc; if (!u || (q && q.via === 'ud') || (!q && !u.viaDiag)) return ''; return `${x.id}=${!q ? '남음' : q.score >= 4 ? '통과' : '불합격'}`; }).filter(Boolean);
    return { done, pct, memo: xs.map(x => `${x.id}:${x.st}${x.pct}${x.firm && x.firm.length ? `[${x.firm.join(',')}]` : ''}`).join(' ') + (qc.length ? ` 점검:${qc.join(',')}` : '') };
  }
  const PROG_LABEL = { '완료': '완료', '진단': '진단 통과', '복습': '3일 뒤 복습', '연습': '연습 중', '다지기': '다지는 중', '다시': '다지는 중', '시작': '시작 전', '잠김': '대기' };
  function parseProg(note) {
    const xs = [];
    String(note || '').split(/\s+/).forEach(t => {
      const m = t.match(/^u(\d+):([^\d\[\]]+)(\d+)(?:\[([^\]]*)\])?$/); if (!m) return;
      let st = m[2], pct = Math.min(100, +m[3]);
      if (st === '다시') { st = '다지기'; pct = 100; } // 예전 앱(다시0) → 다지는 중, 숫자는 진단 통과 그대로
      xs.push({ no: +m[1], st, pct, types: m[4] ? m[4].split(',').filter(Boolean) : [] });
    });
    return xs.length ? xs.sort((a, b) => a.no - b.no) : null;
  }

  /* ---- 시트 줄 다루기 ---- */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function dKey(s) { const m = String(s || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; }
  const numOr = v => { const s = String(v == null ? '' : v).trim(); if (s === '') return null; const n = Number(s.replace(/[^\d.\-]/g, '')); return isNaN(n) ? s : n; };
  const pctOf = v => { const m = String(v == null ? '' : v).match(/(\d+(?:\.\d+)?)/); return m ? Math.round(Number(m[1])) : null; };
  const tmn = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
  const mtn = n => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
  // 받은 시각 표시값에서 시:분(오전/오후 포함)
  function hmOf(s) { const m = String(s || '').match(/(오전|오후|AM|PM)?\s*(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i); if (!m) return null; let h = +m[2]; const ap = (m[1] || m[4] || '').toUpperCase(); if ((ap === '오후' || ap === 'PM') && h < 12) h += 12; if ((ap === '오전' || ap === 'AM') && h === 12) h = 0; return mtn(h * 60 + (+m[3])); }
  const whenOf = s => { const d = dKey(s), t = hmOf(s); return d ? new Date(`${d}T${t || '00:00'}:00`) : null; };
  const PTG = { '🟩': 'pf', '🟦': 'ps', '🟨': 'pg' };
  function parsePlan(note) {
    const pl = { from: '15:00', to: '22:00', due: '21:00', blocks: [], cut: 0 };
    String(note || '').split(' | ').forEach(x => {
      let m;
      if ((m = x.match(/^하교 (\d\d:\d\d)$/))) pl.from = m[1]; else if ((m = x.match(/^잘 때 (\d\d:\d\d)$/))) pl.to = m[1]; else if ((m = x.match(/^⬜마감 (\d\d:\d\d)$/))) pl.due = m[1];
      else if ((m = x.match(/^닌텐도 (\d+)분 줄임$/))) pl.cut = +m[1]; else if ((m = x.match(/^(🟩|🟦|🟨)(.*) (\d\d:\d\d)~(\d\d:\d\d)$/))) pl.blocks.push({ c: PTG[m[1]], e: m[1], n: m[2], a: m[3], b: m[4] });
    });
    return pl.blocks.length ? pl : null;
  }
  // 최근 기록에서 빼는 종류
  const SKIP = ['연결 시험', '연습지', '개선요청', '풀이 사진', '계획', '약속체크', '🤔', '진도', '상태', '오류', '검토', '복습 날', '질문', '하루 요약'];
  const kindOf = r => String(r[3] || '').trim(), dateOf = r => dKey(r[1]) || dKey(r[0]);
  // 중복 줄 하나로: 받은 시각이 같거나, 같은 날·종류·단원·번호·점수(연습지는 같은 날·번호)
  // 중복 줄 없애기: '받은 시각'만으로 판단하면 한 번에 보낸 여러 줄(같은 초에 기록됨)이 사라진다 → 시각 + 종류 + 단원 + 번호 + 메모로 판단
  // 공부 줄(오늘의 문제 등)은 몇 초 뒤 두 번 눌러 생긴 같은 결과(날짜·종류·단원·번호·점수)도 하나로. 연습지는 날짜·번호로 하나
  function dedupe(rows) {
    const seen = new Set(), out = [];
    rows.forEach(r => {
      const k = kindOf(r), t = String(r[0] || ''), d = dateOf(r);
      const keys = [`row|${t}|${k}|${r[4]}|${r[5]}|${r[13]}`];
      if (k === '연습지') keys.push(`${d}|${k}|${r[5]}`);
      else if (!['진도', '상태', '오류', '계획', '약속체크', '🤔', '개선요청', '복습 날', '질문', '하루 요약', '서술형', '생각 문제'].includes(k)) keys.push(`${d}|${k}|${r[4]}|${r[5]}|${r[9]}`);
      if (keys.some(x => seen.has(x))) return;
      keys.forEach(x => seen.add(x)); out.push(r);
    });
    return out;
  }
  function todayOf(study, all, now) {
    const today = ymd(now), tod = all.filter(r => dateOf(r) === today), last = k => { const a = tod.filter(r => kindOf(r) === k); return a[a.length - 1]; };
    const t2 = new Date(now); t2.setDate(t2.getDate() + 1); const tmw = ymd(t2);
    const planOf = d => { const r = [...all].reverse().find(r => kindOf(r) === '계획' && dKey(r[5]) === d); return r ? parsePlan(r[13]) : null; };
    const ck = last('약속체크'), hasSheet = !!last('연습지'), daily = last('오늘의 문제'), photo = last('풀이 사진');
    const key = hasSheet || daily ? !!(daily && photo) : study.some(r => dateOf(r) === today);
    const segs = study.filter(r => dateOf(r) === today).map(r => { const e = hmOf(r[0]); if (!e) return null; const mins = Math.max(5, Math.round(Number(r[11]) || 10)); return { c: 'ps', a: mtn(Math.max(0, tmn(e) - mins)), b: e }; }).filter(Boolean);
    return { chk: ck ? { kept: Number(ck[6]) || 0, total: Number(ck[8]) || 0, note: String(ck[13] || '') } : null, plan: planOf(today), plan2: planOf(tmw), key, segs, fin: photo ? hmOf(photo[0]) : null, hmm: !!last('🤔'), rvDay: last('복습 날') ? String(last('복습 날')[5] || '').replace(/단원$/, '') : '' };
  }
  // 빠른 점검 줄 메모의 "다지는 중 · 유형, 유형"
  const firmOfNote = note => { const m = String(note || '').match(/다지는 중 · (.+)$/); return m ? m[1].split(/,\s*/).filter(Boolean) : []; };

  /* ---- 서술형·생각 문제 줄: 메모 끝 ⟦JSON⟧ = {rid,k,u,q,cols,m,a,s,auto} / 아빠 검토 reviews[{rid,marks,total,max,note,at}] ---- */
  const WRITE_KINDS = ['서술형', '생각 문제'];
  function parseWrite(note) { const m = String(note || '').match(/⟦(\{.*\})⟧\s*$/); if (!m) return null; try { return JSON.parse(m[1]); } catch (e) { return null; } }
  function writesOf(rows, reviews) {
    const rv = {}; (Array.isArray(reviews) ? reviews : []).forEach(r => { if (r && r.rid) rv[r.rid] = r; });
    const seen = new Set(), out = [];
    rows.filter(r => WRITE_KINDS.includes(kindOf(r))).forEach(r => { const w = parseWrite(r[13]); if (!w || !w.rid || seen.has(w.rid)) return; seen.add(w.rid);
      out.push({ rid: w.rid, kind: kindOf(r), date: dateOf(r), label: String(r[5] || ''), u: w.u, q: w.q, cols: w.cols || [], m: w.m || [], a: w.a || {}, s: w.s || [], auto: w.auto, review: rv[w.rid] || null, at: String(r[0] || '') }); });
    return out;
  }
  /* ---- 🙋 물어보기 줄: 종류 '질문', 메모 끝 ⟦{qid,stage,stuck,u,label,q,tried,…}⟧. 같은 qid는 마지막 줄(아빠에게 > Gemini)로 합침. 아빠 답장 = reviews[qid#qa].note ---- */
  const STUCK_NAME = { meaning: '문제 뜻', first: '첫걸음', check: '답 확인', concept: '개념' };
  function asksOf(rows, reviews) {
    const rv = {}; (Array.isArray(reviews) ? reviews : []).forEach(r => { if (r && r.rid) rv[r.rid] = r; });
    const by = {};
    rows.filter(r => kindOf(r) === '질문').forEach(r => { const a = parseWrite(r[13]); if (!a || !a.qid) return; const o = by[a.qid] || (by[a.qid] = { qid: a.qid, date: dateOf(r), at: String(r[0] || ''), unit: String(r[4] || ''), label: a.label || String(r[5] || ''), q: a.q || '', stuck: STUCK_NAME[a.stuck] || a.stuck || '', tried: a.tried || '', stage: 'gemini', ref: a });
      if (a.stage === 'dad') { o.stage = 'dad'; o.dadAt = String(r[0] || ''); } if (a.tried) o.tried = a.tried; });
    return Object.values(by).map(o => ({ ...o, reply: rv[o.qid + '#qa'] || null })).sort((x, y) => String(y.qid).localeCompare(String(x.qid)));
  }
  /* ---- 📋 오늘 할 일(겨울방학): 하루 요약 줄 ⟦{d,math,gumon,eng,engDay,focus,…}⟧ + 다른 줄(오늘의 문제·풀이 사진·집중 연습)로 요일별 칸 ----
     상태 done/part/none/rest(일요일). 보고 칸: done(하루 요약 있음) · miss(지난 날·정식 기간인데 없음) · none */
  function dayGrid(rows, monday, now, live) {
    now = now || new Date(); const today = ymd(now), days = [...Array(7)].map((_, i) => { const x = new Date(monday + 'T00:00:00'); x.setDate(x.getDate() + i); return ymd(x); });
    const by = d => rows.filter(r => dateOf(r) === d);
    return days.map((d, i) => {
      const rs = by(d), sum = (() => { const r = [...rs].reverse().find(r => kindOf(r) === '하루 요약'); return r ? parseWrite(r[13]) || {} : null; })();
      const sun = i === 6 || REST.includes(d), fut = d > today;
      const daily = rs.find(r => kindOf(r) === '오늘의 문제'), photo = rs.find(r => kindOf(r) === '풀이 사진'), focusN = rs.filter(r => kindOf(r) === '집중 연습').length;
      const math = sum ? sum.math : daily ? (photo ? 'done' : 'part') : 'none', gum = sum ? (sum.gumon >= 2 ? 'done' : sum.gumon === 1 ? 'part' : 'none') : 'none', eng = sum ? sum.eng || 'none' : 'none';
      const late = d < today || (d === today && now.getHours() >= 21);
      return { d, sun, fut, sum, math: sun ? 'rest' : fut ? '' : math, gumon: sun ? 'rest' : fut ? '' : gum, gumonN: sum ? sum.gumon : 0, eng: sun ? 'rest' : fut ? '' : eng, engDay: sum ? sum.engDay : '', focus: focusN,
        report: sun ? 'rest' : fut ? '' : sum ? 'done' : live && live(d) && late ? 'miss' : 'none', kinds: [...new Set(rs.map(kindOf))] };
    });
  }
  /* ---- 요약 만들기: 응답 {rec, glance, req} → 보호자 화면·아침 요약 공통 ---- */
  function buildSummary(j, now) {
    now = now || new Date();
    const rec = dedupe((Array.isArray(j.rec) ? j.rec.slice(1) : []).filter(r => Array.isArray(r) && r.length >= 4));
    const kind = kindOf, date = dateOf;
    const photos = rec.filter(r => kind(r) === '풀이 사진'), study = rec.filter(r => kind(r) && !SKIP.includes(kind(r)));
    const today = ymd(now), wk = new Date(now); wk.setDate(wk.getDate() - 6); const from = ymd(wk);
    const recent = study.filter(r => date(r) >= from).map(r => {
      const k = kind(r), d = date(r);
      return { date: d, kind: k, score: numOr(r[9]), total: numOr(r[8]), hints: numOr(r[10]), photo: k === '오늘의 문제' ? photos.some(p => date(p) === d) : null, t: String(r[0]) };
    }).reverse();
    // 연속 일수: 오늘(없으면 어제)부터 거꾸로 공부한 날
    const days = new Set(study.map(date)); let streak = 0; const c = new Date(now); if (!days.has(ymd(c))) c.setDate(c.getDate() - 1);
    while (days.has(ymd(c))) { streak++; c.setDate(c.getDate() - 1); }
    // 「한눈에」 16단원
    const g = Array.isArray(j.glance) ? j.glance : [], cell = (r, cI) => String((g[r - 1] || [])[cI] == null ? '' : (g[r - 1] || [])[cI]).trim();
    const units = []; for (let r = 13; r <= 28; r++) { const a = cell(r, 0); if (!a) continue; const m = a.match(/^(\d+)\s*[.)]?\s*(.*)$/); units.push({ no: m ? Number(m[1]) : r - 12, title: m && m[2] ? m[2] : a, pct: pctOf(cell(r, 6)) || 0 }); }
    const ttl = n => (units.find(u => u.no === n) || {}).title || UNIT_TITLES[n - 1] || `${n}단원`;
    const e5 = cell(5, 4), em = e5.match(/^(\d+)\s*[.)]?\s*(.*)$/);
    const cu = units.find(u => em && u.no === Number(em[1])) || units.find(u => e5 && (u.title === e5 || e5.includes(u.title) || u.title.includes(e5)));
    // 빠른 점검 줄: 단원별 가장 최근 결과(4개 이상 통과, 3개 이하 다지는 중)
    const quick = {}; rec.filter(r => kind(r) === '빠른 점검').forEach(r => { const no = UNIT_TITLES.indexOf(String(r[4] || '').trim()) + 1; if (no) quick[no] = { ok: (Number(r[6]) || 0) >= 4, types: firmOfNote(r[13]), n: Math.max(0, (Number(r[8]) || 5) - (Number(r[6]) || 0)) }; });
    let list;
    const pr = [...rec].reverse().find(r => kind(r) === '진도'), pm = pr ? parseProg(pr[13]) : null;
    if (pm) {
      // 아이 앱이 보낸 가장 최근 '진도' 줄 우선
      list = pm.map(x => ({ no: x.no, st: x.st, pct: x.pct, types: x.types.map(t => typeName('u' + x.no, t)) }));
    } else {
      // 없으면 「한눈에」 + 빠른 점검: 지금 단원 앞 단원은 진단 통과(시트는 0%로 셈), 빠른 점검 못 넘은 단원은 다지는 중
      const curNo = cu ? cu.no : 0;
      list = (units.length ? units : UNIT_TITLES.map((t, i) => ({ no: i + 1, pct: 0 }))).map(u => {
        const q = quick[u.no];
        let st = u.pct >= 100 ? '완료' : u.no === curNo ? '연습' : u.no < curNo ? '진단' : u.pct > 0 ? '연습' : '잠김';
        if (q && !q.ok && st !== '완료') st = '다지기';
        return { no: u.no, st, pct: st === '연습' ? Math.min(99, u.pct) : unitPct(null, st), types: q && !q.ok ? q.types : [] };
      });
    }
    // 다지는 중 상세: 유형(진도 줄 → 없으면 빠른 점검 메모), 틀린 수
    list.forEach(x => { if (x.st !== '다지기') return; const q = quick[x.no]; if (!x.types.length && q) x.types = q.types; x.n = q ? q.n : x.types.length || null; });
    const outUnits = list.map(x => ({ no: x.no, title: ttl(x.no), pct: x.pct, state: PROG_LABEL[x.st] || x.st, ...(x.st === '다지기' ? { firm: { types: x.types, n: x.n } } : {}) }));
    const progress = { done: list.filter(x => DONE(x.st)).length, total: list.length || 16, pct: list.length ? Math.round(list.reduce((a, x) => a + x.pct, 0) / list.length) : 0 };
    const curU = list.find(x => x.st === '연습') || list.find(x => x.st === '시작') || list.find(x => x.st === '복습') || list.find(x => x.st === '다지기');
    const firms = outUnits.filter(x => x.firm);
    const unit = curU ? { no: curU.no, title: ttl(curU.no), state: PROG_LABEL[curU.st] || curU.st } : null;
    // 힌트 많이 쓴 단원
    const hs = {}; study.forEach(r => { const u = String(r[4] || '').trim(), h = Number(r[10]); if (u && u !== '-' && u !== '전체' && h > 0) hs[u] = (hs[u] || 0) + h; });
    const weakTypes = Object.entries(hs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([unit, hints]) => ({ unit, hints }));
    // 개선요청 탭: [헤더] + 최근 10줄 → 머리글 이름으로 열을 찾는다
    const rq = Array.isArray(j.req) ? j.req : [], hd = (rq[0] || []).map(String), col = (re, d) => { const i = hd.findIndex(h => re.test(h)); return i >= 0 ? i : d; };
    const ci = { d: col(/시각|날/, 0), w: col(/작성|별명|보낸/, 1), t: col(/내용|메모|요청/, 2), s: col(/상태/, 3), v: col(/반영|버전/, 5) };
    const md = s => { const k = dKey(s); return k ? `${+k.slice(5, 7)}/${+k.slice(8)}` : String(s || ''); };
    const requests = rq.slice(1).filter(r => Array.isArray(r) && String(r[ci.t] || '').trim()).map(r => ({ date: md(r[ci.d]), who: String(r[ci.w] || ''), text: String(r[ci.t] || ''), status: String(r[ci.s] || '') || '접수', ver: String(r[ci.v] || '') })).reverse().slice(0, 10);
    const tod = recent.filter(r => r.date === today), daily = tod.find(r => r.kind === '오늘의 문제');
    const hint = !tod.length ? '오늘은 아직 공부 기록이 없어요.' : daily && !daily.photo ? '오늘 공부했어요. 풀이 사진이 아직이에요 — 저녁에 한 번만 챙겨 주세요.' : daily ? '오늘 공부와 풀이 사진 모두 끝났어요.' : '오늘 공부했어요. 오늘의 문제는 아직이에요.';
    // 이번 주 서술형: 날짜·답·5칸 체크·풀이 사진(같은 날) — 일요일 작전 회의 때 같이 봄
    const writes = writesOf(rec, j.reviews), reviewPending = writes.filter(w => !w.review).length;
    const essays = rec.filter(r => kind(r) === '서술형' && date(r) >= from).map(r => ({ date: date(r), label: String(r[5] || ''), ok: /답 맞음/.test(String(r[13] || '')), chk: Number(r[9]) || 0, stage: (String(r[13] || '').match(/(\d단계[^·]*)/) || [])[1] || '', photo: photos.some(p => date(p) === date(r)) })).reverse();
    const nr = study[study.length - 1];
    return { live: true, essays, dayRows: (() => { const k5 = new Date(now); k5.setDate(k5.getDate() - 35); const f5 = ymd(k5); // 주간 표용: dedupe(받은 시각이 같으면 버림)를 쓰지 않고 원본 줄 그대로(관리 앱과 같은 값)
      return (Array.isArray(j.rec) ? j.rec.slice(1) : []).filter(r => Array.isArray(r) && ['오늘의 문제', '풀이 사진', '하루 요약', '집중 연습'].includes(kindOf(r)) && dateOf(r) >= f5).map(r => r.map((v, i) => i === 2 ? '' : v)); })(), /* 별명 칸은 비움 */ focusWeek: (() => { const ds = new Set(rec.filter(r => kind(r) === '집중 연습' && date(r) >= from).map(r => date(r))); return { days: ds.size, sets: rec.filter(r => kind(r) === '집중 연습' && date(r) >= from).length, goal: 4 }; })(), asks: asksOf(rec, j.reviews).filter(a => a.date >= from), writes: writes.filter(w => w.date >= from).reverse(), reviewPending, today2: todayOf(study, rec, now), updated: '', nick: nr ? String(nr[2] || '') : '', progress, unit, firms, streak, recent, weakTypes, requests, hint, units: outUnits, plan: PLAN, plan10: planState(list, rec, now) };
  }
  /* ---- 10단원 계획(보호자 홈): 목표 대비·이번 주·예상·오늘 하실 일 하나 ----
     공부한 날 = 오늘의 문제·새 단원 시험·미리보기를 끝낸 날. 예상 = 남은 단원 × 한 단원에 걸린 날 ÷ 주당 공부한 날 */
  const STUDY = ['오늘의 문제', '단원 진단', '미리보기'], UNIT_DAYS = 3.5, REST = ['2027-01-01', '2027-02-06', '2027-02-08', '2027-02-09'];
  function planState(list, rec, now) {
    const d = ymd(now), end = GOALS[GOALS.length - 1][0], ten = list.filter(x => x.no <= 10), g = goalOf(passedOf(ten.map(x => x.st)), d);
    const shift = (k, n) => { const t = new Date(k + 'T12:00:00'); t.setDate(t.getDate() + n); return ymd(t); }, dow = k => new Date(k + 'T12:00:00').getDay(), off = k => !dow(k) || REST.includes(k);
    const mon = shift(d, -((dow(d) + 6) % 7)), of = ks => new Set(rec.filter(r => ks.includes(kindOf(r))).map(dateOf)), days = of(STUDY), foc = of(['집중 연습']);
    const cur = ten.find(x => ['연습', '시작', '다지기'].includes(x.st)), week = [...days].filter(x => x >= mon && x <= d).length, focus = [...foc].filter(x => x >= mon && x <= d).length;
    const per = [...days].filter(x => x > shift(d, -14) && x <= d).length / 2;
    // 지금 단원에서 며칠째인지: 오늘의 문제 번호(5-06 → 6)
    const dl = rec.filter(r => kindOf(r) === '오늘의 문제').map(r => String(r[5] || '').match(/^(\d+)-(\d+)/)).filter(m => m && cur && +m[1] === cur.no).pop(), nth = dl ? +dl[2] : 0;
    const left = Math.max(0, 10 - g.passed), need = !left ? 0 : (cur && cur.st === '연습' ? Math.max(1, CHECK_DAYS - Math.min(CHECK_DAYS, Math.round(cur.pct / 60 * CHECK_DAYS))) : UNIT_DAYS) + (left - 1) * UNIT_DAYS;
    const eta = w => { if (!left) return null; if (!w) return { word: '알 수 없음', lv: 'none' }; let k = shift(d, Math.round(need / w * 7)); REST.forEach(r => { if (r > d && r <= k) k = shift(k, 1); }); while (off(k)) k = shift(k, 1); // 쉬는 날만큼 뒤로
      const gap = Math.round((new Date(end + 'T12:00:00') - new Date(k + 'T12:00:00')) / 864e5), m = +k.slice(5, 7), day = +k.slice(8); return { at: k > '2027-03-20' ? '3월 이후' : `${m}월 ${day}일쯤`, word: gap > 7 ? '여유 있어요' : gap >= 0 ? '빠듯해요' : '목표보다 늦어요', lv: gap > 7 ? 'ok' : gap >= 0 ? 'tight' : 'late' }; };
    // 오늘 하실 일 하나(위에 있는 것 먼저)
    let todo = '';
    const last = rec.filter(r => kindOf(r) === '단원 확인' && dateOf(r) >= shift(d, -1)).pop();
    let miss = 0; for (let k = shift(d, -1); miss < 6 && k >= '2026-12-31'; k = shift(k, -1)) { if (off(k)) continue; if (days.has(k)) break; miss++; }
    if (!left) todo = '';
    else if (REST.includes(d)) todo = '쉬는 날이에요. 하실 일이 없어요.';
    else if (cur && nth >= 6) todo = `${cur.no}단원이 ${nth}일째예요. 아이 앱 「단원 지도」에서 그림 설명을 10분만 같이 봐 주세요.`;
    else if (last && (numOr(last[9]) || 0) < 8) todo = `단원 확인 도전이 ${numOr(last[9])}점이었어요(8점이면 통과). "틀린 것 하나만 설명해 줄래?" 하고 물어봐 주세요.`;
    else if (miss >= 2 && !days.has(d)) todo = `${miss}일 동안 공부 기록이 없어요. 오늘은 1번만 같이 시작해 주세요.`;
    else if (!dow(d) && focus < 4 && d > '2027-01-03') todo = `이번 주 집중 연습은 ${focus}번이었어요. 다음 주에는 4번을 약속해 주세요.`;
    return { ...g, left, cur: cur ? cur.no : null, nth, week, need: Math.min(5, [...Array(7)].filter((_, i) => !off(shift(mon, i))).length), focus, now: eta(per), five: eta(5), todo };
  }
  // 다지는 중 한 줄: "1단원 · 크기 비교(분모가 같을 때), 분수로 나타내기"
  const firmLine = f => `${f.no}단원${f.firm.types && f.firm.types.length ? ' · ' + f.firm.types.join(', ') : ''}`;

  /* ---- 아침 점검: 오류·어제 앱 사용 ---- */
  function morningCheck(j, now) {
    now = now || new Date();
    const er = dedupe((Array.isArray(j.errors) ? j.errors.slice(1) : []).filter(r => Array.isArray(r) && kindOf(r) === '오류'));
    const t24 = now.getTime() - 24 * 3600e3, recent = er.filter(r => { const w = whenOf(r[0]) || whenOf(r[1]); return w && w.getTime() >= t24; });
    const msgOf = r => { const p = String(r[13] || '').split(' | '); return (p.length >= 4 ? p.slice(3).join(' | ') : String(r[13] || '')).trim(); };
    const cnt = {}; recent.forEach(r => { const m = msgOf(r); cnt[m] = (cnt[m] || 0) + 1; });
    const y = new Date(now); y.setDate(y.getDate() - 1); const yd = ymd(y);
    const rec = (Array.isArray(j.rec) ? j.rec.slice(1) : []).filter(r => Array.isArray(r));
    const st = j.state || null;
    const opened = rec.some(r => dateOf(r) === yd && (kindOf(r) === '상태' || !SKIP.includes(kindOf(r)))) || (st && (dKey(st.date) === yd || dKey(st.at) === yd));
    const reviewPending = writesOf(rec, j.reviews).filter(w => !w.review).length;
    return { reviewPending, errors24h: recent.length, errTop: Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => m.slice(0, 60)), openedYesterday: !!opened, lastStateAt: st ? String(st.at || '') : '', lastVer: st ? String(st.ver || '') : '' };
  }

  const PROG = { dayGrid, WRITE_KINDS, parseWrite, writesOf, asksOf, STUCK_NAME, CHECK_DAYS, PLAN, GOALS, passedOf, goalOf, planState, REST, UNIT_TITLES, TNAME, typeName, unitState, unitPct, progMemo, PROG_LABEL, parseProg, ymd, dKey, numOr, pctOf, tmn, mtn, hmOf, parsePlan, PTG, SKIP, dedupe, todayOf, buildSummary, firmLine, morningCheck };
  if (typeof module !== 'undefined' && module.exports) module.exports = PROG; else root.PROG = PROG;
})(typeof window !== 'undefined' ? window : globalThis);
