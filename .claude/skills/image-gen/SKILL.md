---
name: image-gen
description: 개발실 앱(수학·영어·투자자산운용사)과 교육자료에 들어갈 그림(캐릭터 표정·포즈·소품·장면)을 Nano Banana(Gemini 이미지 모델)로 만들 때 사용. 캐릭터 일관성(기준 그림·생김새 규칙), 배경 투명·크기 맞춤, 모델 선택, 예산·검수 절차. 그림 생성·캐릭터 새 표정·아이콘·삽화 요청이 오면 먼저 읽는다.
---

# 그림 만들기 (Nano Banana) Rev1.0

> 2026-12-09 작성. 빵빵이 새 표정 작업을 시작하며 "그때그때 도구를 고르지 말고 한 방식으로 고정"하기로 함 (차장님 결정).

## 0. 한 줄 원칙
**기준 그림을 늘 함께 넣고, 시험 2장 → 확인 → 나머지 순서로 만들며, 돈 낸 원본은 지우지 않는다.**

## 1. 도구 역할 나누기
| 할 일 | 도구 |
|---|---|
| 캐릭터 새 표정·포즈·장면 | **Nano Banana (Gemini API)** — `scripts/imagegen.py` |
| 소품 겹치기(눈물·하트·밥그릇·모자), 움직임(통통·먹기) | 코드(SVG·CSS) — 무료, 가볍고 오프라인 |
| 카드 레이아웃·배경 정리·포스터 | Canva 커넥터 (보조) |
| 아이가 그린 소품 | 사진으로 받아 `imagegen.py --keep-bg` 없이 배경만 정리 |

## 2. 모델 선택 (2026-12-09 API 목록 확인)
| 용도 | 모델 |
|---|---|
| 평소 (표정·소품·여러 장) | `gemini-3.1-flash-image` (Nano Banana 2) — 기본값 |
| 캐릭터 첫 디자인, 중요한 한 장 | `gemini-3-pro-image` (Nano Banana Pro) 또는 `gemini-nano-banana-3` |
| 많이·싸게 (아이콘 수십 개) | `gemini-3.1-flash-lite-image` (Nano Banana 2 Lite) |
| 여러 장 한꺼번에, 급하지 않음 | 같은 모델 + Batch API(`batchGenerateContent`, 절반 가격) |

- **단가는 작업 전에 공식 가격 페이지에서 확인해 예산표에 적는다.** 확인 못 하면 "미확인"으로 쓰고 시험 2장의 usageMetadata로 장당 비용을 역산해 보고한다.

## 3. 캐릭터 일관성
- 기준 그림: `refs/<캐릭터>/` (빵빵이: `refs/bbangbbang/` 6장, 256×256 투명 PNG). **매번 2~3장을 `--ref`로 넣는다.**
- 프롬프트 앞부분(생김새 규칙)은 캐릭터마다 고정 문장으로 쓰고, 뒤에 표정·포즈만 바꾼다.
- 빵빵이 고정 문장:
  > These reference images show one mascot character named Bbangbbang: a round cream-white bun creature with melted chocolate on top of its head, a small green two-leaf sprout, big glossy brown eyes, pink blush cheeks, tiny arms and feet, thick dark-brown outline, soft kawaii sticker style. Draw the SAME character with identical proportions, colors, outline thickness and art style. Full body, centered, plain pure white background, no shadow, no text, no extra objects unless asked.
- 새 그림이 확정되면 `refs/`에도 넣어 다음 작업의 기준으로 쓴다.

## 4. 절차 (순서 고정)
1. **목록**: 만들 그림(파일명·표정·용도)을 표로 정리.
2. **예산표**: 장수 × 장당 단가 × 재생성 여유 1.5 × 부가세 1.1 × 안전 1.3. 이번 달 남은 예산의 70%를 넘으면 승인.
3. **시험 2장** → 차장님 확인 (기존 그림과 나란히 붙인 비교 이미지로 보여 준다).
4. **나머지 생성** → 장마다 usageMetadata 기록(`image_log.jsonl`), 실패·마음에 안 드는 건 `_raw.png` 그대로 보관.
5. **후처리**: `imagegen.py`가 흰 배경 투명화(가장자리에서 이어진 흰색만) + 여백 맞춰 정사각(기본 256px).
6. **반영**: 앱 폴더(예: `char/`)에 넣고 sw.js 캐시 버전·changelog 올림 → 커밋·push → 보고("만든 n / 비용 ₩ / 남은 할 일").

## 5. 사용법
```bash
python3 -I .claude/skills/image-gen/scripts/imagegen.py \
  --ref .claude/skills/image-gen/refs/bbangbbang/hi.png --ref .claude/skills/image-gen/refs/bbangbbang/yay.png \
  --prompt "<고정 문장> Pose and expression: ..." --out work/sorry.png
```
- 키는 코드·파일에 넣지 않는다. 클라우드 프록시가 `x-goog-api-key`를 넣어 준다(스크립트는 가짜 값 `proxy`).
- 결과 이미지·로그는 작업 폴더(스크래치)에 먼저 두고, 확정본만 앱 저장소에 커밋한다.

## 6. 하지 말 것
| 하지 말 것 | 이유 |
|---|---|
| 기준 그림 없이 글로만 캐릭터 그리기 | 매번 얼굴이 달라짐 |
| 시험 없이 수십 장 한 번에 | 화풍이 어긋나면 전부 다시 → 비용 2배 |
| `_raw.png` 원본 지우기 | 돈 낸 결과. 후처리만 다시 하면 되는 경우가 많음 |
| 402·403 오류를 다시 시도 | 402 = 선불 크레딧 소진, 403 = 지출 상한. 즉시 멈추고 보고 |
| 그림 안에 글자 넣기 | 한글이 깨지기 쉬움. 글자는 앱 화면(HTML)에서 얹는다 |

## 변경 이력
| Rev | 일자 | 내용 |
|---|---|---|
| Rev1.0 | 2026-12-09 | 최초 작성: 도구 역할, 모델 선택, 캐릭터 일관성(기준 그림·고정 문장), 절차, imagegen.py |
