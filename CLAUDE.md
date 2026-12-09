# 3Dho LAB 수학 — 작업 규칙

- 앱을 고쳐 버전을 올릴 때: `changelog.js` 맨 위에 한 줄 추가(날짜·버전·보호자가 알아듣는 말 1~3줄) → 앱 설정의 「📋 업데이트 내역」과 guide.html의 「🆕 최근 업데이트」·「업데이트 내역」이 같은 데이터로 함께 바뀐다. `sw.js` 캐시 버전도 같이 올린다. 기능이 바뀌면 guide.html의 「오늘 확인할 것」(그날 날짜 체크리스트)과 「사용 안내」도 같이 고친다. 버전 번호는 올리기 직전에 `git pull` 후 changelog 맨 위 번호 다음으로 쓴다(세션끼리 겹침 방지).
- 성우 음성(Gemini TTS) 작업은 `.claude/skills/gemini-tts/SKILL.md` 절차를 따른다.

- 그림(캐릭터 표정·소품·삽화) 작업은 `.claude/skills/image-gen/SKILL.md` 절차를 따른다.
