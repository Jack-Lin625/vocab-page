# 由開放資料產生字典分檔：dict/a.json … dict/z.json（每行一筆）
import csv,re,json,os,sys,zipfile,collections,glob
import opencc
from nltk.corpus import WordNetCorpusReader
import nltk
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=os.environ.get('DATA_DIR',ROOT+'/data')+'/'; OUT=ROOT+'/dict/'; os.makedirs(OUT,exist_ok=True)
csv.field_size_limit(10**9); cc=opencc.OpenCC('s2twp')
def tw(s): return cc.convert(s)
def ip(s): return s.replace('ɹ','r').replace('ɫ','l').replace('ɝ','ɝː') if s else ''
ONS=set('pl bl kl ɡl fl sl pr br tr dr kr ɡr fr θr ʃr sp st sk sm sn sw tw dw kw θw spr str skr spl skw pj bj kj fj vj mj hj'.split())
V='aeiouæɑɒɔəɛɜɪʊʌɐᵻɚɝ'
def ukfix(s):
    def f(m):
        c=m.group(2); st=m.group(3)
        if m.group(1)=='/' : return '/'+st+c
        for i in range(len(c)):
            o=c[i:]
            if o in ONS or o in('tʃ','dʒ') or len(o)==1 and o!='ŋ': return m.group(1)+c[:i]+st+o
        return m.group(1)+c+st
    return re.sub(rf'(/|[{V}ː])([^{V}ː/ˈˌ ]*)([ˈˌ])(?=[{V}])',f,s)
def ipas(p,fix=False):
    r={}
    for l in open(p,encoding='utf8'):
        a=l.rstrip('\n').split('\t')
        if len(a)==2:
            s=a[1].split(',')[0].strip().replace('ɹ','r').replace('ɫ','l'); r[a[0].lower()]=ukfix(s).replace('ɐ','ə') if fix else s
    return r
US=ipas(D+'ipa-dict/data/en_US.txt'); UK=ipas(D+'ipa-dict/data/en_UK.txt',True)
def old(p):
    if not p or re.search('[^ -~əәæʌɔθðʃʒŋɑɒːˈˌɪʊɛɡ]',p) : return ''
    return '/'+p.replace('ә','ə').replace("'",'ˈ').replace('.','ˌ').replace(',','ˌ').replace(':','ː').replace('g','ɡ')+'/'
rows={}; phr={}; allp={}
W=re.compile(r"[a-z][a-z' -]*")
for r in csv.DictReader(open(D+'ECDICT/ecdict.csv',encoding='utf8')):
    w=r['word']
    if not W.fullmatch(w) or not r['translation'].strip(): continue
    f=min([int(x) for x in(r['frq'],r['bnc']) if x and x!='0'] or [0])
    ex=dict(x.split(':',1) for x in r['exchange'].split('/') if ':' in x)
    if f or r['tag'] or r['definition'] or ex.get('0'): rows[w]=(r,f,ex)
    if ' ' in w and w.count(' ')<=3: phr[w]=r['translation']; allp[w]=(r,f,ex)
print('rows',len(rows),'phr',len(phr))
PM={'a':'adj.','ad':'adv.','vt':'v.','vi':'v.','s':'adj.','r':'adv.','v':'v.','n':'n.','adj':'adj.','adv':'adv.','prep':'prep.','conj':'conj.','pron':'pron.','int':'int.','interj':'int.','num':'num.','art':'art.','aux':'aux.','abbr':'abbr.','pl':'pl.','pref':'pref.','suf':'suf.','vbl':'v.','det':'det.'}
def lines(t):
    gen=[];dom=[]
    for l in tw(t).replace('\\r','').split('\\n'):
        l=l.strip()
        if not l: continue
        if l.startswith('['):
            m=re.match(r'\[(.+?)\]\s*(.*)',l); 
            if m and m[2] and m[1]!='網路': dom.append([m[1],re.sub(r'\s*[,;，；]\s*','；',m[2])])
            continue
        m=re.match(r'([a-z]+)\.\s*(.+)',l)
        p=PM.get(m[1],'') if m else ''
        s=(m[2] if m and p else l); s=re.sub(r'\s*[,;，；]\s*','；',s).strip('； ')
        if not s: continue
        g=next((x for x in gen if x[0]==p),None)
        if g: g[1]+='；'+s
        else: gen.append([p,s])
    for g in gen: g[1]='；'.join(list(dict.fromkeys(g[1].split('；')))[:8])
    return gen,dom
