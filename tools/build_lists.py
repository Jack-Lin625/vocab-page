"""產生單字庫的清單：python tools/build_lists.py（只檢查：python tools/build_lists.py check；抽查：python tools/build_lists.py sample 50 種子）

來源：tools/lists/ 的 ceec.csv（大考中心）、ngsl.csv、tsl.csv 是官方字表的單字、詞性和級別；
fix.json 是人工修正 {單字: {pos?, zh?, us?, uk?}}，優先於字典。
結果：lists/words.json 每筆 [單字, 詞性, 美式音標, 英式音標, 中文, 單字卡的檔案, 其他寫法]，後面空的省略；
lists/ceec.json、ngsl.json、tsl.json 只有各表的單字。三份字表的授權不同，所以分開存。
單字、詞性、音標和中文優先用 rounds/、toeic/ 的單字卡，其次用 dict/。"""
import csv, json, random, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools/lists'
NAME = {'n.': '名詞', 'v.': '動詞', 'adj.': '形容詞', 'adv.': '副詞', 'prep.': '介系詞', 'conj.': '連接詞', 'pron.': '代名詞', 'det.': '限定詞', 'art.': '冠詞', 'aux.': '助動詞', 'num.': '數詞', 'int.': '感嘆詞'}
# 只是寫法不同的字，合成一個；鍵是清單上顯示的寫法
SAME = {'a': ['an'], 'okay': ['OK', 'O.K.', 'ok'], 'a.m.': ['am'], 'p.m.': ['pm'], 'café': ['cafe'], 'fiancé': ['fiance'], 'judgment': ['judgement'], 'whiskey': ['whisky'], 'disk': ['disc'], 'blond': ['blonde'],
        'adviser': ['advisor'], 'mister': ['Mr.', 'Mister'], 'internet': ['Internet'], 'amid': ['amidst'], 'backward': ['backwards'], 'forward': ['forwards'], 'toward': ['towards'], 'afterward': ['afterwards'],
        'downward': ['downwards'], 'outward': ['outwards'], 'upward': ['upwards'], 'true': ['TRUE'], 'false': ['FALSE']}
HEAD = {x: k for k, l in SAME.items() for x in l}
one = lambda w: HEAD.get(w, w)

def rows(name):
    with open(SRC / name, encoding='utf8', newline='') as f: return list(csv.reader(f))[1:]
def load(p): return json.loads(Path(p).read_text('utf8'))

def split(word, pos):
    """官方一條可能寫了好幾個字：actor/actress、agree(ment) v./(n.)、he (him, his)、shoe(s)"""
    word = re.sub(r' \(.*\)$', '', word); out = []
    for q in word.split('/'):
        m = re.fullmatch(r"(.+?)\((.+)\)", q)
        if not m: out.append((q, pos)); continue
        base, tail = m[1], m[2]
        if tail == 's': out.append((base, pos)); continue
        new = tail if len(tail) > 5 else base + tail
        a, _, b = pos.partition('/(')
        out += [(base, a), (new, b.strip('()') or a)]
    return [(one(w), re.findall(r'[a-z]+\.', p.replace('interj.', 'int.'))) for w, p in out]

def lists():
    """各字表的單字；大考中心的同一個字出現在兩級時，只算在較低的那一級"""
    level, pos = {}, {}
    for word, p, l in rows('ceec.csv'):
        for w, ps in split(word, p):
            level[w] = min(level.get(w, 9), int(l))
            for x in ps:
                if x not in pos.setdefault(w, []): pos[w].append(x)
    ceec = {str(l): sorted((w for w in level if level[w] == l), key=str.lower) for l in range(1, 7)}
    rank = lambda n: list(dict.fromkeys(one(w) for w, _ in rows(n)))
    return ceec, rank('ngsl.csv'), rank('tsl.csv'), pos

def tidy(s):
    """字典的一種詞性裡，留下適合清單的簡短意思"""
    out = []
    for x in s.split('；'):
        x = re.sub(r'[(（\[【<].*?[)）\]】>]', '', x).strip(' .。，,、')
        if not x or len(x) > 10 or re.search(r'[A-Za-z]|=|…$', x): continue
        x = x.replace('...', '…')
        if any(x == y or x in y for y in out): continue
        out.append(x)
    return out

def gloss(d, ps):
    """依詞性的順序取意思，最多兩種詞性"""
    by = {p: t for p, t in ((p, tidy(z)) for p, z in d) if t}
    if not ps: ps = [p for p in by if p][:2]
    use = [p for p in ps if p in by][:2]
    if not use: return '', ps
    out = []; seen = []
    for i, p in enumerate(use):
        t = [x for x in by[p] if x not in seen][:1 if i else 2]
        if not t: continue
        seen += t; out.append(('' if not i else f'（{NAME.get(p, p)}）') + '；'.join(t))
    return '；'.join(out), ps

VOW = 'aeiouæɑɒɔəɛɜɝɚɪʊʌ'
STRESSED = re.compile(f'([ˈˌ][^{VOW}ˈˌ/]*)ə(?![ʊuː])')
def strut(s):
    """ipa-dict 的美式音標把重音的 /ʌ/ 也寫成 /ə/（mud /ˈməd/）；/ə/ 只出現在非重音，所以重音（ˈ）和次重音（ˌ）後面的改回 /ʌ/"""
    return STRESSED.sub(r'\1ʌ', s)
def weak(s):
    """音標裡重音的母音是不是 /ə/；整個音標只有一個母音又沒標重音時，也算重音"""
    return bool(STRESSED.search(s) or re.fullmatch(f'/[^{VOW}ˈˌ]*ə[^{VOW}ː]*/', s))

