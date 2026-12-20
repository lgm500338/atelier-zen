"""Fill English fields (ao, bioo, mo, yo) that some Met works were missing,
so the viewer never shows Korean text in other languages.
Usage: python3 fix_en.py <list.json> [more list.json ...]"""
import json, re, sys, os
H = re.compile('[가-힣]')
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
src = {}
def add(i, name, bio, date, med, cul):
    s = src.setdefault(str(i), {})
    for k, v in (('name', name), ('bio', bio), ('date', date), ('med', med), ('cul', cul)):
        if not s.get(k) and v and v.strip(): s[k] = v.strip()
for a in json.load(open(os.path.join(ROOT, 'more', 'met2.json'))):
    add(a['objectID'], a.get('artistDisplayName'), a.get('artistDisplayBio'), a.get('objectDate'), a.get('medium'), a.get('culture'))
for a in json.load(open(os.path.join(ROOT, 'met', 'met.json'))):
    add(a['objectID'], a.get('artistDisplayName'), a.get('artistDisplayBio'), a.get('objectDate'), a.get('medium'), a.get('culture'))
MAN = {
    '860959': {'ao': 'Unidentified artist', 'bioo': 'Korean, Joseon dynasty (1392–1910)', 'mo': 'Ink on silk', 'yo': '16th century'},
    '45434': {'ao': 'Katsushika Hokusai', 'bioo': 'Japanese, Tokyo (Edo) 1760–1849 Tokyo (Edo)', 'mo': 'Woodblock print; ink and color on paper', 'yo': 'ca. 1830–32'},
}
NAT = {'중국': 'Chinese', '일본': 'Japanese', '인도': 'Indian', '미국': 'American', '이탈리아': 'Italian', '독일': 'German',
       '프랑스': 'French', '네덜란드': 'Dutch', '네덜란드 지역': 'Netherlandish', '페루': 'Peruvian', '미얀마': 'Burmese',
       '한국': 'Korean', '영국': 'British', '스페인': 'Spanish', '플랑드르': 'Flemish', '오스트리아': 'Austrian', '스위스': 'Swiss',
       '벨기에': 'Belgian', '티베트': 'Tibetan', '네팔': 'Nepalese', '이란': 'Iranian', '튀르키예': 'Turkish', '러시아': 'Russian',
       '스웨덴': 'Swedish', '덴마크': 'Danish', '노르웨이': 'Norwegian', '보헤미아': 'Bohemian', '헝가리': 'Hungarian',
       '포르투갈': 'Portuguese', '그리스': 'Greek', '멕시코': 'Mexican', '캐나다': 'Canadian', '폴란드': 'Polish',
       '이집트': 'Egyptian', '태국': 'Thai', '캄보디아': 'Cambodian', '인도네시아': 'Indonesian', '베트남': 'Vietnamese',
       '파키스탄': 'Pakistani', '스리랑카': 'Sri Lankan', '방글라데시': 'Bangladeshi', '에콰도르': 'Ecuadorian',
       '볼리비아': 'Bolivian', '콜롬비아': 'Colombian', '아르헨티나': 'Argentine', '쿠바': 'Cuban', '아일랜드': 'Irish',
       '스코틀랜드': 'Scottish', '체코': 'Czech', '핀란드': 'Finnish', '시리아': 'Syrian', '이라크': 'Iraqi', '아프가니스탄': 'Afghan'}
left = []
for path in sys.argv[1:]:
    d = json.load(open(path)); n = 0
    for a in d:
        if a.get('col') == 'aic': continue
        s = src.get(a['id'], {}); man = MAN.get(a['id'], {})
        def put(k, v):
            global n
            if v: a[k] = v; n += 1
        if a.get('bio') and not a.get('bioo'):
            put('bioo', man.get('bioo') or s.get('bio') or s.get('cul') or NAT.get(a['bio'].split(' · ')[0].split(',')[0].strip()))
        if a.get('m') and not a.get('mo'): put('mo', man.get('mo') or s.get('med'))
        if a.get('a') and not a.get('ao') and H.search(a['a']): put('ao', man.get('ao') or s.get('name'))
        if a.get('y') and not a.get('yo') and H.search(a['y']): put('yo', man.get('yo') or s.get('date'))
        for k in ('bio', 'm', 'a', 'y'):
            if a.get(k) and H.search(a[k]) and not a.get(k + 'o'): left.append((a['id'], k, a[k]))
    json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(path, 'filled', n)
print('still Korean-only:', len(left), left[:10])

# Extra rows on a few hand-picked works: add English alongside the Korean.
EX_EN = {'족자 (전체 137.2 × 68.6 cm)': 'Hanging scroll (overall 137.2 × 68.6 cm)',
         '「후가쿠 36경」 중 한 점': 'From the series Thirty-six Views of Mount Fuji',
         '일본 에도 시대': 'Edo period, Japan', '조선 시대': 'Joseon dynasty',
         '「감자 깎는 사람」': 'The Potato Peeler', '메다 프리마베시 (1903–2000)': 'Mäda Primavesi (1903–2000)',
         '정홍래 작으로 전해짐': 'Attributed to Jeong Hong-rae'}
for path in sys.argv[1:]:
    d = json.load(open(path)); n = 0
    for a in d:
        for r in a.get('ex') or []:
            if (len(r) < 3 or not r[2]) and r[1] in EX_EN:
                if len(r) < 3: r.append(EX_EN[r[1]])
                else: r[2] = EX_EN[r[1]]
                n += 1
        if a.get('sz', '').endswith('(원래 그림 면)'): a['sz'] = '그림 면 ' + a['sz'][:-len(' (원래 그림 면)')]; n += 1
    json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(path, 'extra rows', n)
