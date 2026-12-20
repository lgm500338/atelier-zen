import json,re,shutil,os,ko,med2,date2
R='/home/claude/atelier-zen/'
met=json.load(open(R+'tools/met/met.json' if os.path.exists(R+'tools/met/met.json') else R+'masterpiece/met.json'))
csv={o['Object ID']:o for o in json.load(open('cand_full.json'))};csv.update(json.load(open('cand2.json')))
import tags
AK=dict(l.rstrip('\n').split('\t') for l in open('artists_ko.txt',encoding='utf-8') if '\t' in l)
TT=[re.sub(r'\s+',' ',t).strip() for t in open('titles.txt',encoding='utf-8',newline='').read().split('\n')];TK=open('titles_ko.txt',encoding='utf-8').read().rstrip('\n').split('\n')
assert len(TT)==len(TK),(len(TT),len(TK));TM=dict(zip(TT,TK))
T2=open('titles2.txt',encoding='utf-8').read().split('\n');T2K=open('titles2_ko.txt',encoding='utf-8').read().rstrip('\n').split('\n');assert len(T2)==len(T2K);TM.update(zip(T2,T2K))
T3=open('titles3.txt',encoding='utf-8').read().split('\n');T3K=open('titles3_ko.txt',encoding='utf-8').read().rstrip('\n').split('\n');assert len(T3)==len(T3K);TM.update(zip(T3,T3K))
M2=R+'tools/more/met2.json'
if os.path.exists(M2):met=met+json.load(open(M2))
dropped=0
cur=json.load(open('/home/user/mz/out/arts.json'))
out=[];seen=set()
for a in cur:
    r={k:v for k,v in a.items() if k!='src'};out.append(r);seen.add(str(a['id']))
    shutil.copy(f"/home/user/mz/img/{a['id']}.jpg",R+f"masterpiece/{a['id']}.jpg")
miss=set()
for x in met:
    i=str(x['objectID'])
    if i in seen:continue
    c=csv.get(i,{});title=re.sub(r'\s+',' ',x['title']).strip()
    tko=None
    if c.get('Object Name','').strip() in tags.DROP:dropped+=1;continue
    if not title:
        on=c.get('Object Name','').strip()
        if on in tags.DROP or on not in tags.OBJ:dropped+=1;continue
        sj=tags.subj(c.get('Tags',''));cu=tags.cult(x.get('culture') or c.get('Culture',''))
        tko=(sj+' ' if sj else (cu+' ' if cu else ''))+tags.OBJ[on]
        title=on+(': '+', '.join(t for t in c.get('Tags','').split('|') if t) if c.get('Tags') else '')
    art=x['artistDisplayName'].strip()
    if art:
        ak=AK.get(art)
        if ak is None:miss.add(art);ak=art
    else:
        ak='작자 미상';art=''
    r={'id':i,'w':x['w'],'h':x['h'],'t':tko or TM.get(title) or title,'o':title,'a':ak}
    if art and art!=ak:r['ao']=art
    elif not art:r['ao']='Unknown artist'
    y=re.sub(r'\s+',' ',x['objectDate']).strip();yk=date2.date(y)
    r['y']=yk or y
    if yk and yk!=y:r['yo']=y
    # life: nationality + years
    n=ko.nat(c.get('Artist Nationality',''));b=(c.get('Artist Begin Date','').split('|')[0]).strip();e=(c.get('Artist End Date','').split('|')[0]).strip()
    yrs='';braw=re.sub(r'\s+',' ',x.get('artistDisplayBio') or '')
    mm=re.search(r'(?:(ca\.|about) )?(\d{3,4}(?:/\d+)?)\??[–-](?:died )?(?:(ca\.|about) )?(\d{3,4}(?:/\d+)?)',braw)
    if mm and '|' not in c.get('Artist Display Name',''):
        yrs=mm.group(2)+('년경' if mm.group(1) else '')+'–'+mm.group(4)+('년경' if mm.group(3) else '')
        if 'active' in braw[:mm.start()+1] or re.search(r'active',braw):yrs='활동 '+yrs
    bio=' · '.join([s for s in [n,yrs] if s])
    if art and bio:
        r['bio']=bio;bo=re.sub(r'\s+',' ',x.get('artistDisplayBio') or '').strip()
        if bo:r['bioo']=bo
    m=re.sub(r'\s+',' ',x['medium']).strip();mk=med2.medium(m)
    r['m']=mk or m
    if mk:r['mo']=m
    s=ko.dims(x['dimensions'])
    if s:r['sz']=s
    ex=[]
    p=(x.get('period') or '').strip()
    if p in ko.PER:ex.append(['시대',ko.PER[p],p])
    cu=(x.get('culture') or '').strip()
    if cu and (not art or tko):
        ck=ko.CULT.get(cu) or tags.cult(cu)
        if ck:ex.append(['지역',ck,cu])
    if ex:r['ex']=ex
    out.append(r)
print(len(out),'dropped',dropped,'missing artists',len(miss),list(miss)[:20])
nt=[r for r in out if r['t']==r['o'] and re.search('[A-Za-z]',r['t'])];print('untranslated titles',len(nt),[r['t'] for r in nt[:15]])
json.dump(out,open(R+'masterpiece/list.json','w'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize(R+'masterpiece/list.json'))
