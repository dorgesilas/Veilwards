"""Generate P04-C06 evidence tables (counts.md, drills.md, spacing.txt, metrics.md) from compressed streams and jsonl logs."""
from pathlib import Path
from collections import Counter, defaultdict
import gzip, json, math

D = Path('evidence/P-VIS-03-P04-C06')

def load_gz(name):
    with gzip.open(D / name, 'rt') as fh:
        for line in fh:
            yield json.loads(line)

def qstats(vals):
    if not vals:
        return '—'
    s = sorted(vals)
    return f'{s[0]:.4f} / {s[len(s)//2]:.4f} / {s[-1]:.4f}'

def analyze_stream(name):
    by_role = {}
    by_drill = {}
    reversals = Counter()
    prev_yaw = {}
    prev_delta = {}
    min_pair = {}
    for role, drill, clock, step, t, frames, log in load_gz(name):
        B = by_role.setdefault(role, {
            'elig': 0, 'att': 0, 'miss': 0, 'single': 0, 'double': 0,
            'res': 0, 'short': 0, 'out_meas': 0, 'out_zero': 0, 'out_fin': 0,
            'pauses': 0, 'ret_att': 0, 'ret_st': 0, 'ret_fin': 0,
            'ret_skips': Counter(), 'rej': Counter(), 'int': Counter(), 'pint': Counter(),
            'chains': Counter(), 'pass_meas': 0, 'pass_dists': [],
            'out_durs': [], 'out_dists': [], 'ret_durs': [], 'ret_dists': [],
            'max_base': 0.0, 'open': {}
        })
        DR = by_drill.setdefault((role, drill), {
            'elig': 0, 'att': 0, 'res': 0, 'out_meas': 0, 'out_fin': 0, 'pauses': 0,
            'ret_st': 0, 'ret_fin': 0, 'pass': 0, 'slots': Counter(), 'cap_starts': 0, 'fol_starts': 0
        })
        # Center spacing & facing reversals
        if step == 0:
            for fr in frames:
                prev_yaw.pop((role, drill, clock, fr[0]), None)
                prev_delta.pop((role, drill, clock, fr[0]), None)
        placed_any = any(fr[13] for fr in frames)
        if placed_any and len(frames) > 1:
            for i in range(len(frames)):
                for j in range(i + 1, len(frames)):
                    if not (frames[i][13] or frames[j][13]):
                        continue
                    d = math.hypot(frames[i][1] - frames[j][1], frames[i][2] - frames[j][2])
                    key = role
                    if key not in min_pair or d < min_pair[key][0]:
                        min_pair[key] = (d, drill, clock, step, frames[i][0], frames[j][0])
        for fr in frames:
            k = (role, drill, clock, fr[0])
            yaw = fr[3]
            reason = fr[6]
            if k in prev_yaw:
                dy = math.atan2(math.sin(yaw - prev_yaw[k]), math.cos(yaw - prev_yaw[k]))
                if abs(dy) > 0.025:
                    if k in prev_delta and dy * prev_delta[k] < 0:
                        reversals[reason] += 1
                    prev_delta[k] = dy
            prev_yaw[k] = yaw

        for ev in log:
            kind = ev[0]
            if kind == 'complete':
                B['elig'] += 1; DR['elig'] += 1
            elif kind == 'roll':
                slot, seq, res, dr, ln, links, nch = ev[1:8]
                is_dbl = ev[8] if len(ev) > 8 else False
                short = ev[9] if len(ev) > 9 else False
                if res == 'miss':
                    B['miss'] += 1
                else:
                    B['att'] += 1; DR['att'] += 1
                    if is_dbl: B['double'] += 1
                    else: B['single'] += 1
                    if res == 'start':
                        B['res'] += 1; DR['res'] += 1
                        if short: B['short'] += 1
                        B['chains'][len(links)] += 1
                        B['open'][(drill, clock, slot)] = ('out', len(links))
                    else:
                        B['rej'][res] += 1
            elif kind == 'end':
                slot, stage, why, dur, rows, paused, fast = ev[1:8]
                B['open'].pop((drill, clock, slot), None)
                init_cov = rows[0][1] if rows else 0.0
                for _, cov, disp in rows:
                    if disp > B['max_base']:
                        B['max_base'] = disp
                if stage == 'out':
                    if init_cov > 1e-8:
                        B['out_meas'] += 1; DR['out_meas'] += 1
                        DR['slots'][slot] += 1
                        if slot == 4 and not name.startswith('mixed'): DR['cap_starts'] += 1
                        else: DR['fol_starts'] += 1
                        B['out_durs'].append(dur); B['out_dists'].append(init_cov)
                    else:
                        B['out_zero'] += 1
                    for _, cov, _ in rows[1:]:
                        if cov > 1e-8:
                            B['pass_meas'] += 1; DR['pass'] += 1
                            B['pass_dists'].append(cov)
                    if why == 'finish': B['out_fin'] += 1; DR['out_fin'] += 1
                    else: B['int'][f'out:{why}'] += 1
                    if paused:
                        B['pauses'] += 1; DR['pauses'] += 1
                        B['open'][(drill, clock, slot)] = ('pause', 1)
                elif stage == 'return':
                    if why == 'finish':
                        B['ret_fin'] += 1; DR['ret_fin'] += 1
                        B['ret_durs'].append(dur); B['ret_dists'].append(init_cov)
                    else:
                        B['int'][f'ret:{why}'] += 1
            elif kind == 'pause_end':
                slot, why, pe, pd = ev[1:5]
                B['open'].pop((drill, clock, slot), None)
                B['pint'][why] += 1
            elif kind == 'return_plan':
                slot, seq, res, dist, pd = ev[1:6]
                B['open'].pop((drill, clock, slot), None)
                B['ret_att'] += 1
                if res == 'start':
                    B['ret_st'] += 1; DR['ret_st'] += 1
                    B['open'][(drill, clock, slot)] = ('return', 1)
                else:
                    B['ret_skips'][res] += 1
    return by_role, by_drill, reversals, min_pair

