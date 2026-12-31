"""檢查每輪單字檔的格式：python tools/check_round.py（檢查 rounds/ 和 toeic/ 全部）或加上檔名。"""
import hashlib, json, re, sys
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

def label(f):
    """兩個資料夾的檔名相同，toeic/ 的要加上資料夾名稱才分得出來"""
    return 'toeic/' + f.name if f.parent.name == 'toeic' else f.name

def check(e, q, name, f, err):
    """檢查一題克漏字；quiz 和 quiz2 用同一套規則"""
    w = e['w']
    a = re.findall(r'\[(.+?)\]', q['s'])
    if len(a) != 1: return err(f'{name}要剛好有一個 [答案]')
    opts = a + [o[0] for o in q['opts']]
    if len(q['opts']) != 3 or len({o.lower() for o in opts}) != 4: err(f'{name}要有四個不同的選項')
    art = re.search(r'\b(an?)\s+\[', q['s'], re.I)
    if art:
        for o in opts:
            if vowel(o) != (art[1].lower() == 'an'): err(f'{name}空格前是 {art[1]}，和選項 {o} 的開頭發音不合')
    key, me = plain(q['s']), (label(f), w, name)
    same = [x for x in said.get(key, []) if x != me]
    if same: err(f'{name}和 {same[0][0]} {same[0][1]} 的{same[0][2]}重複')
    if any(CJK.search(t) for t in [q['s'], *opts]): err(f'{name}或選項出現中文')
    if q['s'] in [x[0] for x in e['ex']]: err(f'{name}和卡片例句相同')
    if any(len(o) != 4 or not o[1] or not CJK.search(o[2]) or not CJK.search(o[3]) for o in q['opts']): err(f'{name}的選項解析不完整')
    if any(o[1] != e['pos'][0] for o in q['opts']): err(f'{name}的選項詞性和答案不同')
    if not CJK.search(q.get('why', '')): err(f'{name}缺少正確答案的說明')
    if not CJK.search(q.get('zh', '')): err(f'{name}缺少中文翻譯')

root = Path(__file__).resolve().parent.parent / 'rounds'
toeic = root.parent / 'toeic'  # 多益單字，格式和 rounds/ 相同
every = [*sorted(root.glob('*.json')), *sorted(toeic.glob('*.json'))]
files = [Path(f).resolve() for f in sys.argv[1:]] or every
bad, seen, said, cards = [], {}, {}, {}
second = missing = 0
home = {}  # 每個字出現在哪些檔案
for f in {p.resolve() for p in [*every, *files]}:  # 只檢查一個檔案時，也要和其他輪比對重複
    for e in json.loads(f.read_text(encoding='utf-8'))['words']:
        home.setdefault(e.get('w', '?').lower(), set()).add(label(f))
        for k, name in (('quiz', '題目'), ('quiz2', '第二題')):
            if isinstance(e.get(k), dict) and e[k].get('s'): said.setdefault(plain(e[k]['s']), []).append((label(f), e.get('w', '?'), name))
        for x in e.get('ex') or []: cards.setdefault(plain(x[0]), f"{label(f)} {e.get('w', '?')}")
csv = root.parent / 'ngsl_1001_2809.csv'
ngsl = dict(l.split(',') for l in csv.read_text(encoding='utf-8-sig').split()) if csv.exists() else {}
tcsv = root.parent / 'tsl_top1250.csv'
tsl = dict(l.split(',') for l in tcsv.read_text(encoding='utf-8-sig').splitlines()) if tcsv.exists() else {}
LAST = -(-len(ngsl) // 20); REST = len(ngsl) - 20 * (LAST - 1)  # 字表最後一輪可以不滿 20 字，其他輪一律 20 字
for f in files:
    data = json.loads(f.read_text(encoding='utf-8'))
    words, is_toeic, name = data['words'], f.parent.name == 'toeic', label(f)
    if data['round'] != int(f.stem): bad.append(f'{name}: round 和檔名不一致')
    need = min(20, len(tsl) - 20 * (data['round'] - 1)) if is_toeic and tsl else REST if ngsl and data['round'] == LAST and not is_toeic else 20
    if len(words) != need: bad.append(f'{name}: 有 {len(words)} 個字，應為 {need}')
    if is_toeic:  # 多益單字要照官方排名，每個字都要有兩題
        want = list(tsl.items())[20 * (data['round'] - 1):20 * data['round']]
        if [(str(e.get('rank')), e.get('w')) for e in words] != want: bad.append(f'{name}: 單字或順序和 tsl_top1250.csv 不一致')
    for e in words:
        w = e.get('w', '?')
        err = lambda m: bad.append(f'{name} {w}: {m}')
        if w in seen: err(f'和 {seen[w]} 重複')
        seen[w] = name
        other = sorted(x for x in home[w.lower()] if (x[:6] == 'toeic/') != is_toeic)
        if other: err(f"和 {'、'.join(other)} 重複")
        lost = [k for k in ('w', 'list', 'rank', 'pos', 'us', 'uk', 'zh', 'col', 'ex', 'quiz') if not e.get(k)]
        if lost: err('缺少 ' + '、'.join(lost)); continue
        if is_toeic and e['list'] != 'TSL': err('list 應為 TSL')
        if is_toeic and 'quiz2' not in e: err('缺少 quiz2')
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
        check(e, e['quiz'], '題目', f, err)
        if 'quiz2' in e:
            second += 1
            q2 = e['quiz2']
            if not isinstance(q2, dict) or not all(q2.get(k) for k in ('s', 'opts')): err('第二題的格式不完整'); continue
            check(e, q2, '第二題', f, err)
            if plain(q2['s']) in cards: err(f"第二題和 {cards[plain(q2['s'])]} 的例句重複")
    have = sum('quiz2' in e for e in words)
    if 0 < have < len(words): bad.append(f"{name}: 只有 {have} 個字有 quiz2，同一輪要全部寫完：缺 {'、'.join(e.get('w', '?') for e in words if 'quiz2' not in e)}")
    missing += len(words) - have
if missing: print(f'還沒寫 quiz2：{missing} 個字（已寫 {second} 個）')
print('\n'.join(bad) or f'{len(files)} 個檔案都通過')
site = json.loads(re.search(r'^const SITE = (.*?);\r?$', (root.parent / 'sw.js').read_text(encoding='utf-8'), re.M)[1])['files']
if any(site.get(f'{f.parent.name}/{f.name}') != hashlib.sha256(f.read_bytes().replace(b'\r', b'')).hexdigest()[:16] for f in every):
    print('單字檔改過：發布前要執行 node tools/build_sw.mjs，使用者才會拿到新版')
import check_mock, check_read, check_listen
if len(sys.argv) < 2 and not check_mock.main(): bad.append('mock')
if len(sys.argv) < 2 and not check_read.main(): bad.append('read')
if len(sys.argv) < 2 and not check_listen.main(): bad.append('listen')
sys.exit(bool(bad))
