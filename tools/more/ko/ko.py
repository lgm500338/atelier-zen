import re
NAT={'French':'프랑스','Italian':'이탈리아','American':'미국','Dutch':'네덜란드','Netherlandish':'네덜란드 지역','British':'영국','Flemish':'플랑드르','German':'독일','Chinese':'중국','Japanese':'일본','Spanish':'스페인','Korean':'한국','Greek':'그리스','Indian':'인도','Swiss':'스위스','Scottish':'스코틀랜드','Mexican':'멕시코','Austrian':'오스트리아','Swedish':'스웨덴','Burmese':'미얀마','Norwegian':'노르웨이','Danish':'덴마크','Peruvian':'페루','Belgian':'벨기에','Russian':'러시아','Irish':'아일랜드','Canadian':'캐나다','Hungarian':'헝가리','Polish':'폴란드','Czech':'체코','Portuguese':'포르투갈','Finnish':'핀란드','Bohemian':'보헤미아','Tibetan':'티베트','Nepalese':'네팔','Persian':'페르시아','Iranian':'이란','Turkish':'튀르키예','Venetian':'베네치아','English':'잉글랜드','Welsh':'웨일스','Cuban':'쿠바','Brazilian':'브라질','Australian':'오스트레일리아','Argentine':'아르헨티나','Chilean':'칠레','Croatian':'크로아티아','Slovenian':'슬로베니아','Romanian':'루마니아','Catalan':'카탈루냐','Sienese':'시에나','Florentine':'피렌체'}
def nat(s):
    out=[]
    for part in re.split(r'[|,]',s or ''):
        p=part.strip()
        if not p:continue
        m=re.match(r'(\w+) American$',p)
        if m and m.group(1) in NAT: p2=NAT[m.group(1)]+'계 미국'
        elif p.startswith('born '): 
            c=p[5:].strip();p2={'England':'잉글랜드','France':'프랑스','Germany':'독일','Ireland':'아일랜드','Scotland':'스코틀랜드','Italy':'이탈리아','Canada':'캐나다','Netherlands':'네덜란드','Wales':'웨일스','Switzerland':'스위스','Sweden':'스웨덴','Norway':'노르웨이','Austria':'오스트리아','Hungary':'헝가리'}.get(c)
            p2=p2 and p2+' 출생'
        else: p2=NAT.get(p)
        if p2 is None:return None
        if p2 not in out:out.append(p2)
    return ' · '.join(out) if out else None
CULT={'Korea':'한국','China':'중국','Japan':'일본','Tibet':'티베트','Central Tibet':'티베트 중부','Nepal':'네팔','Nepal, Kathmandu Valley':'네팔 카트만두 계곡','India':'인도','Korea or possibly Japan':'한국 (일본일 가능성)','American':'미국','Italian':'이탈리아','Mexican':'멕시코'}
PER={'Joseon dynasty (1392–1910)':'조선 시대 (1392–1910)','Qing dynasty (1644–1911)':'청나라 (1644–1911)','Edo period (1615–1868)':'에도 시대 (1615–1868)','Ming dynasty (1368–1644)':'명나라 (1368–1644)','Muromachi period (1392–1573)':'무로마치 시대 (1392–1573)','Goryeo dynasty (918–1392)':'고려 시대 (918–1392)','Nanbokuchō period (1336–92)':'남북조 시대 (1336–92)','Southern Song dynasty (1127–1279)':'남송 (1127–1279)','Momoyama period (1573–1615)':'모모야마 시대 (1573–1615)','Yuan dynasty (1271–1368)':'원나라 (1271–1368)','Meiji period (1868–1912)':'메이지 시대 (1868–1912)','Northern Song dynasty (960–1127)':'북송 (960–1127)','Kamakura period (1185–1333)':'가마쿠라 시대 (1185–1333)','Malla period':'말라 왕조 시대','Early Malla period':'말라 왕조 초기','Taishō period (1912–26)':'다이쇼 시대 (1912–26)'}
ORD={'1st':1,'2nd':2,'3rd':3}
def cen(t):
    t=t.strip();m=re.fullmatch(r'(\d+)(?:st|nd|rd|th)',t);return m and m.group(1)+'세기'
