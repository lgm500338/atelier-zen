import re,date2
DYN2=[('ming','명나라'),('qing','청나라'),('yuan','원나라'),('song','송나라'),('joseon','조선'),('edo','에도 시대'),('meiji','메이지 시대'),('miji','메이지 시대'),('kamakura','가마쿠라 시대'),('safavid','사파비 왕조'),('mughal','무굴 제국'),('liao','요나라'),('jin dynasty','금나라'),('pala','팔라 왕조'),('delhi sultanate','델리 술탄 왕조'),('company school','컴퍼니 화파'),('new kingdom','이집트 신왕국'),('third intermediate','이집트 제3중간기')]
def norm(y):
    y=re.sub(r'[\u4e00-\u9fff]+','',y).strip(' ;,،')
    y=re.sub(r'\b[Aa]bout\b','ca.',y);y=re.sub(r'\bc\.\s?','ca. ',y);y=re.sub(r'ca\. ca\.','ca.',y)
    y=re.sub(r'(\d)\s?-\s?(\d)',r'\1–\2',y)
    y=re.sub(r'–ca\. ','–',y)
    y=re.sub(r'^(Late|Early|Mid)\b',lambda m:m.group(1).lower(),y)
    y=y.replace('Mid–','mid-').replace('mid–','mid-')
    return y.strip()
def date(y):
    ex=None;yl=y.lower()
    if 'ming' in yl and 'qing' in yl:ex='명말~청초' if ('late' in yl or 'early' in yl) else '명 또는 청'
    elif 'yuan' in yl and 'ming' in yl:ex='원말~명초'
    for k,v in ([] if ex else DYN2):
        if yl.startswith(k) or yl.startswith('late '+k) or yl.startswith('or '+k):ex=v;break
    if ex:
        rest=re.split(r'\)[;,]?\s*|,\s*|;\s*',y,maxsplit=1)
        y2=rest[1] if len(rest)>1 and re.search(r'\d',rest[1]) else ''
        if re.search(r'\(\d{3,4}[–-]\d{3,4}\)$',y.strip()) and not y2:y2=''
    else:y2=y
    n=norm(y2)
    k=date2.date(n) if n else None
    if not k and n:
        m=re.fullmatch(r'(ca\. )?(\d{3,4})/(\d{1,4})',n)
        if m:k=f"{m.group(2)}–{m.group(3)}년경"
        m=re.fullmatch(r'(\d{1,2})(?:th|st|nd|rd)/(\d{1,2})(?:th|st|nd|rd) century',n)
        if m:k=f"{m.group(1)}~{m.group(2)}세기"
        m=re.fullmatch(r'(\d{1,2})(?:th|st|nd|rd)[ -–]+(?:to )?(\d{1,2})(?:th|st|nd|rd)[ –-]century',n)
        if m:k=f"{m.group(1)}~{m.group(2)}세기"
    return ex,k
MAN={'1884–86, border added 1888–89':'1884–86년 (테두리 1888–89년)','500–600 CE':'500–600년','1855, reworked 1857–59':'1855년 (1857–59년 수정)','Early 1887':'1887년 초','January 18, 1911':'1911년 1월 18일','After 1567':'1567년 이후','n.d.':'연대 미상','March 5, 1825':'1825년 3월 5일','Completed by 1457':'1457년 완성','1791, retouched 1803':'1791년 (1803년 덧칠)','Late Ming (1368–1644) or early Qing (1644–1912) dynasty':'명말~청초','1770, retouched 1803':'1770년 (1803년 덧칠)','1779–81 (recto); 1785–90 (verso)':'1779–81년 (뒷면 1785–90년)','March 4, 1825':'1825년 3월 4일','March 6, 1825':'1825년 3월 6일','1822, 18th/19th century':'1822년','dated 1580/90':'1580–90년','New Kingdom, mid-Dynasty 19–Dynasty 20, about 1213–1069 BCE':'기원전 1213–1069년경','late 17th/early 18th century':'17세기 말~18세기 초','Probably after 1760':'1760년 이후 (추정)','After 1770':'1770년 이후','16th century or later':'16세기 이후','Late 17th/early 18th century':'17세기 말~18세기 초','1788 (inscription 1829)':'1788년 (글 1829년)','February 16, 1848':'1848년 2월 16일','Mid–to late 17th century':'17세기 중후반','reign of Kangxi (1662–1722)':'강희제 시대 (1662–1722)','Date unknown':'연대 미상','date unknown, possibly 17th century':'17세기(?)','14th century or later':'14세기 이후',"Edo period, Kampô–Kan'en eras, ca. 1741–1751":'1741–51년경','no date':'연대 미상',', late 17th century (painting and borders),16th/17th century (calligraphy)':'17세기 말 (글씨 16~17세기)','late 16th/early 17th century':'16세기 말~17세기 초','late 16th/17th century':'16세기 말~17세기','After 1870':'1870년 이후','Edo period, Bunka era ca. 1804-18':'1804–18년경','Unknown':'연대 미상','ca. 1845 printing of a 17th century woodblock':'1845년경 (17세기 목판 인쇄)','Mid-18th to early 19th century':'18세기 중반~19세기 초','After ca. 1731':'1731년경 이후','mid/late 19th century':'19세기 중후반','; 1824–1896; c.1892':'1892년경','late 17th to early 18th century':'17세기 말~18세기 초','First Half of the 16th century (calligraphy); 17th/18th century (borders)':'16세기 전반 (테두리 17~18세기)','Meiji period 1868–1912':'1868–1912년','16th century, dated 1580/1590':'1580–90년','dated 1485 (890 A.H.)':'1485년','ca. 17th century':'17세기경','Safavid Dynasty (1501-1736), late 16th/early 17th century':'16세기 말~17세기 초','، dated c.1620':'1620년경','Ming Dynasty (1369–1644); late 16th ca. 1495–1551':'1495–1551년경','17th–century':'17세기','album dated 1642, colophon dated 1912':'1642년 (발문 1912년)','dated 1770 (samvat 1827)':'1770년','or later':'','ca. 19th century':'19세기경','active 17th century':'17세기','Late 17th– early 18th century':'17세기 말~18세기 초','Dated: October 12, 1856, in the reign of Emperor Xianfeng (1851–1861)':'1856년 10월 12일','dated c.1500':'1500년경','Late 18th or early 19th century':'18세기 말 또는 19세기 초','Yuan or early Ming dynasty, late 14th/15th century':'14세기 말~15세기','After 1684':'1684년 이후','Jin dynasty (1115–1234) or later, 13th century':'13세기','1860s–70s':'1860~70년대','or earlier':''}
_d=date
def date(y):
    if y in MAN:
        ex,_=_d(y);return ex,MAN[y] or None
    return _d(y)
MAN.update({'c.1845 printing of a 17th century woodblock':'1845년경 (17세기 목판 인쇄)','After c. 1731':'1731년경 이후','c. 17th century':'17세기경','c. 19th century':'19세기경'})
