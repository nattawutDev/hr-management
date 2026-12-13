"""Parse the SA's two flow files into the JSON the recruitment module runs on.

Box text, lanes, routes, conditions and open issues come from the SA's HTML; nothing is retyped.
Scope: channel (ก), boxes A01-A24 and B01-B37, and channel (ข), the competitive exam, by the boxes the SA marks
"Flow เดิม": A25-A34 and B38-B42 (the SA, 11 Dec 2569: follow these boxes until สป.กค. sends the new flow). The single
boxes of channels (ค) and (ง), A35-A38, stay out: their flows are still awaited.

Usage (from poc/):  pnpm flow:build
"""
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'apps', 'api', 'src', 'modules', 'recruitment', 'flow', 'sa-flow.json')
LANES = [('div', 'กอง'), ('hr', 'ส่วนบริหารงานบุคคล'), ('head', 'หัวหน้าส่วนราชการ'), ('owner', 'ส่วนราชการเจ้าของบัญชี'),
         ('board', 'คณะกรรมการ'), ('cand', 'ผู้สมัคร'), ('ocsc', 'สำนักงาน ก.พ.'), ('sys', 'ระบบ')]


def clean(raw):
    raw = re.sub(r'<b[^>]*>', '\x01', raw).replace('</b>', '\x02')
    txt = html.escape(html.unescape(re.sub(r'<[^>]+>', '', raw)), quote=False)
    return re.sub(r'\s+', ' ', txt.replace('\x01', '<b>').replace('\x02', '</b>')).strip()


def plain(s):
    return re.sub(r'<[^>]+>', '', s)


def ids(s):
    return re.findall(r'\b[AB]\d{2}\b', plain(s))


def parse(path, ph):
    s = open(path, encoding='utf-8').read()
    svg = re.search(r'<svg.*?</svg>', s, re.S).group(0)
    body = re.sub(r'<style>.*?</style>|<script>.*?</script>', '', s, flags=re.S).replace(svg, '')
    code = clean(re.search(r'<span class="code">(.*?)</span>', body, re.S).group(1))
    tables = {}
    for sec in re.findall(r'<section>(.*?)</section>', body, re.S):
        h2 = re.search(r'<h2>(.*?)</h2>', sec, re.S).group(1)
        key = clean(re.sub(r'<small>.*?</small>', '', h2, flags=re.S)).split('.')[0].strip()
        rows = re.findall(r'<tr[^>]*>(.*?)</tr>', sec, re.S)
        tables[key] = [re.findall(r'<td[^>]*>(.*?)</td>', r, re.S) for r in rows[1:]]
    kinds = {}
    for g in re.findall(r'<g ([^>]*data-step="[^"]+"[^>]*)>', svg):
        a = dict(re.findall(r'([a-z\-]+)="([^"]*)"', g))
        kinds[a['data-step']] = (a.get('data-kind', 'step'), a.get('data-tag', ''))

    steps = []
    for c in tables['3']:
        sid = clean(c[0])
        spk = re.search(r'(\d+)', clean(c[1]))
        # "Flow เดิม" is the SA's mark on a box of the earlier flow: kept as a flag, not as part of the box's text
        legacy = bool(re.search(r'<span class="?old"?>', c[2]))
        text = clean(re.sub(r'<span class="?(?:orig|old)"?>.*?</span>', '', c[2], flags=re.S))
        lane = clean(c[3])
        kind, tagk = kinds.get(sid, ('step', ''))
        steps.append({
            'id': sid, 'ph': ph, 'spk': int(spk.group(1)) if spk else None, 'text': text, 'lane': lane,
            'lk': next((k for k, m in LANES if lane.startswith(m)), 'sys'),
            'sym': clean(c[4]), 'next': clean(c[5]), 'tag': clean(c[6]), 'kind': kind,
            'pend': kind == 'pend' or tagk == '?' or 'รอยืนยัน' in text, 'legacy': legacy,
        })
    t1 = {}
    for c in tables['1']:
        n = int(re.search(r'(\d+)', clean(c[0])).group(1))
        t1[n] = {'orig': clean(c[1]), 'rule': clean(c[5]), 'cond': clean(c[6])}
    issues = []
    for c in tables['4']:
        about = plain(clean(c[1]))
        boxes = ids(about)
        m = re.search(r'ขั้นตอนที่\s*([\d ,–-]+)', about)
        if m:
            nums = []
            for part in m.group(1).split(','):
                ab = [int(x) for x in re.split(r'[–-]', part.strip()) if x.strip().isdigit()]
                nums += list(range(ab[0], ab[1] + 1)) if len(ab) == 2 else ab
            boxes += [st['id'] for st in steps if st['spk'] in nums and st['id'] not in boxes]
        ask = clean(c[4])
        issues.append({'ph': ph, 'no': clean(c[0]), 'title': clean(c[2]), 'ask': ask, 'done': plain(ask).startswith('✔'), 'boxes': boxes})
    channels = [[clean(x) for x in c] for c in tables.get('6', [])]
    return code, steps, t1, issues, channels


def main():
    src_a, src_b = sys.argv[1:3]
    code_a, sa, t1a, ia, channels = parse(src_a, 'A')
    code_b, sb, t1b, ib, _ = parse(src_b, 'B')
    t1 = dict(t1a)
    t1.update(t1b)

    def in_scope(i):
        n = int(i[1:])
        return (i[0] == 'A' and n <= 34) or i[0] == 'B'

    steps = [s for s in sa + sb if in_scope(s['id'])]
    open_issues = [i for i in ia + ib if not i['done']]
    for s in steps:
        s['t1'] = t1.get(s['spk']) if s['spk'] else None
        s['issues'] = [{'ph': i['ph'], 'no': i['no'], 'title': i['title'], 'ask': i['ask']} for i in open_issues if s['id'] in i['boxes']]
    flow = {'source': [code_a, code_b], 'steps': steps, 'channels': [{'name': c[0], 'rule': c[1]} for c in channels]}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(flow, f, ensure_ascii=False, indent=1)
    print('wrote', os.path.relpath(OUT), '|', len(steps), 'boxes |', sum(1 for s in steps if s['pend']), 'pending |', sum(1 for s in steps if s['issues']), 'with open issues')


main()
