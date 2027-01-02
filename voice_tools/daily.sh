#!/usr/bin/env bash
# daily.sh v1.1 — 성우 녹음 하루치 이어 만들기 (유료 1등급: gemini-3.8-flash-tts 하루 100회)
# 순서: 고정 문장(fixed_texts.json) → u1 → u2 → … → u16 (단원 안: 쉬움→보통→어려움의 문제 글·쉬운 말·힌트, 그 뒤 그림 풀이)
# 이미 voiceq/index.json에 있는 문장은 건너뛰므로 매일 같은 명령으로 이어진다. 검수에서 빠진 문장은 다음 날 다시 만든다.
# 사용: bash voice_tools/daily.sh   (클라우드: 프록시가 키를 넣어 준다. ~/.secrets/gemini_api_key.txt에는 가짜 값)
set -u
# 2027-01-02 멈춤: 일반 요청(두 배 값)·묶음 방식이라 낭비가 크다. 지금 절차는 .claude/skills/gemini-tts/SKILL.md 4절
echo "이 스크립트는 쓰지 않습니다. gemini-tts 스킬 4절의 순서대로 해 주세요."; exit 1
cd "$(dirname "$0")/.."
export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
[ -f ~/.secrets/gemini_api_key.txt ] || { mkdir -p ~/.secrets; echo proxy-injected > ~/.secrets/gemini_api_key.txt; }
LOG=voice_tools/qlast_run.log
before=$(node -e "console.log(Object.keys(require('./voiceq/index.json')).length)")
echo "== $(date '+%F %T') 시작 (voiceq ${before}개)" | tee "$LOG"

# 1) 고정 문장
node voice_tools/make_qvoice.mjs --units u1 --texts voice_tools/fixed_texts.json --any --size 8 2>&1 | tee -a "$LOG"
# 2) 단원 순서대로 (고정 문장에서 한도에 걸렸으면 건너뜀)
grep -q '하루 한도' "$LOG" || node voice_tools/make_qvoice.mjs --size 20 2>&1 | tee -a "$LOG"
# 3) 숫자 받아쓰기 검수 (gemini-3.8-flash)
node voice_tools/qverify.mjs 2>&1 | tee -a "$LOG"
# 4) 진행 상태 기록
node voice_tools/qstate.mjs 2>&1 | tee -a "$LOG"
after=$(node -e "console.log(Object.keys(require('./voiceq/index.json')).length)")
echo "== 오늘 $((after - before))개 추가 (voiceq ${after}개)" | tee -a "$LOG"
# 5) 캐시 버전 올리기 (sw.js)
if [ "$after" != "$before" ]; then
  old=$(grep -o "3dhomath-v[0-9]*" sw.js | head -1); new="3dhomath-v$(TZ=Asia/Seoul date +%Y%m%d%H%M)"
  sed -i "s/$old/$new/g" sw.js
fi
