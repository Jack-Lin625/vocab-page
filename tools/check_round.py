"""檢查每輪單字檔的格式：python tools/check_round.py（檢查全部）或加上檔名。"""
import json, re, sys
from pathlib import Path

CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
root = Path(__file__).resolve().parent.parent / 'rounds'
files = [Path(f) for f in sys.argv[1:]] or sorted(root.glob('*.json'))
bad, seen = [], {}
csv = root.parent / 'ngsl_1001_2809.csv'
ngsl = dict(l.split(',') for l in csv.read_text(encoding='utf-8-sig').split()) if csv.exists() else {}
for f in files:
    data = json.loads(f.read_text(encoding='utf-8'))
    words = data['words']
    if data['round'] != int(f.stem): bad.append(f'{f.name}: round 和檔名不一致')
    if len(words) != 20: bad.append(f'{f.name}: 有 {len(words)} 個字，應為 20')
    for e in words:
        w = e.get('w', '?')
        err = lambda m: bad.append(f'{f.name} {w}: {m}')
        if w in seen: err(f'和 {seen[w]} 重複')
        seen[w] = f.name
        lost = [k for k in ('w', 'list', 'rank', 'pos', 'us', 'uk', 'zh', 'col', 'ex', 'quiz') if not e.get(k)]
        if lost: err('缺少 ' + '、'.join(lost)); continue
        if ngsl and e['list'] == 'NGSL' and ngsl.get(str(e['rank'])) != w: err('排名和字表不一致')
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
        if any(CJK.search(t) for t in [q['s'], *opts]): err('題目或選項出現中文')
        if q['s'] in [x[0] for x in e['ex']]: err('題目和卡片例句相同')
        if any(len(o) != 4 or not o[1] or not CJK.search(o[2]) or not CJK.search(o[3]) for o in q['opts']): err('選項解析不完整')
        if any(o[1] != e['pos'][0] for o in q['opts']): err('選項詞性和答案不同')
        if not CJK.search(q.get('why', '')): err('缺少正確答案的說明')
        if not CJK.search(q.get('zh', '')): err('題目缺少中文翻譯')
print('\n'.join(bad) or f'{len(files)} 個檔案都通過')
sys.exit(bool(bad))
