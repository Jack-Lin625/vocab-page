"""檢查填空劇情的格式：python tools/check_story.py（檢查 stories/ 全部）或加上檔名。加 --hard 會列出答案以外比較難的字，供改寫參考。"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
KINDS = {'mystery': '懸疑', 'campus': '校園', 'office': '職場', 'fantasy': '奇幻'}
POS = {'n.', 'v.', 'adj.', 'adv.'}
PARTS, KEYS, LOW, HIGH = 10, 3, 250, 350  # 每篇幾格、幾個關鍵選擇、玩家讀到的英文字數（不管走哪條路線）
VOWEL = re.compile(r"(hour|honest|honor|honour|heir)", re.I)  # 和 check_round.py 相同的 a／an 規則
CONSONANT = re.compile(r"(uni(?!n|m|de)|unanim|ukrain|use|usa|usu|uti|ute|uto|ura|uri|ubi|eu|ewe|ewer|one\b|one-|ones|once)", re.I)
IRREGULAR = {'quit': ['quit'], 'cater': [], 'rewrite': ['rewrote', 'rewritten']}

def vowel(w): return bool(VOWEL.match(w)) or (w[0].lower() in 'aeiou' and not CONSONANT.match(w))
def plain(s): return ' '.join(re.findall(r"[a-z0-9']+", s.lower()))
def count(s): return len(re.findall(r"[A-Za-z0-9$][A-Za-z0-9'’$,.:-]*", s))
def forms(w):
    """單字的變化形；答案可以寫成其中任何一個"""
    out = {w, w + 's', w + 'es', w + 'ed', w + 'd', w + 'ing', w + w[-1] + 'ed', w + w[-1] + 'ing', *IRREGULAR.get(w, [])}
    if w.endswith('e'): out |= {w[:-1] + 'ing'}
    if w.endswith('y'): out |= {w[:-1] + 'ies', w[:-1] + 'ied'}
    return out

def check(d, n, err, words):
    """檢查一篇；words 是 400 個多益單字的詞性 {單字: [詞性]}。回傳這篇的答案"""
    def text(o, name, where):
        """一段英文和它的中文翻譯；劇情分支和結局裡不能有空格"""
        if not isinstance(o, dict): err(f'{where}缺少{name}'); return ''
        s, zh = o.get('s'), o.get('zh')
        if not isinstance(s, str) or not s.strip() or CJK.search(s): err(f'{where}的{name}英文是空的或出現中文'); return ''
        if not isinstance(zh, str) or not CJK.search(zh): err(f'{where}的{name}缺少中文翻譯')
        if re.search(r'[\[\]<>]', s + str(zh)): err(f'{where}的{name}不能有方括號或 <>')
        return s
    if set(d) != {'story', 'kind', 'title', 'zh', 'scene', 'parts', 'end'}: err(f'欄位應為 story、kind、title、zh、scene、parts、end，現在是 {"、".join(d)}'); return []
    if d['story'] != n: err('story 和檔名不一致')
    if d['kind'] not in KINDS: err(f"不認得的類型 {d['kind']}")
    if CJK.search(d['title']) or not CJK.search(d['zh']) or not CJK.search(d['scene']): err('title 要用英文，zh 和 scene 要用中文')
    if len(d['parts']) != PARTS: err(f"有 {len(d['parts'])} 段，應為 {PARTS}")
    base, turns, answers = 0, [], []
    for i, p in enumerate(d['parts'], 1):
        at = f'第 {i} 格'
        if set(p) - {'turn'} != {'s', 'zh', 'w', 'pos', 'mean', 'why', 'opts'}: err(f'{at}的欄位不對：{"、".join(p)}'); continue
        a = re.findall(r'\[([^\[\]]+)\]', p['s'])
        if len(a) != 1 or p['s'].count('[') != 1 or p['s'].count(']') != 1: err(f'{at}要剛好有一個 [答案]'); continue
        text({'s': p['s'].replace('[', '').replace(']', ''), 'zh': p['zh']}, '內文', at)
        w, a = p['w'], a[0]; answers.append(w); base += count(p['s'])
        if w not in words: err(f'{at}的 {w} 不在 400 個多益單字裡')
        elif p['pos'] not in words[w]: err(f"{at}的詞性 {p['pos']} 和單字檔的 {'、'.join(words[w])} 不同")
        if a.lower() not in forms(w): err(f'{at}的答案 {a} 不是 {w} 的變化形')
        if p['pos'] not in POS: err(f"{at}有不認得的詞性 {p['pos']}")
        if len(p['opts']) != 3 or any(len(o) != 4 for o in p['opts']): err(f'{at}要有三個錯誤選項，每個有單字、詞性、中文、說明'); continue
        opts = [a] + [o[0] for o in p['opts']]
        if len({o.lower() for o in opts}) != 4: err(f'{at}的四個選項要都不同')
        if any(o.lower() in forms(w) for o in opts[1:]): err(f'{at}有選項和答案是同一個字')
        if any(not re.fullmatch(r"[A-Za-z][A-Za-z' -]*", fold(o)) for o in opts): err(f'{at}的選項只能是英文單字')
        if any(o[1] != p['pos'] for o in p['opts']): err(f'{at}的選項詞性和答案不同')
        if any(not CJK.search(x) for x in [p['mean'], p['why'], *[y for o in p['opts'] for y in o[2:]]]): err(f'{at}缺少中文解說')
        for end in ('ed', 'ing'):  # 動詞的選項要用同一種變化形，不能只看字尾就猜到
            if p['pos'] == 'v.' and a.endswith(end) and a != w and any(not o.endswith(end) for o in opts) and end == 'ing': err(f'{at}的動詞選項變化形不一致')
        art = re.search(r'\b(an?)\s+\[', p['s'], re.I)
        if art and any(vowel(o) != (art[1].lower() == 'an') for o in opts): err(f'{at}空格前是 {art[1]}，和某個選項的開頭發音不合')
        rest = plain(re.sub(r'\[.*?\]', ' ', p['s'])).split()
        if any(x in forms(w) for x in rest): err(f'{at}的內文已經出現答案 {w}')
        if 'turn' in p: turns.append((i, count(text(p['turn'], '分支劇情', at))))
    if len(turns) != KEYS: err(f'有 {len(turns)} 個關鍵選擇，應為 {KEYS}')
    if turns and turns[-1][0] == PARTS: err('最後一格不能是關鍵選擇，分支要能接回主線')
    if not isinstance(d['end'], dict) or set(d['end']) != {'good', 'bad'}: err('end 要有 good 和 bad 兩種結局'); return answers
    ends = [count(text(d['end'][k], '結局', k)) for k in ('good', 'bad')]
    if d['end']['good'] == d['end']['bad']: err('兩種結局相同')
    least, most = base + min(ends), base + max(ends) + sum(x[1] for x in turns)
    if least < LOW or most > HIGH: err(f'英文 {least}～{most} 字，每條路線都要在 {LOW}～{HIGH} 字')
    return answers

def fold(s):
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))

def main():
    args = [a for a in sys.argv[1:] if a != '--hard']
    every = sorted((ROOT / 'stories').glob('*.json')); files = [Path(a).resolve() for a in args] or every
    words = {e['w']: e['pos'] for f in sorted((ROOT / 'toeic').glob('*.json')) for e in json.loads(f.read_text(encoding='utf-8'))['words']}
    bad, used, said = [], {}, {}
    load = {}
    for f in {*every, *files}:
        try: load[f] = json.loads(f.read_text(encoding='utf-8'))
        except ValueError as e: bad.append(f'{f.name}: 不是正確的 JSON（{e}）')
    for f in sorted(load):  # 答案和句子不能和其他篇重複，所以每次都讀全部
        for p in load[f].get('parts', []): used.setdefault(p.get('w'), []).append(f.name); said.setdefault(plain(p.get('s', '')), []).append(f.name)
    for f in files:
        if f not in load: continue
        err = lambda m: bad.append(f'{f.name}: {m}')
        try: check(load[f], int(f.stem), err, words)
        except (KeyError, TypeError, ValueError, AttributeError, IndexError) as e: err(f'格式不對（{type(e).__name__}: {e}）')
    bad += [f"{w} 當了 {len(l)} 次答案：{'、'.join(l)}" for w, l in used.items() if len(l) > 1]
    bad += [f"內文重複：{'、'.join(l)}" for l in said.values() if len(l) > 1]
    if [int(f.stem) for f in every] != list(range(1, len(every) + 1)): bad.append('檔名要從 001 開始連號')
    m = re.search(r'^const STORY_FILES = (\d+)', (ROOT / 'index.html').read_text(encoding='utf-8'), re.M)
    if m and int(m[1]) != len(every): bad.append(f'index.html 的 STORY_FILES 是 {m[1]}，但有 {len(every)} 個檔案')
    kinds = {k: sum(load[f].get('kind') == k for f in every if f in load) for k in KINDS}
    if '--hard' in sys.argv: hard(load, files)
    print('\n'.join(bad) or f"{len(files)} 篇故事都通過（{'、'.join(f'{KINDS[k]} {n}' for k, n in kinds.items())}，共 {sum(len(l) for l in used.values())} 個答案）")
    return bool(bad)

def hard(load, files):
    """答案以外、詞頻在 2500 名之後的字。人名不在字典裡，所以也會列出來"""
    rank = {}
    for f in sorted((ROOT / 'dict').glob('?.json')):
        for r in json.loads(f.read_text(encoding='utf-8')): rank[r[0]] = (r[12] if len(r) > 12 else 0, r[14] if len(r) > 14 else '')
    for f in files:
        d, out = load[f], set()
        for s in [re.sub(r'\[.*?\]', '', p['s']) for p in d['parts']] + [p['turn']['s'] for p in d['parts'] if 'turn' in p] + [d['end'][k]['s'] for k in d['end']]:
            for w in re.findall(r"[a-z]+", s.replace("'s", '').replace("n't", '').lower()):
                r, b = rank.get(w, (0, '')); r = min([x for x in (r, rank.get(b, (0, ''))[0]) if x] or [0])
                if not r or r > 2500: out.add(f'{w}({r or "?"})')
        print(f.name, ' '.join(sorted(out)))

if __name__ == '__main__': sys.exit(main())