def build():
    ceec, ngsl, tsl, pos = lists(); fix = load(SRC / 'fix.json') if (SRC / 'fix.json').exists() else {}
    words = sorted({*ngsl, *tsl, *(w for l in ceec.values() for w in l)}, key=lambda w: (w.lower(), w))
    cards = {}
    for d in ('rounds', 'toeic'):
        for f in sorted((ROOT / d).glob('*.json')):
            for e in load(f)['words']: cards.setdefault(e['w'], (f'{d}/{f.stem}', e))
    dic = {r[0]: r for f in (ROOT / 'dict').glob('?.json') for r in load(f)}
    out, bad = [], []
    for w in words:
        x = fix.get(w, {})
        if w in cards:
            f, e = cards[w]; r = [w, e['pos'], e['us'], e['uk'], e['zh'], f]
        else:
            d = dic.get(w) or dic.get(w.lower()) or [w]; d = d + [''] * 4
            d[1], d[2] = strut(d[1].replace('ɝɝ', 'ɝər')), d[2].replace('ɒː', 'ɔː')  # 字典裡轉錯的音標
            zh, ps = gloss(d[3] or [], x.get('pos') or pos.get(w, [])); r = [w, ps, d[1], d[2], zh, '']
        for i, k in enumerate(('pos', 'us', 'uk', 'zh'), 1):
            if k in x: r[i] = x[k]
        if r[3] == r[2]: r[3] = ''
        r[1] = ' '.join(r[1]); r.append(' / '.join(a for a in SAME.get(w, []) if a.lower() != w.lower()))
        while not r[-1]: r.pop()
        out.append(r)
    for w in fix:
        if w not in words: bad.append(f'fix.json 的 {w} 不在字表裡')
        elif w in cards: bad.append(f'fix.json 的 {w} 已經有單字卡，請改單字卡')
    return {'words': out, 'ceec': ceec, 'ngsl': ngsl, 'tsl': tsl}, bad

CJK = re.compile(r'[\u3400-\u9fff]')
def check(r):
    """缺中文、簡體字、詞性、音標；the 平常就唸 /ðə/"""
    bad = []; words = {x[0] for x in r['words']}
    for x in r['words']:
        w, pos, us, uk, zh = (x + [''] * 5)[:5]
        if not CJK.search(zh): bad.append(f'{w}：缺中文')
        try: zh.encode('cp950')
        except UnicodeEncodeError as e: bad.append(f'{w}：有簡體字或罕用字 {zh[e.start:e.end]}（{zh}）')
        if SIMPLE.search(zh): bad.append(f'{w}：用字要改 {zh}')
        if not pos or any(p not in NAME for p in pos.split()): bad.append(f'{w}：詞性有誤 {pos!r}')
        for t in re.findall(r'（(.+?)）', zh):
            if t in NAME.values() and t not in [NAME[p] for p in pos.split() if p in NAME]: bad.append(f'{w}：中文標了{t}，詞性卻沒有')
        if len(zh) > 40: bad.append(f'{w}：中文太長（{zh}）')
        if not re.fullmatch(r'/[^/]+/', us) or uk and not re.fullmatch(r'/[^/]+/', uk) or 'ɝɝ' in us or 'ɒː' in uk: bad.append(f'{w}：音標有誤 {us} {uk}')
        if w != 'the' and (weak(us) or weak(uk)): bad.append(f'{w}：重音的母音不能是 /ə/，要改成 /ʌ/（{us} {uk}）')
    if len(words) != len(r['words']): bad.append('有重複的單字')
    all_ = [w for l in [*r['ceec'].values(), r['ngsl'], r['tsl']] for w in l]
    bad += [f'{w}：清單裡沒有資料' for w in set(all_) - words]
    return bad
SIMPLE = re.compile(r'(?<!皇)后(?!妃)[面來果]|[这这为们说发样当]|软件|网络|信息(?!素)|打印|屏幕|硬盤|鼠標')

def dump(k, v):
    line = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    return '[\n' + ',\n'.join(map(line, v)) + '\n]\n' if k == 'words' else line(v) + '\n'
def main():
    sys.stdout.reconfigure(encoding='utf8')
    r, bad = build(); bad += check(r); mode = sys.argv[1] if len(sys.argv) > 1 else ''
    info = {(x[0]): x for x in r['words']}
    groups = {**{f'高中 {k} 級': v for k, v in r['ceec'].items()}, 'NGSL': r['ngsl'], 'TSL': r['tsl']}
    if mode == 'sample':
        n, rnd = int(sys.argv[2]), random.Random(int(sys.argv[3]))
        for g, l in groups.items():
            print(f'== {g}'); [print(' | '.join(map(str, info[w][:5]))) for w in rnd.sample(l, n)]
        return
    if mode != 'check':
        (ROOT / 'lists').mkdir(exist_ok=True)
        for k, v in r.items(): (ROOT / f'lists/{k}.json').write_text(dump(k, v), 'utf8', newline='\n')
    else:
        for k, v in r.items():
            f = ROOT / f'lists/{k}.json'
            if not f.exists() or f.read_text('utf8') != dump(k, v): bad.append(f'{f.name} 不是最新的，請執行 python tools/build_lists.py')
    for b in bad: print(b)
    print('、'.join(f'{g} {len(l)}' for g, l in groups.items()))
    print(f"不重複共 {len(r['words'])} 字，有單字卡 {sum(len(x) > 5 and bool(x[5]) for x in r['words'])} 字" + (f'，{len(bad)} 個問題' if bad else '，都通過'))
    sys.exit(bool(bad))
if __name__ == '__main__': main()