def short(w):
    if w not in rows: return ''
    g,d=L(w); s=(g or d or [['','']])[0][1]; return '；'.join(s.split('；')[:3])
_c={}
def L(w):
    if w not in _c:_c[w]=lines(rows[w][0]['translation'])
    return _c[w]
# ---- 語料：統計詞組出現次數
cnt=collections.Counter()
for z in 'reuters brown webtext treebank inaugural gutenberg movie_reviews'.split():
    Z=zipfile.ZipFile(D+z+'.zip')
    for n in Z.namelist():
        if n.endswith(('/','README','.pdf','.xls')) or '/parsed' in n or '/tagged' in n or '/combined' in n: continue
        try:t=Z.read(n).decode('latin1').lower()
        except Exception: continue
        if z=='brown': t=re.sub(r'/\S+','',t)
        for seg in re.split(r"[^a-z' \n\t-]+",t):
            k=seg.split()
            for i in range(len(k)):
                for m in(2,3,4):
                    if i+m<=len(k):
                        s=' '.join(k[i:i+m])
                        if s in phr: cnt[s]+=1
print('phr seen',len(cnt),cnt.most_common(5))
for p in cnt:
    if p not in rows: rows[p]=allp[p]   # 語料中真的出現過的片語也收錄
STOP=set('a an the of to in on at for by and or is be with from as it one i you he that this not s'.split())
col=collections.defaultdict(list)
for p,t in phr.items():
    c=cnt[p]
    if not c and p not in rows: continue
    k=[x for x in p.split()]
    if all(x in STOP for x in k): continue
    g,d=lines(t); z=(g or (d if c>1 else [])); 
    if not z: continue
    for x in set(k): col[x].append((c,p,'；'.join(z[0][1].split('；')[:2])))
# ---- 例句
forms=collections.defaultdict(set)
for w,(r,f,ex) in rows.items():
    if ex.get('0') and ex['0'] in rows and ex['0']!=w and not f: pass
    for k,v in ex.items():
        if k in'pdi3rts' and v: forms[v].add(w)
sents=collections.defaultdict(list); seen=set(); ns=0
for zi,zh0,ei,en in json.load(open(D+'tp/package/sentences.json',encoding='utf8')):
    en=en.strip()
    if en in seen or not re.search('[a-z]',en) or re.search(r'\b(Ziri|Yanni|Skura|Sami|Mennad|Rima|Rodrigo|Boris|kill|killed|suicide|sex)\b',en): continue
    if re.search('自殺|自杀|强奸|強姦',zh0): continue
    zh=re.sub(r'(?<=[\u4e00-\u9fff]) (?=[\u4e00-\u9fff])','',tw(zh0.strip()))
    seen.add(en); n=len(en.split())
    if n<4 or n>22: continue
    ns+=1; sc=abs(n-10); t=re.findall(r"[a-z]+(?:[-'][a-z]+)*",en.lower())
    ks=set(t)
    for x in ks: 
        sents[x].append((sc,en,zh,x,zi))
        for b in forms.get(x,()): 
            if b not in ks: sents[b].append((sc+6,en,zh,x,zi))
