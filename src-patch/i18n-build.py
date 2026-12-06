# 다국어 번들 만들기
# 1) i18n-transform.mjs 로 한국어 문장을 번역 함수로 감싼 html을 만들고
# 2) i18n/*.txt 번역을 사전으로 묶어 <head> 맨 앞에 넣어요.
# 사용법: python3 i18n-build.py <감싼 html> <출력 index.html>
import json, sys, os, re
here = os.path.dirname(os.path.abspath(__file__))
src, dst = sys.argv[1], sys.argv[2]
keys = json.load(open(os.path.join(here, 'i18n/keys.json'), encoding='utf8'))
ko = json.load(open(os.path.join(here, 'i18n/ko.json'), encoding='utf8'))
LANGS = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'pt', 'de', 'fr', 'id']
D = {'ko': ko}
problems = []
for lang in LANGS:
    p = os.path.join(here, 'i18n', lang + '.txt')
    if not os.path.exists(p):
        if not os.environ.get('PARTIAL'): problems.append(lang + ': 파일 없음')
        continue
    d = {}
    for line in open(p, encoding='utf8').read().split('\n'):
        if not line.strip(): continue
        n, t = line.split('|', 1)
        n = int(n)
        k = keys[n].strip()
        # 자리표시자 {0}{1} 개수가 원문과 같은지 확인
        src_ph = sorted(re.findall(r'\{\d\}', ko.get(k, k) if k.startswith('@') else k))
        if sorted(re.findall(r'\{\d\}', t)) != src_ph:
            problems.append(f'{lang} #{n} 자리표시자 다름: {t}')
        d[k] = t
    missing = [i for i, k in enumerate(keys) if k.strip() not in d]
    if missing: problems.append(f'{lang}: 빠진 번호 {missing[:20]}')
    D[lang] = d
if problems:
    print('\n'.join(problems)); sys.exit(1)

html = open(src, encoding='utf8').read()
runtime = open(os.path.join(here, 'i18n-runtime.js'), encoding='utf8').read()
data = json.dumps(D, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
inject = '<script>window.__I18N=' + data + ';</script>\n    <script>\n' + runtime + '</script>\n    '
anchor = '<meta charset="UTF-8" />'
assert html.count(anchor) == 1
html = html.replace(anchor, anchor + '\n    ' + inject, 1)
open(dst, 'w', encoding='utf8').write(html)
print('ok', len(html), {k: len(v) for k, v in D.items()})
