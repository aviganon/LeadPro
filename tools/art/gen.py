#!/usr/bin/env python3
"""Generate site art with Gemini image models on Vertex AI (project leadpro-cef15).
Adapted from the sheshbesh pipeline. Style rules: docs/STYLE.md.

usage: python3 tools/art/gen.py <out_dir> --list prompts.json
Each item: {"spec": "name=aspect@size", "prompt": "...", "isolated": bool, "world": "kids"|"studio"}
The world's base prompt is prepended; isolated items get the green-screen suffix (cut.py removes it).
Existing outputs are skipped, so re-running only fills gaps.
"""
import base64, json, subprocess, sys, time, urllib.request, urllib.error, pathlib

PROJECT = 'leadpro-cef15'
BASES = {
    'kids': ("Stylized painterly children's storybook game art, soft gouache texture, rounded friendly shapes, no outlines, "
             "bright clear Mediterranean morning light from the upper left with soft lavender shadows, materials of painted "
             "wood, paper, clay and felt. Palette: sky #8FD3FF, turquoise #2EC4B6, sun yellow #FFC93C, coral #FF6B6B, "
             "leaf green #6BCB77, plum #6C4AB6, cream #FFF6E5. Joyful and warm, for children aged 6-12, not babyish, "
             "not glossy plastic 3D, no text, no letters, no numbers, no watermark. "),
    'studio': ("Stylized painterly illustration, matte hand-painted look, no outlines, cozy evening observatory-studio mood, "
               "warm desk-lamp light from the upper left with deep navy shadows, materials of brass instruments, drafting paper, "
               "blueprint blue and glass. Palette: night navy #0F1E36, blueprint #1E4E8C, brass #D4A24C, paper #F3EAD8. "
               "Calm, focused, premium. Not cartoonish, no text, no letters, no numbers, no watermark. "),
}
ISOLATED = " Isolated on a flat uniform pure green #00ff00 background, centered, whole object visible with margin, soft contact shadow only."
PAUSE = 8

_tok = {'v': None, 't': 0}
def token():
    if _tok['v'] and time.time() - _tok['t'] < 2400: return _tok['v']
    for i in range(8):
        try:
            _tok['v'] = subprocess.check_output(['gcloud', 'auth', 'print-access-token'], text=True, stderr=subprocess.DEVNULL).strip(); _tok['t'] = time.time(); return _tok['v']
        except subprocess.CalledProcessError:
            print('  token: gcloud failed, retrying', flush=True); time.sleep(10 * (i + 1))
    raise SystemExit('no token')

def gen(prompt, aspect='1:1', size='1K', retries=12):
    model = 'gemini-3.1-flash-image'
    url = f'https://aiplatform.us.rep.googleapis.com/v1/projects/{PROJECT}/locations/us/publishers/google/models/{model}:generateContent'
    body = {'contents': [{'role': 'user', 'parts': [{'text': 'Generate an image. ' + prompt}]}],
            'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': aspect, 'imageSize': size}}}
    for i in range(retries):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT})
        try:
            with urllib.request.urlopen(req, timeout=300) as r: d = json.load(r)
        except urllib.error.URLError as e:
            if not isinstance(e, urllib.error.HTTPError): print('  network:', e, flush=True); time.sleep(10 * (i + 1)); continue
            msg = e.read().decode()[:200].replace('\n', ' '); print('  HTTP', e.code, msg, flush=True)
            if e.code in (400, 403, 404): raise SystemExit('fatal: ' + msg)
            time.sleep(min(90, 15 * (i + 1)) if e.code == 429 else 5 * (i + 1)); continue
        for p in d.get('candidates', [{}])[0].get('content', {}).get('parts', []):
            if 'inlineData' in p: return base64.b64decode(p['inlineData']['data'])
        print('  no image in response:', json.dumps(d)[:300], flush=True); time.sleep(3)
    raise SystemExit('generation failed: ' + prompt[:80])

def main():
    out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    items = json.load(open(sys.argv[3]))
    only = set(sys.argv[4:])
    for it in items:
        name, _, rest = it['spec'].partition('='); aspect, _, size = rest.partition('@')
        if only and name not in only: continue
        dest = out / f'{name}.png'
        if dest.exists(): print('skip', name); continue
        print('gen', name, aspect, size or '1K', flush=True)
        data = gen(BASES[it.get('world', 'kids')] + it['prompt'] + (ISOLATED if it.get('isolated') else ''), aspect or '1:1', size or '1K')
        dest.write_bytes(data); print('  ->', dest, len(data) // 1024, 'KB', flush=True)
        time.sleep(PAUSE)

if __name__ == '__main__': main()