print('sents',ns)
# ---- WordNet
nltk.data.path.insert(0,D+'nltk_data')
from nltk.corpus import wordnet as wn
P={'n':'n.','v':'v.','a':'adj.','s':'adj.','r':'adv.'}
# ---- 字根
roots=collections.defaultdict(list)
for k,v in json.load(open(D+'ECDICT/wordroot.txt')).items():
    if v.get('class')!='root': continue
    names=[re.sub(r'\d','',x).strip(' -') for x in k.split(',')]
    for e in v.get('example',[]):
        e=e.lower(); h=[n for n in names if len(n)>2 and n in e]
        if h: roots[e].append((max(h,key=len),v['meaning']))
PRE,SUF=json.load(open(ROOT+'/tools/affix.json',encoding='utf8'))
def isw(x): return x in rows and rows[x][1] and len(x)>2 and not rows[x][2].get('0')
def rooted(w):
    if ' ' in w or '-' in w: return []
    out=[]
    r=roots.get(w)
    if r:
        n,m=max(r,key=lambda x:len(x[0])); i=w.index(n); a,b=w[:i],w[i+len(n):]
        if a in PRE: out.append([a+'-',PRE[a]])
        out.append([n,'字根：'+m])
        if b in SUF: out.append(['-'+b,SUF[b]])
        return out
    for s in sorted(SUF,key=len,reverse=True):
        if w.endswith(s) and len(w)-len(s)>2:
            t=w[:-len(s)]
            for b in(t,t+'e',t[:-1]+'y' if t[-1]=='i' else t, t[:-1] if t[-1]==t[-2] else t, t+'le' if s=='ly' else t, t+'ate' if s in('ation','tion','or') else t):
                if isw(b) and any(l.name()==w or 1 for l in ()) or isw(b) and related(w,b):
                    return pre(b)+[['-'+s,SUF[s]]]
    p=pre(w); return p if len(p)>1 else []
def related(a,b):
    if a.endswith('ly') and rows[b][1]: return True
    return b in FAM(a) or a in FAM(b)
def pre(w):
    for p in('un','re','dis','mis','non','pre','over','under','inter','super','anti','im','in','ir'):
        if w.startswith(p) and isw(w[len(p):]):
            b=w[len(p):]
            if len(b)<4: continue
            ok=p in('non','over','under','inter','super','anti') or any(x.name()==b for s in wn.synsets(w) for l in s.lemmas() if l.name()==w for x in l.antonyms()) or p in('re','pre','mis') and any(b in s.definition().split() or 'again' in s.definition() or 'anew' in s.definition() or 'wrong' in s.definition() or 'bad' in s.definition() for s in wn.synsets(w))
            if ok: return [[p+'-',PRE[p]],[b,short(b).split('；')[0]]]
    return [[w,short(w).split('；')[0]]]
_f={}
def FAM(w):
    if w in _f:return _f[w]
    o={}
    for s in wn.synsets(w):
        for l in s.lemmas():
            if l.name().lower()!=w: continue
            for x in l.derivationally_related_forms()+l.pertainyms():
                n=x.name().lower()
                if n!=w and '的變形' not in short(n) and n[:3]==w[:3] and '_' not in n and n in rows: o.setdefault(n,P[x.synset().pos()])
    _f[w]=o; return o
adv=collections.defaultdict(list)
for s in wn.all_synsets('r'):
    for l in s.lemmas():
        for x in l.pertainyms(): adv[x.name().lower()].append(l.name().lower())
