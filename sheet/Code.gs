/**
 * ⚠️ 미사용 참고 · 배포하지 않음 (12/8 결정: 기존 Apps Script는 그대로 두고, 공부 현황은 개발실이 시트를 읽어 암호화한
 *    guide-data.enc.json으로 보여 준다 → tools/enc_summary.mjs). 원본 스크립트를 바꿀 일이 생기면 그때 참고한다.
 * 3Dho LAB 수학 — 구글 시트 웹앱 (Apps Script) v2.0 초안
 * 비밀값은 코드에 넣지 않는다. 스크립트 속성(프로젝트 설정 → 스크립트 속성)에서 읽는다.
 *   KEY : 아이 앱 설정의 「비밀 코드」와 같은 값 (기록 쓰기용)
 *   PIN : 보호자 안내(guide.html) 「📊 공부 현황」을 여는 숫자
 *
 * doPost
 *   - 기존 기록(하위 호환): { key, rows:[{date,nick,kind,unit,label,correct,half,total,score,hints,mins,words,note}], state? }
 *       → 「기록」 탭에 한 줄씩. state(앱의 진도 요약)는 스크립트 속성 STATE에 저장(시트에는 안 씀)
 *   - 개선 요청: { kind:'개선요청', pin, author, text } → 「개선요청」 탭에 [받은 시각, 작성자, 내용, 상태(접수), 처리 메모, 반영 버전]
 * doGet
 *   - ?a=summary&pin=… → 공부 현황 JSON (별명 외 개인정보 없음). PIN이 틀리면 {ok:false, error:'PIN'}
 */
var REC = '기록', REQ = '개선요청';
var COLS = ['date', 'nick', 'kind', 'unit', 'label', 'correct', 'half', 'total', 'score', 'hints', 'mins', 'words', 'note'];
var HEAD = ['날짜', '별명', '종류', '단원', '번호', '혼자 맞힘', '힌트로 맞힘', '전체', '점수', '힌트', '분', '눌러 본 낱말', '메모'];

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet_(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}
function pinOk_(pin) { var p = prop_('PIN'); return !!p && String(pin || '') === p; }

function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'JSON' }); }
  if (b.kind === '개선요청') {
    if (!pinOk_(b.pin)) return json_({ ok: false, error: 'PIN' });
    var text = String(b.text || '').slice(0, 500), who = ['아빠', '엄마', '린'].indexOf(b.author) >= 0 ? b.author : '보호자';
    if (!text.trim()) return json_({ ok: false, error: 'EMPTY' });
    sheet_(REQ, ['받은 시각', '작성자', '내용', '상태', '처리 메모', '반영 버전']).appendRow([new Date(), who, text, '접수', '', '']);
    return json_({ ok: true });
  }
  // 기존 기록 (아이 앱)
  if (!prop_('KEY') || b.key !== prop_('KEY')) return json_({ ok: false, error: 'KEY' });
  var sh = sheet_(REC, HEAD);
  (b.rows || []).forEach(function (r) { sh.appendRow(COLS.map(function (c) { return r[c] === undefined ? '' : r[c]; })); });
  if (b.state) PropertiesService.getScriptProperties().setProperty('STATE', JSON.stringify(b.state).slice(0, 8000));
  return json_({ ok: true, n: (b.rows || []).length });
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.a !== 'summary') return json_({ ok: true, app: '3Dho 수학 시트', hint: '?a=summary&pin=…' });
  if (!pinOk_(p.pin)) return json_({ ok: false, error: 'PIN' });
  var tz = Session.getScriptTimeZone(), day = function (d) { return Utilities.formatDate(new Date(d), tz, 'yyyy-MM-dd'); };
  var state = {}; try { state = JSON.parse(prop_('STATE') || '{}'); } catch (err) { }
  // 최근 7일 기록 (날짜·종류·점수·힌트·풀이 사진 여부)
  var rec = [], sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(REC);
  if (sh && sh.getLastRow() > 1) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, COLS.length).getValues(), from = day(new Date(Date.now() - 6 * 864e5));
    rec = v.map(function (r) { var o = {}; COLS.forEach(function (c, i) { o[c] = r[i]; }); o.date = r[0] instanceof Date ? day(r[0]) : String(r[0]); return o; })
      .filter(function (o) { return o.date >= from; });
  }
  var photo = {}; rec.forEach(function (o) { if (o.kind === '풀이 사진') photo[o.date + '|' + o.label] = true; });
  var recent = rec.filter(function (o) { return o.kind !== '풀이 사진' && o.kind !== '연습지' && o.kind !== '연결 시험'; }).map(function (o) {
    return { date: o.date, kind: o.kind, unit: o.unit, label: o.label, correct: o.correct, half: o.half, total: o.total, score: o.score, hints: o.hints, photo: o.kind === '오늘의 문제' ? !!photo[o.date + '|' + o.label] : null };
  }).slice(-30);
  // 힌트를 많이 쓴 단원(최근 7일)
  var hint = {}; rec.forEach(function (o) { var h = Number(o.hints) || 0; if (h && o.unit) hint[o.unit] = (hint[o.unit] || 0) + h; });
  var hints = Object.keys(hint).map(function (k) { return { unit: k, hints: hint[k] }; }).sort(function (a, b) { return b.hints - a.hints; }).slice(0, 3);
  // 개선 요청 처리 현황(최근 10건)
  var reqs = [], rq = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(REQ);
  if (rq && rq.getLastRow() > 1) {
    reqs = rq.getRange(2, 1, rq.getLastRow() - 1, 6).getValues().slice(-10).reverse().map(function (r) {
      return { at: r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'M/d HH:mm') : String(r[0]), author: r[1], text: String(r[2]).slice(0, 80), status: r[3] || '접수', memo: r[4], ver: r[5] };
    });
  }
  return json_({ ok: true, nick: state.nick || '', progress: state.progress || null, unit: state.unit || null, streak: state.streak || 0, updated: state.updated || '', recent: recent, hints: hints, requests: reqs });
}
