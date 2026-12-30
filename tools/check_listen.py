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
    bad = []; seen = {}; files = sorted((ROOT / 'listen').glob('*.json'))
    for i, f in enumerate(files, 1):
        d = json.loads(f.read_text('utf8'))
        if f.name != f'{i:03}.json' or d['listen'] != i: bad.append(f'listen/{f.name}：檔名和回數要從 001 開始連續')
        bad += check(d, f'listen/{f.name}', seen)
    print('\n'.join(bad) or f'聽力題 {len(files)} 回通過'); return not bad

if __name__ == '__main__': sys.exit(0 if main() else 1)
