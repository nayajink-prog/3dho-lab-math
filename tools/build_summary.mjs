#!/usr/bin/env node
// build_summary.mjs v1.0 (2026-12-10) — 관리자 응답(?admin= 결과 JSON)으로 보호자 요약(summary.json)을 만든다.
// 사용: node tools/build_summary.mjs adm.json > summary.json
//       node tools/build_summary.mjs adm.json --check   → 아침 점검용 {errors24h, errTop, openedYesterday, lastStateAt, lastVer}
// 계산 규칙은 prog.js(아이 앱·보호자 앱과 같은 함수). 코드·주소는 넣지 않는다(응답 파일만 읽음). send 필드는 만들지 않는다.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const PROG = require('../prog.js');

const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--')), check = args.includes('--check');
if (!file) { console.error('사용: node tools/build_summary.mjs adm.json [--check]'); process.exit(2); }
const j = JSON.parse(readFileSync(file, 'utf8'));
if (!j || j.ok !== true) { console.error('응답이 ok:true가 아니에요:', j && j.error); process.exit(1); }
// 기준 시각 = 서버 시각(now, 한국 시간 "2026-12-10 08:05:00"). 없으면 지금
const m = String(j.now || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})\D+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
const now = m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) : new Date();

if (check) { process.stdout.write(JSON.stringify(PROG.morningCheck(j, now), null, 1) + '\n'); process.exit(0); }

const s = PROG.buildSummary(j, now);
const out = {
  updated: `${now.getMonth() + 1}월 ${now.getDate()}일 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  nick: s.nick, reviewPending: s.reviewPending, progress: s.progress, unit: s.unit, firms: s.firms, streak: s.streak,
  recent: s.recent.map(({ t, ...r }) => r), weakTypes: s.weakTypes, requests: s.requests, hint: s.hint, units: s.units,
  plan: { start: PROG.PLAN.start, startDone: PROG.PLAN.startDone, goal: PROG.PLAN.goal, total: PROG.PLAN.total }
};
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
