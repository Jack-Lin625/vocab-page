"""檢查聽力題 Part 2～4：python tools/check_listen.py（check_round.py 檢查全部檔案時也會一起執行）。"""
import json, re, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
P2_TYPES = ['Wh 問句', 'Yes/No 問句', '選擇問句', '附加與否定問句', '請求與建議', '直述句']
TYPES = ['主旨', '細節', '推論', '說話者意圖', '下一步']
KINDS = ['telephone message', 'announcement', 'advertisement', 'excerpt from a meeting', 'broadcast', 'tour information', 'speech', 'recorded message', 'talk', 'podcast']
en = lambda s: isinstance(s, str) and bool(s.strip()) and not CJK.search(s)
zh = lambda s: isinstance(s, str) and bool(CJK.search(s))

def spread(l, k):
    """答案位置：各位置的題數最多差 1，不能連續四題相同"""
    n = Counter(l); return max(n[i] for i in range(k)) - min(n[i] for i in range(k)) <= 1 and all(len(set(l[i:i + 4])) > 1 for i in range(len(l) - 3))

# 第 2 回起才檢查的規則。第 1 回已經發布，不能改
SAY = set('estimate estimates record records present presents object objects project projects produce contract contracts permit permits conduct conflict conflicts content contest contrast convert desert refund refunds refuse reject resume separate graduate graduates duplicate deliberate moderate alternate appropriate associate advocate live lives lead leads read close tear tears wind winds wound bow bows row rows bass dove sewer upset invalid perfect progress protest research address survey insert suspect transfer transport update updates export import increase increases decrease discount excuse house learned'.split())
COMMON = set('I Web Good Hi Hello Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Human Resources Street Park Park\'s Center Main City Community College Professor English'.split())
words = lambda s: re.findall(r"[a-z]+(?:['-][a-z]+)*", s.lower())
sents = lambda s: [x for x in re.split(r'(?<=[.!?])\s+', s) if x]

def heard(d):
    """會唸出來的文字：[(位置, 文字)]"""
    out = [(f'第 {i} 題', t) for i, q in enumerate(d['p2'], 1) for t in [q['q'], *(o[0] for o in q['opts'])]]; no = 25
    for part in (3, 4):
        for i, s in enumerate(d[f'p{part}'], 1):
            out += [(f'Part {part} 第 {i} 段', l[1]) for l in s['lines']]
            for q in s['qs']: no += 1; out.append((f'第 {no} 題', q['q']))
    return out

def names(d):
    """句子中間大寫開頭的字：人名、公司名和地名"""
    return {re.sub(r"'s$", '', w) for _, t in heard(d) for x in sents(t) for w in re.findall(r"(?<=[a-z,] )[A-Z][a-z]+(?:'s)?", x)} - COMMON

def check_more(d, name, old):
    """第 2 回起：發音、選項長度、每種題型都要有，以及和前面各回不重複。old 是前面各回"""
    bad = []; err = lambda s: bad.append(f'{name}：{s}'); grams = lambda t: {tuple(w[i:i + 6]) for w in [words(t)] for i in range(len(w) - 5)}
    for at, t in heard(d):
        if x := sorted(SAY & set(words(t))): err(f'{at}有語音容易唸錯的字：{"、".join(x)}')
        if x := re.findall(r'\b[A-Z]{2,}\b|\b[ap]\.m\.|\b(?:Mr|Ms|Mrs|Dr|St)\.|\d+', t): err(f'{at}有縮寫或阿拉伯數字：{"、".join(x)}')
    groups = [('Part 2', 0.55, d['p2']), ('Part 3、4', 0.35, [q for k in ('p3', 'p4') for s in d[k] for q in s['qs']])]; no = 0
    for part, most, qs in groups:
        long = 0
        for q in qs:
            no += 1; n = [len(o[0]) for o in q['opts']]; a = n.pop(q['a']); long += a > max(n)
            if a > 1.35 * max(n) + 2 or a < 0.65 * min(n) - 2: err(f'第 {no} 題的正確答案比其他選項長很多或短很多')
        if long > most * len(qs): err(f'{part} 有 {long} 題的正確答案最長，太多了')
    for t, k in Counter(' '.join(words(q['q'])) for q in groups[1][2]).items():
        if k > 1: err(f'有 {k} 題的問法相同：{t}')
    for t in P2_TYPES + TYPES:
        if not any(q['t'] == t for _, _, qs in groups for q in qs): err(f'沒有「{t}」')
    for o in old:
        who = f'第 {o["listen"]} 回'; mine, theirs = heard(d), heard(o)
        if x := sorted(names(d) & names(o)): err(f'和{who}用了相同的名字：{"、".join(x)}')
        have = {' '.join(words(x)) for _, t in theirs for x in sents(t)}; seen6 = set().union(*(grams(t) for _, t in theirs))
        for at, t in mine:
            for x in sents(t):
                if len(words(x)) >= 4 and ' '.join(words(x)) in have: err(f'{at}和{who}有相同的句子：{x}')
            if t.endswith(('?', '"')) and not at.startswith('Part') and int(at.split()[1]) > 25: continue # 題目的固定問法，例如 What does the man mean when he says，只要求整句不同
            for g in sorted(grams(t) & seen6): err(f'{at}和{who}有相同的六個字：{" ".join(g)}')
    return bad

