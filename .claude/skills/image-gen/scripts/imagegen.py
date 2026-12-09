#!/usr/bin/env python3
"""image-gen Rev1.0 — Nano Banana(Gemini 이미지) 한 장 생성 + 배경 투명 + 크기 맞춤 + 사용량 기록.
키는 코드에 넣지 않는다: 클라우드 프록시가 x-goog-api-key 헤더를 넣어 준다(가짜 값 'proxy').
사용: python3 -I imagegen.py --prompt "..." --ref a.png --ref b.png --out out.png [--model gemini-3.1-flash-image] [--size 256] [--keep-bg]
"""
import argparse, base64, json, os, sys, time, urllib.request
from io import BytesIO
from PIL import Image, ImageDraw

API = 'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent'

def b64img(p):
    """참고 그림은 흰 배경에 얹어 보낸다(투명 PNG를 검은 배경으로 읽는 경우 방지)."""
    im = Image.open(p).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    buf = BytesIO(); bg.convert('RGB').save(buf, 'PNG'); return base64.b64encode(buf.getvalue()).decode()

def remove_white_bg(im, thresh=40):
    """가장자리에서 이어진 흰 배경만 투명으로(캐릭터 윤곽선 안쪽의 흰색은 그대로)."""
    im = im.convert('RGB'); w, h = im.size; KEY = (255, 0, 255)
    pts = [(x, 0) for x in range(0, w, 8)] + [(x, h - 1) for x in range(0, w, 8)] + [(0, y) for y in range(0, h, 8)] + [(w - 1, y) for y in range(0, h, 8)]
    for p in pts:
        r, g, b = im.getpixel(p)
        if min(r, g, b) > 230: ImageDraw.floodfill(im, p, KEY, thresh=thresh)
    out = im.convert('RGBA'); px = out.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][:3] == KEY: px[x, y] = (255, 255, 255, 0)
    return out

def fit(im, size):
    bb = im.getbbox() or (0, 0, *im.size); im = im.crop(bb)
    s = size * 0.94 / max(im.size); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0)); c.paste(im, ((size - im.width) // 2, size - im.height - round(size * 0.03)), im); return c

def main():
    a = argparse.ArgumentParser()
    a.add_argument('--prompt', required=True); a.add_argument('--ref', action='append', default=[])
    a.add_argument('--out', required=True); a.add_argument('--model', default='gemini-3.1-flash-image')
    a.add_argument('--size', type=int, default=256); a.add_argument('--keep-bg', action='store_true')
    a.add_argument('--log', default='image_log.jsonl')
    o = a.parse_args()
    parts = [{'inline_data': {'mime_type': 'image/png', 'data': b64img(r)}} for r in o.ref] + [{'text': o.prompt}]
    body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '1:1'}}}
    req = urllib.request.Request(API.format(m=o.model), data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': 'proxy'})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=180) as r: d = json.load(r)
    except urllib.error.HTTPError as e:
        print('HTTP', e.code, e.read().decode()[:400]); sys.exit(2)
    um = d.get('usageMetadata', {})
    img = None
    for c in d.get('candidates', []):
        for p in c.get('content', {}).get('parts', []):
            if 'inlineData' in p: img = base64.b64decode(p['inlineData']['data'])
    rec = {'t': time.strftime('%Y-%m-%d %H:%M:%S'), 'model': o.model, 'out': o.out, 'ok': bool(img), 'sec': round(time.time() - t0, 1), 'usage': um}
    with open(o.log, 'a') as f: f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    if not img: print('이미지 없음:', json.dumps(d)[:400]); sys.exit(3)
    raw = o.out.rsplit('.', 1)[0] + '_raw.png'
    with open(raw, 'wb') as f: f.write(img)          # 원본은 지우지 않고 보관(돈 낸 결과)
    im = Image.open(BytesIO(img))
    if not o.keep_bg: im = remove_white_bg(im)
    fit(im.convert('RGBA'), o.size).save(o.out)
    print(json.dumps(rec, ensure_ascii=False))

if __name__ == '__main__': main()
