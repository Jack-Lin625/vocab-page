"""檢查 Part 7 閱讀題：python tools/check_read.py（check_round.py 檢查全部檔案時也會一起執行）。"""
import json, re, sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
TYPES = ['主旨', '細節', '推論', '字義', '句子插入', '跨篇對照']
KINDS = {'single': (10, 1, 29), 'double': (2, 2, 10), 'triple': (3, 3, 15)}  # 幾組、每組幾篇、共幾題

def check(d, name, seen):
    """回傳一回題目的錯誤清單"""
    bad = []; err = lambda s: bad.append(f'{name}：{s}'); sets = d['sets']; qs = [q for s in sets for q in s['qs']]
    if [s['kind'] for s in sets] != [k for k, v in KINDS.items() for _ in range(v[0])]: err('要依序有單篇 10 組、雙篇 2 組、三篇 3 組')
    for k, (_, docs, n) in KINDS.items():
        some = [s for s in sets if s['kind'] == k]
        if any(len(s['docs']) != docs for s in some): err(f'{k} 每組要有 {docs} 篇')
        if sum(len(s['qs']) for s in some) != n or (docs > 1 and any(len(s['qs']) != 5 for s in some)): err(f'{k} 要有 {n} 題')
    if {q['t'] for q in qs} != set(TYPES): err('要包含六種題型')
    no = 0
    for i, s in enumerate(sets, 1):
        if not CJK.search(s['title']) or any(CJK.search(x['text'] + x['type']) or not CJK.search(x['zh']) for x in s['docs']): err(f'第 {i} 組的文章要用英文，標題和翻譯要用中文')
        for x in s['docs']:
            key = ' '.join(re.findall(r'[a-z0-9]+', x['text'].lower()))
            if key in seen: err(f'第 {i} 組的文章和{seen[key]}重複')
            seen[key] = f'{name}第 {i} 組'
        if (len(s['docs']) > 1) != any(q['t'] == '跨篇對照' for q in s['qs']): err(f'第 {i} 組的跨篇對照題有誤')
        span = {}
        for q in s['qs']:
            no += 1; opts = [o[0] for o in q['opts']]
            if q['t'] not in TYPES or CJK.search(q['q']) or not CJK.search(q['zh']): err(f'第 {no} 題的題型、題目或翻譯有誤')
            if len(opts) != 4 or len({o.lower() for o in opts}) != 4 or q['a'] not in range(4): err(f'第 {no} 題要有四個不同的選項和一個答案')
            if any(CJK.search(o) or not o.strip() for o in opts) or any(not CJK.search(o[1]) for o in q['opts']): err(f'第 {no} 題的選項要用英文，解說要用中文')
            if q['t'] == '句子插入' and (opts != ['[1]', '[2]', '[3]', '[4]'] or re.findall(r'\[(\d)\]', s['docs'][0]['text']) != list('1234')): err(f'第 {no} 題要依序有 [1] 到 [4]')
            if not q['at']: err(f'第 {no} 題沒有標出答案在哪一句')
            if q['t'] == '跨篇對照' and len({k for k, _ in q['at']}) < 2: err(f'第 {no} 題要標出至少兩篇的句子')
            for k, t in q['at']:
                text = s['docs'][k]['text'] if k in range(len(s['docs'])) else ''
                if text.count(t) != 1 or '\n' in t: err(f'第 {no} 題標的句子在第 {k + 1} 篇要剛好出現一次：{t}'); continue
                span.setdefault(k, set()).add((text.index(t), text.index(t) + len(t)))
        for l in span.values():
            l = sorted(l)
            if any(a[1] > b[0] for a, b in zip(l, l[1:])): err(f'第 {i} 組標的句子互相重疊')
    n = Counter(q['a'] for q in qs)
    if max(n.values()) - min(n[k] for k in range(4)) > 1: err(f'正確答案的位置不平均：{dict(n)}')
    if any(len({q['a'] for q in qs[i:i + 4]}) == 1 for i in range(len(qs) - 3)): err('連續四題的答案在同一個位置')
    return bad