def date(s):
    s=re.sub(r'\s+',' ',(s or '').strip()).rstrip('.')
    if not s:return None
    m=re.fullmatch(r'(probably|likely|possibly) (.+)',s)
    if m:
        r=date(m.group(2));return r and r+(' (추정)' if '추정' not in r else '')
    m=re.fullmatch(r'(.+?) ?\(\?\)',s)
    if m:
        r=date(m.group(1));return r and r+' (추정)'
    m=re.fullmatch(r'(early|mid|late)[- ](\d{3})0s',s)
    if m:return m.group(2)+'0년대 '+{'early':'초','mid':'중반','late':'후반'}[m.group(1)]
    m=re.fullmatch(r'(after|shortly after|before|begun) (\d{3,4})',s)
    if m:return m.group(2)+{'after':'년 이후','shortly after':'년 직후','before':'년 이전','begun':'년 시작'}[m.group(1)]
    m=re.fullmatch(r'(late|early|mid)[- ](\d+(?:st|nd|rd|th))[–-](early|mid|late)[- ](\d+(?:st|nd|rd|th)) century',s)
    if m:
        q={'early':' 초','mid':' 중엽','late':' 후반'};return cen(m.group(2))+q[m.group(1)]+' – '+cen(m.group(4))+q[m.group(3)]
    m=re.fullmatch(r'(\d+(?:st|nd|rd|th)) or (\d+(?:st|nd|rd|th)) century',s)
    if m:return cen(m.group(1))+' 또는 '+cen(m.group(2))
    m=re.fullmatch(r'(\d{3,4})s[–-](\d{3,4})s',s)
    if m:return m.group(1)+'–'+m.group(2)+'년대'
    if re.fullmatch(r'\d{3,4}(–\d{1,4})?',s):return s
    m=re.fullmatch(r'(?:ca\.|ca) (\d{3,4}(?:–\d{1,4})?)',s)
    if m:return m.group(1)+'년경'
    m=re.fullmatch(r'(\d{3,4}(?:–\d{1,4})?)\?',s)
    if m:return m.group(1)+' (추정)'
    m=re.fullmatch(r'(?:ca\. )?(\d{3,4}) or (\d{3,4})',s)
    if m:return m.group(1)+' 또는 '+m.group(2)+('년경' if s.startswith('ca') else '')
    m=re.fullmatch(r'(\d{3,4}); (?:reworked|retouched|repainted|completed) (?:by |in )?(\d{3,4})',s)
    if m:return m.group(1)+' ('+m.group(2)+'년 수정)'
    m=re.fullmatch(r'(early|mid|late|first half of the|second half of the|first quarter of the|last quarter of the)?-? ?(\d+(?:st|nd|rd|th))(?:–(\d+(?:st|nd|rd|th)))? century',s,re.I)
    if m:
        q={'early':' 초','mid':' 중엽','late':' 후반','first half of the':' 전반','second half of the':' 후반','first quarter of the':' 1/4분기','last quarter of the':' 4/4분기'}.get((m.group(1) or '').lower(),'')
        c=cen(m.group(2))+(('–'+cen(m.group(3))) if m.group(3) else '')
        return c+q
    m=re.fullmatch(r'dated (\d{3,4})',s,re.I)
    if m:return m.group(1)
    m=re.fullmatch(r'(\d{3,4})s',s)
    if m:return m.group(1)+'년대'
    return None
