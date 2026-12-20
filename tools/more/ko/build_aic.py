import json,re,ko,med2,date2,collections,adate
R='/home/claude/atelier-zen/'
A=json.load(open(R+'tools/more/aic.json'));I=A['iiif_url'];data=A['data']
AK=dict(l.rstrip('\n').split('\t') for l in open('artists_ko.txt',encoding='utf-8') if '\t' in l)
T=open('aic_titles.txt',encoding='utf-8').read().split('\n');TK=open('aic_titles_ko.txt',encoding='utf-8').read().rstrip('\n').split('\n');assert len(T)==len(TK);TM=dict(zip(T,TK))
X=open('aic_artists.txt',encoding='utf-8').read().split('\n');XK=(open('b1.txt',encoding='utf-8').read()+open('b2.txt',encoding='utf-8').read()).rstrip('\n').split('\n');assert len(X)==len(XK),(len(X),len(XK));AK.update(zip(X,XK))
STY={'Impressionism':'인상주의','Post-Impressionism':'후기 인상주의','Realism':'사실주의','Renaissance':'르네상스','Folk Art':'민속 미술','Modernism':'모더니즘','Neoclassicism':'신고전주의','Barbizon School':'바르비종파','Mannerism':'매너리즘','Baroque':'바로크','Hudson River School':'허드슨강 화파','Pointillism':'점묘주의','Pre-Raphaelite':'라파엘전파'}
DYN=[('Ming dynasty','명나라'),('Qing dynasty','청나라'),('Yuan dynasty','원나라'),('Southern Song dynasty','남송'),('Northern Song dynasty','북송'),('Song dynasty','송나라'),('Joseon dynasty','조선'),('Goryeo dynasty','고려'),('Edo period','에도 시대'),('Meiji era','메이지 시대'),('Meiji period','메이지 시대'),('Kamakura period','가마쿠라 시대'),('Muromachi period','무로마치 시대'),('Momoyama period','모모야마 시대'),('Nanbokucho period','남북조 시대'),('Heian period','헤이안 시대'),('Safavid dynasty','사파비 왕조'),('Mughal dynasty','무굴 제국'),('Qajar dynasty','카자르 왕조'),('Timurid dynasty','티무르 왕조'),('Ottoman dynasty','오스만 제국'),('Taishō era','다이쇼 시대'),('Taisho era','다이쇼 시대')]
SKIPT=re.compile(r'erotic|Kama Sutra|Initiation Card',re.I)
def dims(s):
    s=(s or '').split(';')[0]
    m=re.search(r'([\d.]+ ?× ?[\d.]+(?: ?× ?[\d.]+)?) ?cm',s)
    if not m:return None
    lab=''
    mm=re.match(r'\s*(Image|Painting|Overall|Sheet|Panel)[^:]*:',s,re.I)
    if mm:lab={'image':'그림 ','painting':'그림 ','overall':'전체 ','sheet':'종이 ','panel':'판 '}[mm.group(1).lower()]
    return lab+re.sub(r' ?× ?',' × ',m.group(1))+' cm'
out=[];miss=collections.Counter();dmiss=collections.Counter();mmiss=collections.Counter();skip=0
for d in data:
    t=re.sub(r'\s+',' ',d['title']).strip()
    if SKIPT.search(t) or d.get('department_title') in ('Textiles',):skip+=1;continue
    th=d.get('thumbnail') or {}
    if not th.get('width'):skip+=1;continue
    r={'id':'aic'+str(d['id']),'col':'aic','src':f"{I}/{d['image_id']}/full/843,/0/default.jpg",'w':th['width'],'h':th['height']}
    r['t']=TM.get(t,t);r['o']=t
    at=(d.get('artist_title') or '').strip()
    if at and at not in('Artist unknown','Artist Unknown'):
        ak=AK.get(at)
        if not ak:miss[at]+=1;ak=at
        r['a']=ak
        if ak!=at:r['ao']=at
    else:r['a']='작자 미상';r['ao']='Unknown artist'
    disp=(d.get('artist_display') or '')
    mm=re.search(r'\(([^()]*?)\)\s*$',disp.split('\n')[0]) if at else None
    if mm:
        inner=mm.group(1).split(';')[-1].strip()
        parts=[p.strip() for p in inner.split(',')]
        nat=ko.nat(parts[0]) if parts else ''
        yrs=parts[-1] if len(parts)>1 and re.search(r'\d{3,4}',parts[-1]) else ''
        yk=re.sub(r'c\. ?(\d+)',r'\1년경',yrs).replace('active ','활동 ').replace('-','–')
        if re.search('[A-Za-z]',yk):yk=''
        b=' · '.join(x for x in [nat,yk] if x)
        if b:r['bio']=b;r['bioo']=inner
    ex=[]
    y=re.sub(r'\s+',' ',d.get('date_display') or '').strip();y0=y
    for en,kk in DYN:
        mm=re.match(re.escape(en)+r' ?\([^)]*\)\s*(?:[\u4e00-\u9fff]+)?\s*[,;]?\s*',y,re.I)
        if mm:ex.append(['시대',kk,en]);y=y[mm.end():].strip();break
    yk=None
    if y:
        e2,yk=adate.date(y)
        if e2 and not ex:ex.append(['시대',e2,y0.split(',')[0].split('(')[0].strip()])
    if yk:r['y']=yk;r['yo']=y0
    else:
        r['y']='';r['yo']=y0
        if y and not ex:dmiss[y]+=1
    m=re.sub(r'\s+',' ',d.get('medium_display') or '').strip()
    if m:
        mk=med2.medium(m)
        if mk:r['m']=mk;r['mo']=m
        else:mmiss[m]+=1;r['m']='';r['mo']=m
    s=dims(d.get('dimensions'))
    if s:r['sz']=s
    st=d.get('style_title')
    if st in STY:ex.append(['화풍',STY[st],st])
    if ex:r['ex']=ex
    out.append(r)
print(len(out),'skip',skip,'artist miss',len(miss),'date miss',len(dmiss),'medium miss',len(mmiss))
json.dump(out,open(R+'masterpiece/aic.json','w'),ensure_ascii=False,separators=(',',':'))
open('aic_dmiss.txt','w').write('\n'.join(dmiss));open('aic_mmiss.txt','w').write('\n'.join(mmiss))
print(list(miss)[:10])
