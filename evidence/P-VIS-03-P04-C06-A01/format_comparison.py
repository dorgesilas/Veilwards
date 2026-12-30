"""Format side-by-side C06 vs C06-A01 45-second comparison tables (Warband & Regiment)."""
from pathlib import Path
import json

D = Path('evidence/P-VIS-03-P04-C06-A01')
wb0 = json.loads((D / 'c06_warband_45s.json').read_text())
wb1 = json.loads((D / 'a01_warband_45s.json').read_text())
rg0 = json.loads((D / 'c06_regiment_45s.json').read_text())
rg1 = json.loads((D / 'a01_regiment_45s.json').read_text())


def fmt_rej(rej):
    if not rej:
        return '—'
    return ', '.join(f'{k} {v}' for k, v in sorted(rej.items(), key=lambda kv: (-kv[1], kv[0])))


def verify_auth(b0, b1, label):
    for k in b0['scenarios']:
        assert b0['scenarios'][k]['authSha'] == b1['scenarios'][k]['authSha'], f'Auth mismatch {label} {k}'


verify_auth(wb0, wb1, 'warband')
verify_auth(rg0, rg1, 'regiment')

lines = ['# P04-C06 vs P04-C06-A01 — 45-Second Normal-Play Comparison (100% Stress)\n']
lines.append('Authoritative gameplay hashes matched **100% (18/18 scenarios)** between delivered C06 (`c81edbe2`) and C06-A01 (`09f1d16d`).\n')

lines.append('## Shipped Warband Training Solo — Per Scenario, Role & Rank\n')
lines.append('| Scenario | Role & Rank | Elig | Att | C06 St/Fin (Pass) | A01 St/Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Rejects | A01 Rejects |')
lines.append('|---|---|---:|---:|---|---|---:|---:|---|---|')
for sname in wb0['scenarios']:
    g0 = wb0['scenarios'][sname]['groups']
    g1 = wb1['scenarios'][sname]['groups']
    for gk in sorted(set(g0) | set(g1)):
        r0 = g0.get(gk, {'eligible': 0, 'attempts': 0, 'starts': 0, 'completions': 0, 'passive': 0, 'stepPct': 0, 'movePct': 0, 'rejects': {}})
        r1 = g1.get(gk, {'eligible': 0, 'attempts': 0, 'starts': 0, 'completions': 0, 'passive': 0, 'stepPct': 0, 'movePct': 0, 'rejects': {}})
        lines.append(
            f"| `{sname}` | {gk} | {r1['eligible']} | {r1['attempts']} | "
            f"{r0['starts']}/{r0['completions']} ({r0['passive']}) | **{r1['starts']}/{r1['completions']} ({r1['passive']})** | "
            f"{r0['stepPct']:.1f}% ({r0['movePct']:.1f}%) | **{r1['stepPct']:.1f}% ({r1['movePct']:.1f}%)** | "
            f"{fmt_rej(r0['rejects'])} | {fmt_rej(r1['rejects'])} |"
        )

lines.append('\n## Warband Aggregate Rollup by Role & Rank (All 12 Scenarios, 45 s each)\n')
lines.append('| Role & Rank | Elig | Att | C06 St/Fin (Pass) | A01 St/Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Top Rejects | A01 Top Rejects |')
lines.append('|---|---:|---:|---|---|---:|---:|---|---|')
for role in ['vanguard', 'lancer', 'archer']:
    for kind in ['captain', 'soldier', 'all']:
        agg = [{}, {}]
        for idx, data in enumerate([wb0, wb1]):
            tot = dict(elig=0, att=0, st=0, fin=0, pas=0, na=0, sf=0, mf=0, rej={})
            for sc in data['scenarios'].values():
                for gk, g in sc['groups'].items():
                    if g['role'] != role:
                        continue
                    if kind != 'all' and g['kind'] != kind:
                        continue
                    tot['elig'] += g['eligible']
                    tot['att'] += g['attempts']
                    tot['st'] += g['starts']
                    tot['fin'] += g['completions']
                    tot['pas'] += g['passive']
                    tot['na'] += g['nonAtkF']
                    tot['sf'] += g['stepF']
                    tot['mf'] += g['moveF']
                    for rk, rv in g['rejects'].items():
                        tot['rej'][rk] = tot['rej'].get(rk, 0) + rv
            agg[idx] = tot
        a0, a1 = agg
        sp0 = 100 * a0['sf'] / a0['na'] if a0['na'] else 0
        mp0 = 100 * a0['mf'] / a0['na'] if a0['na'] else 0
        sp1 = 100 * a1['sf'] / a1['na'] if a1['na'] else 0
        mp1 = 100 * a1['mf'] / a1['na'] if a1['na'] else 0
        lines.append(
            f"| **{role} ({kind})** | {a1['elig']} | {a1['att']} | "
            f"{a0['st']}/{a0['fin']} ({a0['pas']}) | **{a1['st']}/{a1['fin']} ({a1['pas']})** | "
            f"{sp0:.1f}% ({mp0:.1f}%) | **{sp1:.1f}% ({mp1:.1f}%)** | "
            f"{fmt_rej(a0['rej'])} | {fmt_rej(a1['rej'])} |"
        )

lines.append('\n## Ordinary Regiment Harness (`mixed9` C06 vs `mixed9_a01` C06-A01, 45 s each)\n')
lines.append('| Scenario | Role | Elig | Att | C06 St/Fin (Pass) | A01 St/Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Rejects | A01 Rejects |')
lines.append('|---|---|---:|---:|---|---|---:|---:|---|---|')
for sname in rg0['scenarios']:
    g0 = rg0['scenarios'][sname]['groups']
    g1 = rg1['scenarios'][sname]['groups']
    for gk in sorted(set(g0) | set(g1)):
        r0 = g0[gk]
        r1 = g1[gk]
        lines.append(
            f"| `{sname}` | {gk} | {r1['eligible']} | {r1['attempts']} | "
            f"{r0['starts']}/{r0['completions']} ({r0['passive']}) | **{r1['starts']}/{r1['completions']} ({r1['passive']})** | "
            f"{r0['stepPct']:.1f}% ({r0['movePct']:.1f}%) | **{r1['stepPct']:.1f}% ({r1['movePct']:.1f}%)** | "
            f"{fmt_rej(r0['rejects'])} | {fmt_rej(r1['rejects'])} |"
        )

lines.append('\n## Clearances & Captain Weapon Safety (45 s Warband)\n')
lines.append('| Scenario | C06 minSt / minRend | A01 minSt / minRend | C06 unsafeCap | A01 unsafeCap | Auth Parity |')
lines.append('|---|---|---|---|---|---|')
for sname in wb0['scenarios']:
    s0, s1 = wb0['scenarios'][sname], wb1['scenarios'][sname]
    c0 = f"{s0['minStClr'] or '—'} / {s0['minRendClr']}"
    c1 = f"{s1['minStClr'] or '—'} / {s1['minRendClr']}"
    lines.append(f"| `{sname}` | {c0} | {c1} | {s0['unsafeCap']} | {s1['unsafeCap']} | `{s1['authSha']}` (match) |")

(D / 'comparison_45s.md').write_text('\n'.join(lines) + '\n')
print('Wrote comparison_45s.md')
