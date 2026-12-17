import re,json
html=open('orig.html').read()
def rep(s,a,b,count=None,must=True):
    n=s.count(a)
    if must: assert n>0,('missing',a[:80])
    if count is not None: assert n==count,(n,a[:80])
    return s.replace(a,b)

# 1. plain words in brush descriptions (keys keep their translations)
html=rep(html,"덧칠할수록 물감이 겹쳐지며 깊은 투명 음영(Glazing)이 생깁니다.","덧칠할수록 물감이 겹쳐 맑고 깊은 그림자가 생겨요.")
html=rep(html,"도톰한 임파스토 3D 질감","물감을 도톰하게 올린 느낌")
html=rep(html,"물감 하이라이트 광택이 입체적으로 살아있어 유화 특유의 마티에르가 표현됩니다.","물감이 볼록하게 올라와 유화다운 붓 자국이 살아나요.")
html=rep(html,"입체 마티에르","도톰한 붓 자국")
html=rep(html,'"Thick 3D impasto texture"','"Thick, raised paint"')
html=rep(html,'"Each layer builds deep, transparent shading (glazing)."','"Each layer adds clear, deep shading."')
html=rep(html,'"Textured Impasto"','"Raised brush marks"')
# 2. no emoji in UI text
html=rep(html,"🌙 ","")
html=rep(html,"children:[`💡 `,g.artTip]","children:[g.artTip]")

# 3. fonts: Korean sans everywhere
html=rep(html,"family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap",
         "family=Noto+Sans+KR:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",1)
html=rep(html,'font-family:"Cormorant Garamond",serif','font-family:var(--az-sans)')
html=rep(html,'font-family:Cormorant Garamond,Georgia,serif','font-family:var(--az-sans)')
html=rep(html,'font-family:Plus Jakarta Sans,system-ui,-apple-system,sans-serif','font-family:var(--az-sans)')

# 4. number coloring script
s2o=open('s2.js').read(); s2n=open('s2new.js').read()
s2o_fixed=s2o.replace('"Cormorant Garamond",serif','var(--az-sans)')
s2n=s2n.replace('"Cormorant Garamond",serif','var(--az-sans)')
html=rep(html,s2o_fixed,s2n,1)

# 5. new categories + generator rules
gen=open('gen.js').read()
gen=gen[:gen.index("if (typeof module !== 'undefined')")]
gen=gen.replace("function AZNewFactory(lib) {","function AZNewFactory(lib) {",1)
inject=gen+";var AZNew=AZNewFactory({no:no,M:M,N:N,Ga:Ga,F:F,L:L,j:j});Hc.push.apply(Hc,AZNew.templates);Object.assign(hc,AZNew.names);"
anchor="function Wc(e,t,n=[],r=Date.now()+Math.floor(Math.random()*1e6),i=`random`){"
html=rep(html,anchor,inject+anchor,1)
old="let c=Hc.filter(t=>e===`all`||t.theme===e),l=[];for(let e=n.slice();(l=c.filter(t=>!e.includes(t.key))).length===0&&e.length;)e.pop();l.length&&(c=l);let u=N(a,c),d=o,f=d===`easy`?0:d===`medium`?1:2,p=u.make(a,f);"
new=("let c=Hc.filter(t=>e===`all`||t.theme===e),l=[],zLast=String(n[0]||``).split(`:`)[1];"
     "for(let e=n.slice();(l=c.filter(t=>!e.includes(t.key)&&!(t.subj&&t.subj===zLast))).length===0&&e.length;)e.pop();l.length&&(c=l);"
     "let zTh=[...new Set(c.map(t=>t.theme))],zPick=N(a,zTh),u=N(a,c.filter(t=>t.theme===zPick)),d=o,f=d===`easy`?0:d===`medium`?1:2,p=u.make(a,f);"
     "if(u.theme===`pop`){let zL=p.b.layers,zPen=zL.filter(x=>x.style===`pen`),zCol=zL.filter(x=>x.style!==`pen`);if(zPen.length&&zCol.length){p.b.layers=zCol.concat(zPen);p.b.layers.forEach((x,i)=>{x.name=String(x.name).replace(/^\\s*\\d+\\./,String(i+1).padStart(2,`0`)+`.`)})}}")
html=rep(html,old,new,1)
html=rep(html,"{id:`pop`,label:window.__T(\"팝아트\")},{id:`sketch`,label:window.__T(\"스케치\")}],Jc=",
         "{id:`pop`,label:window.__T(\"팝아트\")},{id:`sumuk`,label:window.__T(\"수묵 담채\")},{id:`minhwa`,label:window.__T(\"민화\")},{id:`sketch`,label:window.__T(\"스케치\")}],Jc=",1)

# 6. calmer look: one ink, one green accent, quiet corners and shadows
css=open('design.css').read()
html=rep(html,"</head>","<style id=\"az-design\">"+css+"</style></head>",1)
# 7. translations for the new text (9 languages)
import newtr
m=re.search(r'window\.__I18N=(\{.*?\});</script>',html,re.S)
D=json.loads(m.group(1))
for k,v in newtr.TR.items():
    for l,t in v.items(): D[l][k]=t
data=json.dumps(D,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
html=html[:m.start(1)]+data+html[m.end(1):]
open('index.html','w').write(html)
pv=html.replace('<title>멍때리는 아틀리에 - 그림 멍때리기 & 힐링 컬러링</title>','<title>멍때리는 아틀리에 미리보기</title>\n<meta name="claude:search" content="멍때리는 아틀리에 새 디자인 미리보기: 수묵 담채, 민화, 팝아트 순서, 번호 색칠 드래그">',1)
open('preview.html','w').write(pv)
print('ok',len(html))