def check(d, name, seen):
    """回傳一回題目的錯誤清單"""
    bad = []; err = lambda s: bad.append(f'{name}：{s}'); no = 0
    if [len(d[k]) for k in ('p2', 'p3', 'p4')] != [25, 13, 10]: err('要有 Part 2 共 25 題、Part 3 共 13 段、Part 4 共 10 段')
    def once(text, what):
        key = ' '.join(re.findall(r'[a-z0-9]+', text.lower()))
        if key in seen: err(f'{what}和{seen[key]}重複')
        seen[key] = f'{name}的{what}'
    for q in d['p2']:
        no += 1; at = f'第 {no} 題'; once(q['q'], at)
        if q['t'] not in P2_TYPES or q['who'] not in ('M', 'W') or not en(q['q']) or not zh(q['zh']): err(f'{at}的題型、說話的人、題目或翻譯有誤')
        if len(q['opts']) != 3 or len({o[0].lower() for o in q['opts']}) != 3 or q['a'] not in range(3): err(f'{at}要有三個不同的回應和一個答案')
        if any(len(o) != 3 or not en(o[0]) or not zh(o[1]) or not zh(o[2]) for o in q['opts']): err(f'{at}的每個回應都要有英文、中文和解說')
    for part, k in ((3, 'p3'), (4, 'p4')):
        for i, s in enumerate(d[k], 1):
            what = f'Part {part} 第 {i} 段'; lines, who = s['lines'], {l[0] for l in s['lines']}
            if not zh(s['title']) or any(len(l) != 3 or not en(l[1]) or not zh(l[2]) for l in lines): err(f'{what}要有中文標題，每一句都要有英文和中文')
            if who != {'M', 'W'} if part == 3 else len(who) != 1 or not who <= {'M', 'W'}: err(f'{what}說話的人有誤')
            if part == 3 and any(a[0] == b[0] for a, b in zip(lines, lines[1:])): err(f'{what}的兩個人要輪流說話')
            if (s.get('kind') in KINDS) != (part == 4): err(f'{what}的類型有誤')
            words = sum(len(l[1].split()) for l in lines); once(' '.join(l[1] for l in lines), what)
            if not 70 <= words <= 160: err(f'{what}有 {words} 個字，要在 70～160')
            if len(s['qs']) != 3: err(f'{what}要有 3 題')
            span = {}
            for q in s['qs']:
                no += 1; at = f'第 {no} 題'
                if q['t'] not in TYPES or not en(q['q']) or not zh(q['zh']): err(f'{at}的題型、題目或翻譯有誤')
                if len(q['opts']) != 4 or len({o[0].lower() for o in q['opts']}) != 4 or q['a'] not in range(4): err(f'{at}要有四個不同的選項和一個答案')
                if any(len(o) != 2 or not en(o[0]) or not zh(o[1]) for o in q['opts']): err(f'{at}的選項要用英文，解說要用中文')
                for t in re.findall(r'says, "(.+?)"', q['q']):
                    if not any(t.lower() in l[1].lower() for l in lines): err(f'{at}引用的句子不在逐字稿裡')
                if not q['at']: err(f'{at}沒有標出答案在哪一句')
                for n, t in q['at']:
                    text = lines[n][1] if n in range(len(lines)) else ''
                    if text.count(t) != 1: err(f'{at}標的句子在第 {n + 1} 句話要剛好出現一次：{t}'); continue
                    span.setdefault(n, set()).add((text.index(t), text.index(t) + len(t)))
            for l in map(sorted, span.values()):
                if any(a[1] > b[0] for a, b in zip(l, l[1:])): err(f'{what}標的句子互相重疊')
    if no != 94: err(f'共 {no} 題，要 94 題')
    if not spread([q['a'] for q in d['p2']], 3): err('Part 2 正確答案的位置不平均，或連續四題相同')
    if not spread([q['a'] for k in ('p3', 'p4') for s in d[k] for q in s['qs']], 4): err('Part 3、4 正確答案的位置不平均，或連續四題相同')
    return bad

def main():
    bad = []; seen = {}; old = []; files = sorted((ROOT / 'listen').glob('*.json'))
    for i, f in enumerate(files, 1):
        d = json.loads(f.read_text('utf8'))
        if f.name != f'{i:03}.json' or d['listen'] != i: bad.append(f'listen/{f.name}：檔名和回數要從 001 開始連續')
        bad += check(d, f'listen/{f.name}', seen)
        if i > 1: bad += check_more(d, f'listen/{f.name}', old)
        old.append(d)
    n = Counter(q['t'] for d in old for l in [d['p2'], *(s['qs'] for k in ('p3', 'p4') for s in d[k])] for q in l)
    if len(old) > 2: bad += [f'各回合計「{t}」只有 {n[t]} 題，至少要 8 題，弱點分析才能排名' for t in P2_TYPES + TYPES if n[t] < 8]
    if '--types' in sys.argv: print('　'.join(f'{t} {n[t]}' for t in P2_TYPES + TYPES))
    print('\n'.join(bad) or f'聽力題 {len(files)} 回通過'); return not bad

if __name__ == '__main__': sys.exit(0 if main() else 1)
