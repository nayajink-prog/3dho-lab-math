# 성우 녹음 무료 검수 Rev1.0 (2027-01-02) — PC 안의 받아쓰기(faster-whisper)로 원문과 비교한다. 요청·비용 없음
# 쓰는 법 (저장소 루트에서, faster-whisper가 깔린 파이썬으로):
#   python voice_tools/qfree.py 300     # 검수 대기(qpending.json) 중 300개. 중간에 멈춰도 이어서 됨
#   python voice_tools/qfree.py sample  # 합격 가운데 아무거나 60개를 골라 목록으로(귀로 확인)
#   python voice_tools/qfree.py apply   # 귀로 확인한 뒤, 합격을 voiceq/index.json(앱 재생 목록)에 넣는다
# 결과: voice_tools/qfree.json { 키: [1 합격 / 0 보류, 받아쓴 글] }. 보류는 qjudge.mjs(유료)가 이어서 본다.
# 규칙: 숫자가 순서까지 똑같고, 셈하는 말·부정하는 말의 수가 같고, 한글이 거의 같을 때만 합격. 셈 기호가 글자로 남은 원문은 보류. 애매하면 보류(불합격으로 정하지 않음).
import json, os, re, subprocess, sys
from difflib import SequenceMatcher

HERE = os.path.dirname(os.path.abspath(__file__)); VQ = os.path.join(HERE, '..', 'voiceq')
UNIT = [('제곱센티미터', '제곱cm'), ('제곱미터', '제곱m'), ('센티미터', 'cm'), ('밀리미터', 'mm'), ('킬로미터', 'km'), ('킬로그램', 'kg'), ('밀리리터', 'ml'), ('퍼센트', '%'), ('미터', 'm'), ('그램', 'g'), ('리터', 'l')]
SAME = 0.85
WORDS = ['더하', '빼', '곱하', '나누', '커', '작', '안 ', '못', '않', '아니', '없']


def norm(t):
    t = t.lower().replace('²', '제곱')
    for a, b in UNIT: t = t.replace(a, b)
    t = re.sub(r'(?<=\d),(?=\d{3})', '', t)
    return re.findall(r'\d+(?:\.\d+)?', t), ''.join(re.findall(r'[가-힣a-z%]', t))


def judge(src, heard):
    if re.search(r'[-+−×÷=<>]', src) or any(src.count(w) != heard.count(w) for w in WORDS): return 0
    (n1, w1), (n2, w2) = norm(src), norm(heard)
    return int(n1 == n2 and SequenceMatcher(None, w1, w2, autojunk=False).ratio() >= SAME)


def pcm(f):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ar', '16000', '-ac', '1', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768


def main(limit):
    from faster_whisper import WhisperModel
    rd = lambda f: json.load(open(os.path.join(HERE, f), encoding='utf-8'))
    out_f = os.path.join(HERE, 'qfree.json'); out = json.load(open(out_f, encoding='utf-8')) if os.path.exists(out_f) else {}
    text, ver, bad = rd('qvoice_texts.json'), rd('qverified.json'), rd('qverify_fail.json')
    todo = [k for k in rd('qpending.json')['keys'] if k not in ver and k not in bad and k not in out and k in text and os.path.exists(os.path.join(VQ, k + '.mp3'))]
    print(f'검수 대기 {len(todo)}개 중 {min(limit, len(todo))}개', flush=True)
    m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
    save = lambda: json.dump(out, open(out_f, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
    for i, k in enumerate(todo[:limit], 1):
        try: seg, _ = m.transcribe(pcm(os.path.join(VQ, k + '.mp3')), language='ko', beam_size=1, condition_on_previous_text=False)
        except Exception as e: out[k] = [0, '못 읽음 ' + type(e).__name__]; continue
        h = ''.join(s.text for s in seg).strip(); out[k] = [judge(text[k], h), h]
        if i % 50 == 0: save(); print(i, '합격', sum(v[0] for v in out.values()), flush=True)
    save(); print(f'끝: 합격 {sum(v[0] for v in out.values())} / 본 것 {len(out)}')


def sample():
    import random
    rd = lambda f: json.load(open(os.path.join(HERE, f), encoding='utf-8')); out, text = rd('qfree.json'), rd('qvoice_texts.json'); ok = [k for k in out if out[k][0]]
    for k in random.sample(ok, min(60, len(ok))): print(f'voiceq/{k}.mp3', text[k])


def apply():
    rd = lambda f: json.load(open(f, encoding='utf-8')); idx_f, ver_f = os.path.join(VQ, 'index.json'), os.path.join(HERE, 'qverified.json')
    idx, ver, bad = rd(idx_f), rd(ver_f), rd(os.path.join(HERE, 'qverify_fail.json')); n = len(idx)
    for k, v in rd(os.path.join(HERE, 'qfree.json')).items():
        if v[0] and k not in bad and os.path.exists(os.path.join(VQ, k + '.mp3')): idx[k] = ver[k] = 1
    for f, d in ((idx_f, idx), (ver_f, ver)): json.dump(d, open(f, 'w', encoding='utf-8', newline='\n'), separators=(',', ':'))
    print(f'앱 재생 목록 {n} → {len(idx)}개. 이제 sw.js 캐시 버전을 올리고 커밋')


if __name__ == '__main__':
    if sys.argv[1:2] in (['sample'], ['apply']): globals()[sys.argv[1]](); sys.exit()
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 300)
