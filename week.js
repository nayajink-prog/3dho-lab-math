/* week.js v1.0 (2026-12-14) — 「오늘 할 일」 주간 표(요일 × 과목). 관리 앱(admin.html)·보호자 앱(guide.html) 공통, 같은 모양
   칸 = prog.js dayGrid(시트 '하루 요약' 줄 + 오늘의 문제·풀이 사진·집중 연습 줄). 「보고 안 옴」은 정식 기간(1/4~2/28) 지난 날만.
   사진은 가족 단톡방(카톡)으로만 가서 여기에는 보냄 여부만. 이모지 없이 선 아이콘·채운 칸으로 표시 */
(function (root) {
  const LIVE = '2027-01-04', END = '2027-02-28', DAY = ['월', '화', '수', '목', '금', '토', '일'];
  const ST = { done: '완료', part: '일부', none: '안 함', rest: '쉬는 날', miss: '보고 안 옴', unknown: '확인 불가', '': '' };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mon = off => { const t = new Date(); t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + off * 7); return root.PROG.ymd(t); };
  const grid = (rows, off) => root.PROG.dayGrid(rows || [], mon(off || 0), new Date(), d => d >= LIVE && d <= END);
  const stats = g => ({ open: g.filter(x => !x.sun).length, full: g.filter(x => !x.sun && x.math === 'done' && x.gumon === 'done' && x.eng === 'done').length, foc: g.filter(x => x.focus > 0).length, miss: g.filter(x => x.report === 'miss').length });
  const cell = (st, txt) => `<span class="wkc ${st || 'fut'}" title="${esc(ST[st] || '')}">${st === 'done' ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>' : ''}${txt ? `<small>${esc(txt)}</small>` : ''}</span>`;
  const ROWS = [['수학', x => x.math, () => ''], ['국어 구몬', x => x.gumon, x => x.gumonN ? (x.gumonN >= 3 ? '3+' : String(x.gumonN)) : ''], ['영어', x => x.eng, x => x.engDay !== '' && x.engDay != null ? 'D' + x.engDay : ''],
    ['집중 연습', x => x.sun || x.fut ? (x.sun ? 'rest' : '') : x.focus ? 'done' : 'none', x => x.focus ? String(x.focus) : ''], ['보고', x => x.report, () => '']];
  function homeCard(rows, href) { const s = stats(grid(rows, 0)); return `<div class="panel"><h2>이번 주</h2><p style="margin:0">수학·구몬·영어 다 한 날 <b>${s.full}/${s.open}일</b> · 집중 연습 <b>${s.foc}/4</b>${s.miss ? ` · 보고 안 옴 <b>${s.miss}일</b>` : ''}</p><div><a class="btn" href="${href}">주간 표 →</a></div></div>`; }
  // el: 표를 그릴 곳. 지난 주·고른 날은 el에 기억
  function render(el, rows) {
    if (!el) return; el._off = el._off || 0;
    const g = grid(rows, el._off), s = stats(g);
    if (!el._sel || !g.some(x => x.d === el._sel)) el._sel = (g.find(x => x.d === root.PROG.ymd(new Date())) || g[0]).d;
    const sel = g.find(x => x.d === el._sel), md = d => d.slice(5).replace('-', '/');
    el.innerHTML = `<div class="panel"><h2>주간 표 <span class="muted small">${esc(md(g[0].d))} ~ ${esc(md(g[6].d))}</span></h2>
  <div class="row" style="justify-content:space-between"><button type="button" data-wk="-1">◀ 지난 주</button><span><b>이번 주 ${s.full}/${s.open}일</b> · 집중 ${s.foc}/4</span><button type="button" data-wk="1" ${el._off >= 0 ? 'disabled' : ''}>다음 주 ▶</button></div>
  <div class="wkwrap"><table class="wk"><thead><tr><th></th>${g.map((x, i) => `<th><button type="button" class="wkd${x.d === el._sel ? ' on' : ''}" data-wd="${x.d}">${DAY[i]}<small>${x.d.slice(8)}</small></button></th>`).join('')}</tr></thead>
  <tbody>${ROWS.map(([n, f, t]) => `<tr><th scope="row">${n}</th>${g.map(x => `<td><button type="button" class="wkb" data-wd="${x.d}" aria-label="${esc(n + ' ' + x.d + ' ' + (ST[f(x)] || ''))}">${cell(f(x), t(x))}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="muted small" style="margin:0">채운 칸 완료 · 아래만 채운 칸 일부 · 점선 안 함 · 빈칸 쉬는 날 · 굵은 테두리 보고 안 옴(1/4부터). 칸을 누르면 그날 내용이 아래에 나와요.</p></div>
  <div class="panel"><h2>${esc(md(sel.d))} (${DAY[g.indexOf(sel)]})</h2>${sel.sun ? '<p class="muted">쉬는 날이에요.</p>' : sel.sum ? `<div class="kv"><span>수학</span><span>${esc(ST[sel.math])}${sel.sum.label ? ' · ' + esc(sel.sum.label) : ''}${sel.sum.mathPhoto ? ' · 풀이 사진 보냄(카톡)' : ''}</span><span>국어 구몬</span><span>${sel.gumonN ? esc(sel.gumonN >= 3 ? '3장 이상' : sel.gumonN + '장') : '안 함'}${sel.sum.gumonPhoto ? ' · 사진 보냄(카톡)' : ''}</span><span>영어</span><span>${esc(ST[sel.eng])}${sel.sum.engMore ? ' · ' + esc(sel.sum.engMore) : sel.engDay !== '' && sel.engDay != null ? ' · Day ' + esc(sel.engDay) : ''}${sel.sum.engSelf ? ' · 직접 체크' : ''}</span><span>집중 연습</span><span>${sel.focus}세트</span><span>보고</span><span>보냄${sel.sum.trial ? ' (연습 기간)' : ''}</span></div>` : `<p class="muted">${sel.report === 'miss' ? '<b>보고 안 옴</b> · ' : ''}「오늘 보고」가 없어요.${sel.kinds.length ? ' 이날 기록: ' + esc(sel.kinds.join(', ')) : ''}</p>`}<p class="muted small" style="margin:0">사진은 가족 단톡방(카톡)에서 봐 주세요.</p></div>`;
    el.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { const v = +b.dataset.wk; if (v > 0 && el._off >= 0) return; el._off += v; el._sel = ''; render(el, rows); });
    el.querySelectorAll('[data-wd]').forEach(b => b.onclick = () => { el._sel = b.dataset.wd; render(el, rows); });
  }
  root.WEEK = { grid, stats, homeCard, render, LIVE, END };
})(window);
