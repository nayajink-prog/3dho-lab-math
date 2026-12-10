/* errlog.js v1.0 (2026-12-10) — 보호자 앱(guide.html)·관리 앱(admin.html) 오류 자동 기록.
   아이 앱(app.js reportErr)과 같은 형식으로 시트에 '오류' 줄을 보낸다. 같은 문구는 기기당 하루 최대 3번.
   메모 = "앱 버전 | 기기·브라우저 | 출처 화면 | 메시지 앞 200자" — 출처 화면 예: "보호자 앱 #records", "관리 앱 #errors"
   아이 정보(이름·점수·답)는 넣지 않는다. 보낼 방법(send)과 건너뛸 조건(skip)은 각 앱이 정한다. */
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function devName() {
    const u = navigator.userAgent || '', ios = /OS (\d+)[_.](\d+)/.exec(u), and = /Android (\d+)/.exec(u);
    const os = /iPhone|iPad|iPod/.test(u) && ios ? `iOS ${ios[1]}.${ios[2]}` : and ? `Android ${and[1]}` : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : '기타';
    const br = /KAKAOTALK/i.test(u) ? '카톡' : /SamsungBrowser/.test(u) ? '삼성' : /CriOS|Chrome\//.test(u) ? '크롬' : /FxiOS|Firefox\//.test(u) ? '파이어폭스' : /Safari\//.test(u) ? '사파리' : '기타';
    const sa = (root.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone ? ' 홈화면' : '';
    return `${os} ${br}${sa}`;
  }
  // o = { src:'보호자 앱'|'관리 앱', key:'localStorage 키', ver:()=>버전, send:async row=>{}, skip:()=>true면 안 보냄 }
  function install(o) {
    function report(msg) {
      try {
        if (o.skip && o.skip()) return;
        msg = String(msg || '알 수 없는 오류').replace(/\s+/g, ' ').slice(0, 200);
        const d = ymd(new Date()), h = hash(msg);
        let st = {}; try { st = JSON.parse(localStorage.getItem(o.key)) || {}; } catch (e) { }
        if (st.d !== d || !st.c) st = { d, c: {} };
        if ((st.c[h] || 0) >= 3) return;
        st.c[h] = (st.c[h] || 0) + 1; try { localStorage.setItem(o.key, JSON.stringify(st)); } catch (e) { }
        const ver = (o.ver && o.ver()) || 'v?', scr = `${o.src} ${(location.hash || '#home').slice(0, 30)}`;
        const row = { date: d, nick: '', kind: '오류', unit: scr, label: ver, correct: '', half: '', total: '', score: '', hints: '', mins: '', words: '', note: `${ver} | ${devName()} | ${scr} | ${msg}` };
        Promise.resolve(o.send(row)).catch(() => { });
      } catch (e) { }
    }
    root.addEventListener('error', e => report((e && e.message ? e.message : 'error') + (e && e.filename ? ` @${String(e.filename).split('/').pop()}:${e.lineno}` : '')));
    root.addEventListener('unhandledrejection', e => { const r = e && e.reason; report('Promise: ' + (r && r.message ? r.message : String(r))); });
    return report;
  }
  root.ERRLOG = { install, devName };
})(window);
