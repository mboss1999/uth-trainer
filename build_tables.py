#!/usr/bin/env python3
"""out/removal_raw.json -> preflop_table.json + removal_table.json.

preflop_table.json: name -> [raise4, raise3, check] with no known cards.
removal_table.json: name -> {"r4": [...52], "r3": [...], "ch": [...]} = change in each EV when that single card
(for the representative hole cards) is known to be dead, in units of 1e-4 antes. Values are averaged over the suit
permutations that leave the representative hole cards unchanged, which removes sampling noise between equivalent cards.
"""
import itertools, json, pathlib
d = pathlib.Path(__file__).parent
raw = json.loads((d / 'out' / 'removal_raw.json').read_text())

def stabilizer(hole):
    hs = sorted(hole)
    out = []
    for p in itertools.permutations(range(4)):
        img = sorted((c & ~3) | p[c & 3] for c in hole)
        if img == hs:
            out.append(p)
    return out

base, rem = {}, {}
for name, c in raw['classes'].items():
    perms = stabilizer(c['hole'])
    base[name] = [round(v, 4) for v in c['base']]
    entry = {}
    for key, b in (('r4', c['base'][0]), ('r3', c['base'][1]), ('ch', c['base'][2])):
        vals = c[key]
        arr = []
        for card in range(52):
            if card in c['hole']:
                arr.append(0)
                continue
            orbit = [vals[(card & ~3) | p[card & 3]] for p in perms]
            orbit = [v for v in orbit if v is not None]
            arr.append(round((sum(orbit) / len(orbit) - b) * 1e4))
        entry[key] = arr
    rem[name] = entry

(d / 'preflop_table.json').write_text(json.dumps(base, separators=(',', ':')))
(d / 'removal_table.json').write_text(json.dumps(rem, separators=(',', ':')))
print('EV per hand', raw['evPerHand'], '| removal table', len((d / 'removal_table.json').read_text()), 'bytes')