FN={'zk':'國中','gk':'高中','cet4':'','cet6':'','ky':'','toefl':'托福','ielts':'雅思','gre':'GRE'}
out=collections.defaultdict(list); st=collections.Counter()
for w,(r,f,ex) in rows.items():
    g,d=L(w)
    if not g and not d: continue
    k=w.replace(' ','_'); ss=[s for s in wn.synsets(k) if any(l.name().lower()==k for l in s.lemmas())]
    base=ex.get('0','') if ex.get('0') in rows and ex.get('0')!=w else ''
    slim=base and not f and not ss
    if base and not f and not ss and not g: continue
    defs=[[s.definition(),P[s.pos()]] for s in ss[:4]]
    e=[]
    if not slim:
        if ' ' not in w:
            c=sorted(sents.get(w,())); pick=[]; used=set()
            for t in c:
                h=' '.join(t[1].split()[:3])
                if t[4] in used or h in used: continue
                used|={t[4],h}; pick.append(t)
                if len(pick)==4: break
            for sc,en,zh,x,zi in pick: e.append([re.sub(rf'(?<![A-Za-z])({re.escape(x)})(?![A-Za-z])',r'[\1]',en,count=1,flags=re.I),zh])
        if len(e)<4:
            fs=[w]+[v for kk,v in ex.items() if kk in'pdi3rts' and v]
            rx=re.compile(r'(?<![A-Za-z])('+'|'.join(map(re.escape,sorted(fs,key=len,reverse=True)))+r')(?![A-Za-z])',re.I)
            for s in ss:
                for x in s.examples():
                    if len(e)<4 and len(x.split())>3 and rx.search(x): e.append([rx.sub(r'[\1]',x,count=1),''])
    syn=[];ant=[]
    for s in ss[:3]:
        for l in s.lemmas():
            n=l.name().replace('_',' ')
            if n.lower()!=w and n not in syn: syn.append(n)
    for s in ss:
        for l in s.lemmas():
            if l.name().lower()==k: ant+=[a.name().replace('_',' ') for a in l.antonyms()]
    if not ant:
        for s in ss[:2]:
            if s.pos()=='s':
                for h in s.similar_tos(): ant+=[a.name().replace('_',' ') for l in h.lemmas() for a in l.antonyms()]
    ant=list(dict.fromkeys(ant))[:4]
    fam=dict(FAM(w)) if ' ' not in w else {}
    for a in adv.get(w,[]):
        if a in rows and a[:3]==w[:3]: fam.setdefault(a,'adv.')
    # 再展開一層，補齊同家族
    if ' ' not in w:
        for q in list(fam):
            for y,py in FAM(q).items():
                if y!=w and y[:4]==w[:4] and rows[y][1]: fam.setdefault(y,py)
    fl=sorted(fam.items(),key=lambda x:rows[x[0]][1] or 10**6)[:7]
    fl=[[a,p,short(a)] for a,p in fl]
    if fl: fl.insert(0,[w,(g or [['','']])[0][0],short(w)])
    cs=[] 
    if ' ' not in w and w not in STOP and not slim:
        for c,p,z in sorted(col.get(w,()),key=lambda x:(-x[0],len(x[1])))[:5]: cs.append([p,z])
    us=US.get(w) or old(r['phonetic']); uk=UK.get(w) or old(r['phonetic']) or us
    if ' ' in w: us=us or ''
    tags=[FN[t] for t in r['tag'].split() if FN.get(t)]
    rec=[w,us or uk,uk if uk!=us else '',g,d[:4],defs,e,syn[:6],ant,fl,cs,rooted(w) if not slim else [],f,tags,base]
    while rec and rec[-1] in('',[],0): rec.pop()
    out[w[0]].append(rec)
    st.update(n=1,ex=bool(e),exzh=any(x[1] for x in e),fam=bool(fl),col=bool(cs),root=len(rec)>11 and bool(rec[11]),syn=bool(syn),us=bool(us))
    if f and f<=20000: st.update(N20=1,ex20=bool(e),zh20=any(x[1] for x in e),fam20=bool(fl),col20=bool(cs),root20=len(rec)>11 and bool(rec[11]),us20=bool(us))
for c,l in out.items():
    l.sort(key=lambda r:r[0])
    open(OUT+c+'.json','w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in l)+'\n]\n')
print(st)
for w in 'resilient allocation bank went unhappy negotiate invisible inspect agreement reinforce'.split():
    print(json.dumps(next(x for x in out[w[0]] if x[0]==w),ensure_ascii=False))
