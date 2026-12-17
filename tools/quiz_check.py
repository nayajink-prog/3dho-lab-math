# -*- coding: utf-8 -*-
"""문제 세트 다양성 계산기 Rev1.0 (2026-12-17, 가족 공부용) — quiz-forms 스킬 6장 점검표를 자동으로 채운다.
(회사 core-automation/tools/quiz_check.py Rev1.0을 옮겨 옴. 계산 로직 같음, 예시·유형만 공부용)

사용: python tools/quiz_check.py <문제.json>
입력 JSON: 문제 목록. 한 문제 예:
  {"id":"MATH-u3-07","type":"객관식","level":"이해","diff":"보통","answer":2,"choices":4,
   "source":"교과서 5-1 4단원 p.82","chapter":"u3","vary":{"숫자":3,"상황":2}}
  - type: 객관식·OX·빈칸·계산·순서·짝짓기·그림찾기·문장제·서술형
  - level: 기억·이해·적용·판단   diff: 쉬움·보통·어려움
  - answer: 객관식은 정답 번호(1~), OX는 "O"/"X"
  - vary(선택): 바꿀 수 있는 요소별 가짓수 → 변형 문제 수 계산
출력: 점검표(마크다운) + 문제 은행 변형 수. 외부 전송 없음, 표준 라이브러리만.
기준 수치는 자체 기준(스킬 3장) — 블룸 분류에서 나온 숫자가 아니다.
"""
import json
import math
import sys
from collections import Counter

sys.stdout.reconfigure(encoding="utf-8")


def pct(n, t):
    return f"{n}({n * 100 // t if t else 0}%)"


def main(path):
    qs = json.load(open(path, encoding="utf-8"))
    n = len(qs)
    rows = []

    def row(name, val, rule, ok):
        rows.append(f"| {name} | {val} | {rule} | {'✅' if ok else '❌'} |")

    types = Counter(q.get("type", "?") for q in qs)
    top = max(types.values()) if types else 0
    row("문제 수 / 유형 수", f"{n} / {len(types)}", "5문제↑이면 3유형↑, 한 유형 ≤40%",
        (n < 5 or len(types) >= 3) and top <= 0.4 * n)
    lv = Counter(q.get("level") for q in qs)
    row("인지 수준", " · ".join(f"{k} {pct(lv[k], n)}" for k in ("기억", "이해", "적용", "판단")),
        "기억 ≤30%, 이해+적용 ≥50%, 판단 ≥10%",
        lv["기억"] <= 0.3 * n and lv["이해"] + lv["적용"] >= 0.5 * n and lv["판단"] >= 0.1 * n)
    df = Counter(q.get("diff") for q in qs)
    target = {"쉬움": .3, "보통": .5, "어려움": .2}
    row("난이도", " · ".join(f"{k} {pct(df[k], n)}" for k in target), "3:5:2 ±15%p",
        all(abs(df[k] / n - v) <= .15 for k, v in target.items()) if n else False)
    mc = [q for q in qs if q.get("type") == "객관식"]
    pos = Counter(q.get("answer") for q in mc)
    seq = [q.get("answer") for q in mc]
    run3 = any(seq[i] == seq[i + 1] == seq[i + 2] for i in range(len(seq) - 2))
    if len(mc) >= 6:
        row("정답 위치(객관식)", " ".join(f"{k}번 {v}" for k, v in sorted(pos.items())),
            "한 번호 ≤35%, 3연속 금지", max(pos.values()) <= .35 * len(mc) and not run3)
    elif mc:
        row("정답 위치(객관식)", " ".join(f"{k}번 {v}" for k, v in sorted(pos.items())),
            "6문제 미만 → 3연속 금지만", not run3)
    ox = [q for q in qs if q.get("type") == "OX"]
    if len(ox) >= 5:
        o = sum(1 for q in ox if q.get("answer") == "O")
        row("OX 비율", f"O {o} · X {len(ox) - o}", "4:6~6:4", .4 <= o / len(ox) <= .6)
    nosrc = [q["id"] for q in qs if not q.get("source")]
    row("근거 없는 문제", ", ".join(nosrc) or "0", "0", not nosrc)
    ch = Counter(q.get("chapter") for q in qs)
    row("장별 분포", " · ".join(f"{k} {v}" for k, v in ch.items()), "한 장 ≤50%",
        max(ch.values()) <= .5 * n if n else False)

    print("| 항목 | 값 | 기준 | 통과 |\n|---|---|---|---|")
    print("\n".join(rows))
    # 문제 은행 변형 수: 보기 순서 섞기(객관식 k!) × 바꿀 요소 가짓수 곱
    total = 0
    for q in qs:
        v = math.prod((q.get("vary") or {}).values()) if q.get("vary") else 1
        if q.get("type") == "객관식":
            v *= math.factorial(q.get("choices", 4))
        total += v
    print(f"\n문제 은행 변형 가능 수(보기 섞기 × 바꿀 요소): 약 {total:,}가지")
    print("※ 단서 노출·모호한 문제는 사람이 본다 → blind-reviewer에 세트와 이 표를 같이 넘긴다.")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
