"""檢查 Part 7 閱讀題：python tools/check_read.py（check_round.py 檢查全部檔案時也會一起執行）。"""
import json, re, sys
from collections import Counter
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

def main():
    bad = []; seen = {}; files = sorted((ROOT / 'read').glob('*.json'))
    for i, f in enumerate(files, 1):
        d = json.loads(f.read_text('utf8'))
        if f.name != f'{i:03}.json' or d['read'] != i: bad.append(f'read/{f.name}：檔名和回數要從 001 開始連續')
        bad += check(d, f'read/{f.name}', seen)
    print('\n'.join(bad) or f'閱讀題 {len(files)} 回通過'); return not bad

if __name__ == '__main__': sys.exit(0 if main() else 1)