streams = [
    'P04-C05-ref.gz', 'P04-C06-zero.gz', 'P04-C06-forty.gz', 'P04-C06-solo.gz', 'P04-C06-on.gz',
    'P04-C05-long-ref.gz', 'P04-C06-long-on.gz',
    'mixed8-ref.gz', 'mixed9-zero.gz', 'mixed9-forty.gz', 'mixed9-solo.gz', 'mixed9-on.gz',
    'mixed8-long-ref.gz', 'mixed9-long-on.gz',
]

lines = ['# P04-C06 Motion Counts & Phase Breakdown\n',
         '| Run | Role | Elig | Att | S/D | Res | Short | Out Meas | Out Zero | Out Fin | Pauses | Ret Att/St/Fin | Passive | Chains (1/2/3) | Max Base | Open |',
         '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---|---:|---:|']
rej_lines = ['\n## Rejections, Interruptions, Distances and Timing\n',
             '| Run | Role | Rejections | Out/Ret Interrupts | Pause Interrupts | Out Tiles (min/med/max) | Out Sec (min/med/max) | Passive Tiles (min/med/max) |',
             '|---|---|---|---|---|---|---|---|']
drill_lines = ['# Per-Drill & Per-Slot Summary (P04-C06-on, P04-C06-long-on, mixed9-on, mixed9-long-on)\n',
               '| Run | Role | Drill | Elig | Att | Res | Out Meas | Out Fin | Pauses | Ret St/Fin | Passive | Slots (slot:count) |',
               '|---|---|---|---:|---:|---:|---:|---:|---:|---|---:|---|']
spacing_lines = []