def dims(s):
    s=(s or '').replace('\n',' ')
    m=re.search(r'\(([\d.]+ ?[x×] ?[\d.]+(?: ?[x×] ?[\d.]+)?) ?cm\)',s)
    if not m:return None
    pre=s[:m.start()]
    lab=''
    mm=re.match(r'\s*(Image|Painting|Overall|Picture|Painted surface|Panel|Sheet)[^:]*:',pre,re.I)
    if mm:lab={'image':'그림 ','painting':'그림 ','picture':'그림 ','painted surface':'그림 면 ','panel':'판 ','overall':'전체 ','sheet':'종이 '}[mm.group(1).lower()]
    return lab+re.sub(r' ?[x×] ?',' × ',m.group(1))+' cm'
# medium
FMT={'hanging scroll':'족자','album leaf':'화첩 한 면','pair of hanging scrolls':'족자 한 쌍','framed painting':'액자 그림','two-panel folding screen':'2폭 병풍','pair of six-panel folding screens':'6폭 병풍 한 쌍','pair of six-panel screens':'6폭 병풍 한 쌍','six-panel folding screen':'6폭 병풍','eight-panel folding screen':'8폭 병풍','ten-panel folding screen':'10폭 병풍','album of twelve leaves':'열두 면 화첩','album of eight leaves':'여덟 면 화첩','folding screen':'병풍'}
MAT={'oil':'유채','tempera':'템페라','gold':'금','gold leaf':'금박','gold ground':'금 바탕','ink':'먹','color':'채색','silver':'은','opaque watercolor':'불투명 수채','watercolor':'수채','distemper':'디스템퍼','fresco':'프레스코','oil and gold':'유채와 금','white metal':'백색 금속','pastel':'파스텔','gouache':'구아슈','graphite':'흑연','encaustic':'납화','acrylic':'아크릴'}
SUP={'canvas':'캔버스','wood':'나무판','panel':'패널','oak':'참나무판','oak panel':'참나무판','beech':'너도밤나무판','linden':'피나무판','linden panel':'피나무판','poplar':'포플러판','walnut':'호두나무판','pine':'소나무판','spruce':'가문비나무판','copper':'동판','paper':'종이','silk':'비단','cloth':'천','cotton':'면','hemp':'삼베','ramie':'모시','hemp or ramie':'삼베 또는 모시','slate paper':'석판지','cardboard':'판지','academy board':'아카데미 보드','board':'보드','paperboard':'판지','tin':'주석판','ivory':'상아','vellum':'양피지','parchment':'양피지','mahogany':'마호가니판','marble':'대리석','slate':'석판','zinc':'아연판','gold leaf on paper':'종이 위 금박','mulberry paper':'닥종이','fabric':'직물','millboard':'밀보드','masonite':'메이소나이트'}
def mats(t):
    t=t.strip().lower()
    if t in MAT:return MAT[t]
    parts=[p.strip() for p in re.split(r',\s*(?:and\s+)?|\s+and\s+',t) if p.strip()]
    r=[MAT.get(p) for p in parts]
    return None if None in r or not r else '·'.join(r)
def medium(s):
    s=re.sub(r'\s+',' ',(s or '').strip())
    if not s:return None
    fmt=''
    if ';' in s:
        a,b=s.split(';',1);f=FMT.get(a.strip().lower())
        if not f:return None
        fmt=f+', ';s=b.strip()
    extra=''
    m=re.fullmatch(r'(.+?), (transferred from|transferred to|laid down on) (\w[\w ]*)',s,re.I)
    if m:
        s=m.group(1);sp=SUP.get(m.group(3).lower())
        if not sp:return None
        extra={'transferred from':f' ({sp}에서 옮김)','transferred to':f' ({sp}에 옮김)','laid down on':f' ({sp}에 붙임)'}[m.group(2).lower()]
    m=re.fullmatch(r'(.+?) on (.+)',s,re.I)
    if not m:
        r=mats(s);return r and fmt+r+extra
    mt=mats(m.group(1));sup=m.group(2).strip().lower()
    gg=''
    if sup.endswith(', gold ground'):sup=sup[:-13];gg=', 금 바탕'
    sp=SUP.get(sup)
    if not mt or not sp:return None
    return fmt+sp+'에 '+mt+gg+extra