# 第 2 回起才檢查的規則。第 1 回已經發布，不能改
MONTHS = 'January February March April May June July August September October November December'.split()
DAYS = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split()
# 一般的字，不算人名、公司名和地名
COMMON = set('''I Mr Ms Mrs Dr To From Date Subject Re Dear Sincerely Regards Name Address Posted Reviewer Comments Products Product Type Total Customer Department Office Center Society Museum Town Hall City College Hotel Store Shop
    Street Avenue Road Lane Park River Lake Bridge Station Airport Building Room Floor Suite Library Theater School Hospital Clinic Company Services Service Customer Relations Manager Director Coordinator Assistant Supplies Supply Group Association
    All After And At Annual Applications Application April Also But By Each Effective For Free Front Large Last Medium New No On One Online Only Open Order Our Out Plan Please Price Prices Rate Rates Return Review Small Second That The Then They This Through Two Until Up We Web When Yes You Your English French
    Spring Summer Autumn Fall Winter Wanted Welcome Workshop Workshops Market Morning Evening Day Trip Trips Arts Art Community Public Council Association Professional Pickup Quarter Project Information Program Training Response Notice Residents Number Good House Water Notes Management Sales Sundays Saturdays Fridays Kitchen Farm Home Human Resources German Spanish Polish Swedish Cost Item Items Test Results'''.split()) | set(MONTHS) | set(DAYS)
words = lambda s: re.findall(r"[a-z]+(?:['-][a-z]+)*", s.lower())
sents = lambda s: [x for x in re.split(r'(?<=[.!?:])["”]?\s+|\n+|—\[\d\]—\.?', s) if x.strip()]
texts = lambda d: [(f'第 {i} 組第 {k} 篇', x['text']) for i, s in enumerate(d['sets'], 1) for k, x in enumerate(s['docs'], 1)]
asked = lambda d: [q for s in d['sets'] for q in s['qs']]

def names(l):
    """大寫開頭的字：人名、公司名和地名。句子的第一個字不算，但簡訊和表格一行開頭的人名會在別的地方再出現"""
    return {w for t in l for x in sents(t) for w in re.findall(r'(?<=[a-z0-9,.&(/] )[A-Z][a-zà-ÿ]+', x)} | {w for t in l for a in re.findall(r'^([A-Z][a-zà-ÿ]+ [A-Z][a-zà-ÿ]+) \(\d', t, re.M) for w in a.split()}

def others():
    """模擬題和聽力出現過的名字"""
    out = {}
    for f in sorted((ROOT / 'mock').glob('*.json')):
        d = json.loads(f.read_text('utf8')); out[f'模擬題第 {d["mock"]} 回'] = names([re.sub(r'[\[\]]', '', q['s']) for q in d['p5']] + [p['text'] for p in d['p6']])
    for f in sorted((ROOT / 'listen').glob('*.json')):
        d = json.loads(f.read_text('utf8')); out[f'聽力第 {d["listen"]} 回'] = names([q['q'] for q in d['p2']] + [o[0] for q in d['p2'] for o in q['opts']] + [l[1] for k in ('p3', 'p4') for s in d[k] for l in s['lines']])
    return {k: v - COMMON for k, v in out.items()}

