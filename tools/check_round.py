"""檢查每輪單字檔的格式：python tools/check_round.py（檢查全部）或加上檔名。"""
import json, re, sys
from pathlib import Path

CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
POS = {'n.': '名詞', 'v.': '動詞', 'adj.': '形容詞', 'adv.': '副詞', 'prep.': '介系詞', 'conj.': '連接詞', 'pron.': '代名詞', 'det.': '限定詞', 'aux.': '助動詞', 'num.': '數詞', 'int.': '感嘆詞'}
VOWEL = re.compile(r"(hour|honest|honor|honour|heir)", re.I)  # 字母 h 不發音，開頭是母音
CONSONANT = re.compile(r"(uni(?!n|m|de)|unanim|ukrain|use|usa|usu|uti|ute|uto|ura|uri|ubi|eu|ewe|ewer|one\b|one-|ones|once)", re.I)  # 開頭是 /j/ 或 /w/
LETTERS = set('AEFHILMNORSX')  # 縮寫逐字母唸時，開頭是母音的字母，例如 an MRI
def vowel(word):
    """開頭的發音是不是母音（決定用 an 還是 a）"""
    if re.fullmatch(r'[A-Z]{2,}s?', word): return word[0] in LETTERS
    return bool(VOWEL.match(word)) or (word[0].lower() in 'aeiou' and not CONSONANT.match(word))
def plain(s):
    """去掉標記、標點和大小寫，用來比對重複的句子"""
    return ' '.join(re.findall(r"[a-z0-9']+", s.lower()))

root = Path(__file__).resolve().parent.parent / 'rounds'
files = [Path(f) for f in sys.argv[1:]] or sorted(root.glob('*.json'))
bad, seen, said = [], {}, {}
csv = root.parent / 'ngsl_1001_2809.csv'
ngsl = dict(l.split(',') for l in csv.read_text(encoding='utf-8-sig').split()) if csv.exists() else {}
LAST = -(-len(ngsl) // 20); REST = len(ngsl) - 20 * (LAST - 1)  # 字表最後一輪可以不滿 20 字，其他輪一律 20 字
for f in files:
    data = json.loads(f.read_text(encoding='utf-8'))
    words = data['words']
    if data['round'] != int(f.stem): bad.append(f'{f.name}: round 和檔名不一致')
    need = REST if ngsl and data['round'] == LAST else 20
    if len(words) != need: bad.append(f'{f.name}: 有 {len(words)} 個字，應為 {need}')
    for e in words:
        w = e.get('w', '?')
        err = lambda m: bad.append(f'{f.name} {w}: {m}')
        if w in seen: err(f'和 {seen[w]} 重複')
        seen[w] = f.name
        lost = [k for k in ('w', 'list', 'rank', 'pos', 'us', 'uk', 'zh', 'col', 'ex', 'quiz') if not e.get(k)]
        if lost: err('缺少 ' + '、'.join(lost)); continue
        if ngsl and e['list'] == 'NGSL' and ngsl.get(str(e['rank'])) != w: err('排名和字表不一致')
        for i, p in enumerate(e['pos']):
            if p not in POS: err(f'不認得的詞性 {p}')
            elif i and not re.search('（(?:[^（）]*[、，])?' + POS[p] + '(?:[、，][^（）]*)?）(?:（[^（）]*）)?[^；（]', e['zh']): err(f'詞性 {p} 沒有對應的中文')
        if not re.match('[^（]|（(?!' + '|'.join(POS.values()) + ')', e['zh']): err('中文要先寫第一個詞性的意思')
        if len(e['col']) < 2: err('搭配詞少於 2 個')
        if len(e['ex']) < 2: err('例句少於 2 句')
        for x in e['ex'] + e['col']:
            if CJK.search(x[0]) or not CJK.search(x[1]): err(f'英文或中文欄位有誤：{x[0]}')
        for x in e['ex']:
            if len(re.findall(r'\[.+?\]', x[0])) != 1: err(f'例句要剛好標出一個目標單字：{x[0]}')
        q = e['quiz']
        a = re.findall(r'\[(.+?)\]', q['s'])
        if len(a) != 1: err('題目要剛好有一個 [答案]'); continue
        opts = a + [o[0] for o in q['opts']]
        if len(q['opts']) != 3 or len({o.lower() for o in opts}) != 4: err('要有四個不同的選項')
        art = re.search(r'\b(an?)\s+\[', q['s'], re.I)
        if art:
            for o in opts:
                if vowel(o) != (art[1].lower() == 'an'): err(f'空格前是 {art[1]}，和選項 {o} 的開頭發音不合')
        key = plain(q['s'])
        if key in said: err(f'題目和 {said[key]} 的題目重複')
        said[key] = f'{f.name} {w}'
        if any(CJK.search(t) for t in [q['s'], *opts]): err('題目或選項出現中文')
        if q['s'] in [x[0] for x in e['ex']]: err('題目和卡片例句相同')
        if any(len(o) != 4 or not o[1] or not CJK.search(o[2]) or not CJK.search(o[3]) for o in q['opts']): err('選項解析不完整')
        if any(o[1] != e['pos'][0] for o in q['opts']): err('選項詞性和答案不同')
        if not CJK.search(q.get('why', '')): err('缺少正確答案的說明')
        if not CJK.search(q.get('zh', '')): err('題目缺少中文翻譯')
print('\n'.join(bad) or f'{len(files)} 個檔案都通過')
sys.exit(bool(bad))