for sname in streams:
    if not (D / sname).exists():
        continue
    run = sname[:-3]
    by_role, by_drill, rev, min_pair = analyze_stream(sname)
    spacing_lines.append(f'{run}: reversals={dict(rev)} total_rev={sum(rev.values())} min_pair={ {k: (round(v[0], 5), v[1], v[2], v[3], v[4], v[5]) for k, v in min_pair.items()} }')
    for role in ['vanguard', 'lancer', 'archer']:
        B = by_role.get(role)
        if not B:
            continue
        ch = f"{B['chains'][1]}/{B['chains'][2]}/{B['chains'][3]}"
        sd = f"{B['single']}/{B['double']}" if not run.endswith('ref') else '—'
        ret = f"{B['ret_att']}/{B['ret_st']}/{B['ret_fin']}"
        lines.append(f"| {run} | {role} | {B['elig']} | {B['att']} | {sd} | {B['res']} | {B['short']} | {B['out_meas']} | {B['out_zero']} | {B['out_fin']} | {B['pauses']} | {ret} | {B['pass_meas']} | {ch} | {B['max_base']:.4f} | {len(B['open'])} |")
        rej_s = ', '.join(f'{k} {v}' for k, v in B['rej'].most_common()) or '—'
        int_s = ', '.join(f'{k} {v}' for k, v in B['int'].most_common()) or '—'
        pint_s = ', '.join(f'{k} {v}' for k, v in B['pint'].most_common()) or '—'
        rej_lines.append(f"| {run} | {role} | {rej_s} | {int_s} | {pint_s} | {qstats(B['out_dists'])} | {qstats(B['out_durs'])} | {qstats(B['pass_dists'])} |")
    if run in ('P04-C06-on', 'P04-C06-long-on', 'mixed9-on', 'mixed9-long-on'):
        for (role, drill), DR in sorted(by_drill.items()):
            slots = ', '.join(f'{k}:{v}' for k, v in sorted(DR['slots'].items())) or '—'
            drill_lines.append(f"| {run} | {role} | {drill} | {DR['elig']} | {DR['att']} | {DR['res']} | {DR['out_meas']} | {DR['out_fin']} | {DR['pauses']} | {DR['ret_st']}/{DR['ret_fin']} | {DR['pass']} | {slots} |")

(D / 'counts.md').write_text('\n'.join(lines + rej_lines) + '\n')
(D / 'drills.md').write_text('\n'.join(drill_lines) + '\n')
(D / 'spacing.txt').write_text('\n'.join(spacing_lines) + '\n')

# Metrics: command handoff timing & independent chest/weapon bearing errors
def parse_orders(path):
    handoff, visible = [], []
    if not path.exists():
        return handoff, visible
    for line in path.open():
        r = json.loads(line)
        if r['name'] not in ('march', 'back', 'attack'):
            continue
        send = r['send']
        tl = r['timeline']
        ho, vis = None, None
        start_pos = None
        for row in tl:
            t = row[1]
            if t < send - 1e-6:
                start_pos = (row[11], row[12])
                continue
            active = row[13]
            if ho is None and not active:
                ho = round((t - send) * 1000)
            if vis is None and start_pos is not None:
                if math.hypot(row[11] - start_pos[0], row[12] - start_pos[1]) > 0.002 and not active:
                    vis = round((t - send) * 1000)
        if ho is not None: handoff.append(ho)
        if vis is not None: visible.append(vis)
    return sorted(handoff), sorted(visible)

def pct(a):
    if not a: return '—'
    return f'{a[len(a)//2]} / {a[min(len(a)-1, int(0.95*(len(a)-1)))]} / {a[-1]} ms'

mlines = ['# Command Handoff Timing & Independent Matrix Bearings\n',
          '## Ordinary Command Handoff (March / Reverse / Attack, 9 trials each)\n',
          '| Build & Setting | Handoff med / p95 / worst | Visible post-handoff progress med / p95 / worst |',
          '|---|---:|---:|']
for tag in ['P04-C05', 'P04-C06']:
    for trial in ['ordinary', 'slowest', 'fastest']:
        ho, vis = parse_orders(D / f'{tag}-{trial}.jsonl')
        mlines.append(f'| {tag} ({trial}) | {pct(ho)} | {pct(vis)} |')

# Bearings comparison (C05 vs C06)
mlines.append('\n## Independent Body & Weapon Matrix Yaw Errors (deg)\n')
mlines.append('| Build | Samples | Bow release max err (deg) | Melee body max err (deg) | Melee weapon max err (deg) |')
mlines.append('|---|---:|---:|---:|---:|')
for tag in ['P04-C05', 'P04-C06']:
    fp = D / f'{tag}-bearings.jsonl'
    if not fp.exists():
        continue
    rows = [json.loads(l) for l in fp.open()]
    ang = lambda a, b: abs(math.degrees(math.atan2(math.sin(a - b), math.cos(a - b))))
    bow_err = [ang(r[5], r[7]) for r in rows if r[0] == 'archer']
    melee_b = [ang(r[5], r[6]) for r in rows if r[0] != 'archer']
    melee_w = [ang(r[5], r[7]) for r in rows if r[0] != 'archer']
    mlines.append(f'| {tag} | {len(rows)} | {max(bow_err):.2f}° | {max(melee_b):.2f}° | {max(melee_w):.2f}° |')

(D / 'metrics.md').write_text('\n'.join(mlines) + '\n')
print('Wrote counts.md, drills.md, spacing.txt, metrics.md')
