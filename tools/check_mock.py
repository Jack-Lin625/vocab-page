"""檢查模擬題：python tools/check_mock.py（check_round.py 檢查全部檔案時也會一起執行）。"""
import json, re, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
TYPES = ['詞性', '時態語態', '介系詞', '連接詞', '代名詞', '單字', '選句']

def check(d, name, words, seen):
    """回傳一回題目的錯誤清單"""
    bad = []; err = lambda s: bad.append(f'{name}：{s}')
    p5, p6 = d['p5'], d['p6']; qs = [*p5, *(q for p in p6 for q in p['qs'])]
    if len(p5) != 30: err(f'Part 5 要有 30 題，現在 {len(p5)} 題')
    if len(p6) != 4 or any(len(p['qs']) != 4 for p in p6): err('Part 6 要有 4 篇，每篇 4 題')
    if {q['t'] for q in p5} != set(TYPES[:-1]): err('Part 5 要包含六種考點')
    for i, q in enumerate(qs, 1):
        opts = [o[0] for o in q['opts']]
        if q['t'] not in TYPES or not CJK.search(q['tip']): err(f'第 {i} 題的考點有誤')
        if len(opts) != 4 or len({o.lower() for o in opts}) != 4 or q['a'] not in range(4): err(f'第 {i} 題要有四個不同的選項和一個答案')
        if any(CJK.search(o) or not o.strip() for o in opts): err(f'第 {i} 題的選項有中文或空白')
        if any(not CJK.search(o[2]) or (j != q['a'] and not o[1]) for j, o in enumerate(q['opts'])): err(f'第 {i} 題的解說不完整')
        if any(w not in words for w in q['w']): err(f'第 {i} 題列的單字不在站內：{[w for w in q["w"] if w not in words]}')
    for i, q in enumerate(p5, 1):
        if re.findall(r'\[(.+?)\]', q['s']) != [q['opts'][q['a']][0]]: err(f'第 {i} 題句子裡的 [答案] 和選項不同')
        if CJK.search(q['s']) or not CJK.search(q['zh']): err(f'第 {i} 題的句子要用英文，翻譯要用中文')
        key = ' '.join(re.findall(r"[a-z0-9']+", q['s'].lower()))
        if key in seen: err(f'第 {i} 題和{seen[key]}重複')
        seen[key] = f'{name}第 {i} 題'
    for i, p in enumerate(p6, 1):
        if re.findall(r'\[(\d)\]', p['text']) != list('1234'): err(f'第 {i} 篇要依序有 [1] 到 [4]')
        if [q['t'] for q in p['qs']].count('選句') != 1: err(f'第 {i} 篇要剛好有一題選句子')
        if CJK.search(p['text']) or not CJK.search(p['zh']) or not CJK.search(p['title']): err(f'第 {i} 篇的短文要用英文，標題和翻譯要用中文')
    n = Counter(q['a'] for q in qs)
    if max(n.values()) - min(n[k] for k in range(4)) > 1: err(f'正確答案的位置不平均：{dict(n)}')
    if any(len({q['a'] for q in qs[i:i + 4]}) == 1 for i in range(len(qs) - 3)): err('連續四題的答案在同一個位置')
    return bad

def main():
    words = {r[0] for r in json.loads((ROOT / 'lists/words.json').read_text('utf8'))}; bad = []; seen = {}; files = sorted((ROOT / 'mock').glob('*.json'))
    for i, f in enumerate(files, 1):
        d = json.loads(f.read_text('utf8'))
        if f.name != f'{i:03}.json' or d['mock'] != i: bad.append(f'mock/{f.name}：檔名和回數要從 001 開始連續')
        bad += check(d, f'mock/{f.name}', words, seen)
    print('\n'.join(bad) or f'模擬題 {len(files)} 回通過'); return not bad

if __name__ == '__main__': sys.exit(0 if main() else 1)
