/* errnotes.js v1.2 (2026-12-10) — 오류 판정 코멘트. 관리 앱(admin.html)과 tools/build_summary.mjs가 함께 쓴다.
   아이 정보(이름·점수·답)는 넣지 않는다. 오류 문구 유형만.
   level: ok(🟢 조치 불필요) · watch(🟡 지켜보기) · act(🔴 조치 필요). 매칭 없음 = new(🔵 확인 중, 새 오류)
   같은 id(새 오류는 같은 문구)가 같은 날 3번 이상이면 한 단계 올림(ok→watch, watch→act).
   오류 줄 메모 형식(app.js reportErr): "앱 버전 | 기기·브라우저 | 화면 | 메시지" — match는 메시지 부분에 건다. */
(function (root) {
  const ERRNOTES = [
    { id: 'net-load-failed', match: /시트 전송 실패: (Load failed|Failed to fetch|NetworkError)/, level: 'ok',
      title: '기록 보내는 순간 인터넷 끊김',
      sit: '기록을 보내는 순간 인터넷이 잠깐 끊겼어요(화면 꺼짐·앱 내림 포함).',
      eff: '기록은 폰에 보관됐다가 자동으로 다시 보내져요. 빠진 기록 없음.',
      act: '없음. 하루 3번 이상 반복되면 🟡로 바뀌어요.' },
    // app.js flush()의 같은 catch에서 나오는 다른 네트워크 문구(사파리 "The network connection was lost." 등)
    { id: 'net-send-other', match: /^시트 전송 실패:/, level: 'watch',
      title: '기록 보내기 실패(다른 이유)',
      sit: '기록을 시트로 보내다가 인터넷 끊김이 아닌 다른 이유로 실패했어요.',
      eff: '기록은 폰에 남아 있고 다음에 앱을 열거나 인터넷이 다시 연결되면 또 보내요.',
      act: '같은 문구가 며칠 이어지면 시트 연결 주소·권한을 확인해요.' },
    // 보호자 앱(guide.html liveFetch)·관리 앱(fetchAdmin)이 시트에서 현황을 받다가 끊김
    { id: 'net-fetch-failed', match: /^시트 조회 실패: (Load failed|Failed to fetch|NetworkError|시간 초과)/, level: 'ok',
      title: '현황 받는 순간 인터넷 끊김',
      sit: '보호자 앱이나 관리 앱이 시트에서 현황을 받는 순간 인터넷이 끊기거나 너무 오래 걸렸어요.',
      eff: '보호자 앱은 저장된 요약을 보여 주고, 관리 앱은 다음 새로고침 때 다시 받아요. 기록은 그대로예요.',
      act: '없음. 하루 3번 이상 반복되면 🟡로 바뀌어요.' },
    { id: 'net-fetch-other', match: /^시트 조회 실패:/, level: 'watch',
      title: '현황 받기 실패(다른 이유)',
      sit: '시트가 오류를 돌려주거나(HTTP 오류) 받은 내용을 읽지 못했어요.',
      eff: '그동안 보호자 앱은 저장된 요약, 관리 앱은 이전 자료를 보여 줘요.',
      act: '같은 문구가 이어지면 Apps Script 배포·doGet 응답을 확인해요.' },
    // 관리 앱 「아이 화면 보기」: 상태 메모를 풀지 못함(형식·압축·프로필 없음) 또는 보기 화면에 상태가 비어 있음
    { id: 'child-view-restore', match: /^아이 화면 복원 실패:/, level: 'act',
      title: '아이 화면 보기 복원 실패',
      sit: '관리 앱 「아이 화면 보기」가 아이 상태를 풀지 못했어요.',
      eff: '관리 앱의 아이 화면 보기만 안 돼요. 아이 앱과 기록에는 영향 없어요.',
      act: '문구의 상태 시각·버전으로 상태 메모 형식을 확인해요.' },
    // 학습 계획 보고서(report.js): report.enc.json을 받거나 풀지 못함 → 버튼만 숨김
    { id: 'report-load', match: /^학습 계획 보고서 (받기 실패|형식 오류|해독 실패)/, level: 'watch',
      title: '학습 계획 보고서 열기 실패',
      sit: '보호자·관리 앱이 학습 계획 보고서 파일을 받거나 코드로 풀지 못했어요.',
      eff: '보고서 버튼만 숨겨져요. 공부 기록과 다른 화면에는 영향 없어요.',
      act: '「코드 불일치」면 report.enc.json을 지금 코드로 다시 만들어요. 받기 실패가 이어지면 파일이 올라갔는지 확인해요.' },
    // window error 리스너: 다른 출처 스크립트(카톡 인앱 브라우저·확장 프로그램)가 낸 오류는 내용 없이 "Script error."로만 와요
    { id: 'script-error-xorigin', match: /^Script error\.?$/i, level: 'watch',
      title: '외부 스크립트 오류(내용 숨김)',
      sit: '앱 밖의 스크립트(카톡 인앱 브라우저 등)에서 난 오류라 브라우저가 내용을 숨겼어요.',
      eff: '앱 기능과 기록에는 보통 영향이 없어요.',
      act: '같은 날 여러 번 나오거나 화면이 멈췄다는 말이 있으면 사파리·홈 화면 앱으로 열게 해요.' }
  ];
  const LV = ['ok', 'watch', 'act'], ORDER = { act: 0, new: 1, watch: 2, ok: 3 };
  const BADGE = { ok: '🟢', watch: '🟡', act: '🔴', new: '🔵' }, LNAME = { ok: '조치 불필요', watch: '지켜보기', act: '조치 필요', new: '확인 중' };
  const msgOf = r => { const p = String(r[13] || '').split(' | '); return (p.length >= 4 ? p.slice(3).join(' | ') : String(r[13] || '')).trim(); };
  const dayOf = s => { const m = String(s || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
  // "2026. 12. 10 오후 8:10:00" · "2026-12-10 20:10:00" → 정렬용 숫자
  const tsOf = s => { s = String(s || ''); const d = dayOf(s); if (!d) return 0; const m = s.match(/(오전|오후|AM|PM)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\s*$/i);
    let h = m ? +m[2] : 0; const ap = m ? (m[1] || m[5] || '').toUpperCase() : ''; if ((ap === '오후' || ap === 'PM') && h < 12) h += 12; if ((ap === '오전' || ap === 'AM') && h === 12) h = 0;
    return new Date(`${d}T${String(h).padStart(2, '0')}:${m ? m[3] : '00'}:${m && m[4] ? m[4] : '00'}`).getTime() || 0; };
  const noteOf = msg => ERRNOTES.find(n => n.match.test(msg)) || null;
  // rows: 시트 오류 줄(14칸). today: 'YYYY-MM-DD'(올림 표시에 "오늘"을 붙일 때)
  function judge(rows, today) {
    const g = {};
    (rows || []).filter(r => Array.isArray(r) && String(r[3]) === '오류').forEach(r => {
      const msg = msgOf(r), note = noteOf(msg), key = note ? note.id : 'new:' + msg, p = String(r[13] || '').split(' | ');
      const x = g[key] || (g[key] = { key, id: note ? note.id : '', note, msg, msgs: new Set(), n: 0, first: '', firstT: Infinity, last: '', lastT: -1, vers: new Set(), devs: new Set(), scrs: new Set(), srcs: new Set(), days: {} });
      const t = tsOf(r[0]) || tsOf(r[1]), d = dayOf(r[1]) || dayOf(r[0]);
      x.n++; x.msgs.add(msg); if (d) x.days[d] = (x.days[d] || 0) + 1;
      if (t <= x.firstT) { x.firstT = t; x.first = String(r[0] || ''); }
      if (t >= x.lastT) { x.lastT = t; x.last = String(r[0] || ''); x.msg = msg; }
      const v = p.length >= 4 ? p[0] : String(r[5] || ''); if (v) x.vers.add(v); if (p.length >= 4 && p[1]) x.devs.add(p[1]); if (p.length >= 4 && p[2]) x.scrs.add(p[2]); x.srcs.add(srcOf(p.length >= 4 ? p[2] : String(r[4] || '')));
    });
    return Object.values(g).map(x => {
      const [upDay, upN] = Object.entries(x.days).sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0] || ['', 0];
      let level = x.note ? x.note.level : 'new', up = null;
      if (x.note && upN >= 3 && level !== 'act') { level = LV[LV.indexOf(level) + 1]; up = { day: upDay, n: upN, text: `${upDay === today ? '오늘' : upDay.slice(5).replace('-', '/')} ${upN}번 반복돼서 올렸어요` }; }
      return { ...x, level, up, badge: BADGE[level], lname: LNAME[level] };
    }).sort((a, b) => ORDER[a.level] - ORDER[b.level] || b.lastT - a.lastT);
  }
  // 단계별 오류 줄 수
  const counts = gs => { const c = { ok: 0, watch: 0, act: 0, new: 0 }; (gs || []).forEach(x => { c[x.level] += x.n; }); return c; };
  // 출처: 화면 칸이 "보호자 앱 …"/"관리 앱 …"이면 그 앱, 아니면 아이 앱
  const srcOf = scr => /^보호자 앱/.test(scr) ? '보호자 앱' : /^관리 앱/.test(scr) ? '관리 앱' : '아이 앱';
  const API = { srcOf, ERRNOTES, judge, counts, noteOf, msgOf, dayOf, tsOf, BADGE, LNAME };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { root.ERRNOTES = ERRNOTES; root.ERRJUDGE = API; }
})(typeof window !== 'undefined' ? window : globalThis);