def check_more(d, name, old, used):
    """第 2 回起：選項長度、星期和日期、題目引用的字，以及和前面各回不重複。old 是前面各回，used 是模擬題和聽力用過的名字"""
    bad = []; err = lambda s: bad.append(f'{name}：{s}'); grams = lambda t: {tuple(w[i:i + 6]) for w in [words(t)] for i in range(len(w) - 5)}; no = long = free = 0
    for i, s in enumerate(d['sets'], 1):
        days = {((DAYS.index(w) - date(2001, MONTHS.index(m) + 1, int(n)).weekday()) % 7) for x in s['docs'] for w, m, n in re.findall(rf"({'|'.join(DAYS)}),? ({'|'.join(MONTHS)}) (\d+)", x['text'])}
        if len(days) > 1: err(f'第 {i} 組的日期和星期前後不一致')
        for q in s['qs']:
            no += 1; n = [len(o[0]) for o in q['opts']]; a = n.pop(q['a'])
            if q['t'] != '句子插入':
                free += 1; long += a > max(n)
                if a > 1.35 * max(n) + 2 or a < 0.65 * min(n) - 2: err(f'第 {no} 題的正確答案比其他選項長很多或短很多')
            if m := re.search(r'(?:word|phrase) "(.+?)" in paragraph (\d)', q['q']):
                k = q['at'][0][0]; body = [p for p in s['docs'][k]['text'].split('\n\n') if not re.match(r'(To|From|Name): |(Dear|Hello|Hi)\b.*,$', p) and len(p.split()) > 11]
                if q['t'] != '字義' or int(m[2]) > len(body) or m[1] not in body[int(m[2]) - 1] or m[1] not in q['at'][0][1]: err(f'第 {no} 題問的字不在第 {m[2]} 段')
            elif q['t'] == '字義': err(f'第 {no} 題沒有寫出要問哪個字')
            if m := re.search(r'At (\d+:\d+ [AP]\.M\.), .*writes, "(.+?)"', q['q']):
                if not any(p.split('\n')[0].endswith(f'({m[1]})') and m[2] in p for p in s['docs'][0]['text'].split('\n\n')): err(f'第 {no} 題引用的訊息和時間對不上')
    if long > 0.35 * free: err(f'有 {long} 題的正確答案最長，太多了')
    mine = texts(d); who = names([t for _, t in mine]) - COMMON; opts = lambda d: {' '.join(words(o[0])) for q in asked(d) if q['t'] != '句子插入' for o in q['opts'] if len(words(o[0])) >= 4}
    for k, v in used.items():
        if x := sorted(who & v): err(f'和{k}用了相同的名字：{"、".join(x)}')
    for o in old:
        k = f'閱讀第 {o["read"]} 回'; theirs = [t for _, t in texts(o)]
        if x := sorted(who & names(theirs)): err(f'和{k}用了相同的名字：{"、".join(x)}')
        have = {' '.join(words(x)) for t in theirs for x in sents(t)}; seen6 = set().union(*map(grams, theirs))
        for at, t in mine:
            for x in sents(t):
                if len(words(x)) >= 4 and ' '.join(words(x)) in have: err(f'{at}和{k}有相同的句子：{x}')
            for g in sorted(grams(t) & seen6): err(f'{at}和{k}有相同的六個字：{" ".join(g)}')
        for x in sorted(opts(d) & opts(o)): err(f'有選項和{k}相同：{x}')
        if x := {s['title'] for s in d['sets']} & {s['title'] for s in o['sets']}: err(f'標題和{k}相同：{"、".join(x)}')
    return bad

def main():
    bad = []; seen = {}; old = []; used = others(); files = sorted((ROOT / 'read').glob('*.json'))
    for i, f in enumerate(files, 1):
        d = json.loads(f.read_text('utf8'))
        if f.name != f'{i:03}.json' or d['read'] != i: bad.append(f'read/{f.name}：檔名和回數要從 001 開始連續')
        bad += check(d, f'read/{f.name}', seen)
        if i > 1: bad += check_more(d, f'read/{f.name}', old, used)
        old.append(d)
    n = Counter(q['t'] for d in old for q in asked(d))
    if len(old) > 2: bad += [f'各回合計「{t}」只有 {n[t]} 題，至少要 12 題' for t in TYPES if n[t] < 12]
    if '--types' in sys.argv: print('　'.join(f'{t} {n[t]}' for t in TYPES))
    print('\n'.join(bad) or f'閱讀題 {len(files)} 回通過'); return not bad

if __name__ == '__main__': sys.exit(0 if main() else 1)
