"""Summarize P04-C06 matched visual streams for Checkpoint 2 / 3 verification."""
import json, math, sys
from collections import Counter, defaultdict

def analyze(path):
    summary = {}
    for line in open(path):
        role, name, clock, step, t, frames, log = json.loads(line)
        B = summary.setdefault(role, {
            'eligible': 0, 'attempts': 0, 'miss': 0,
            'single_sel': 0, 'double_sel': 0,
            'reserved': 0, 'shortened': 0,
            'out_measured_starts': 0, 'out_zero_starts': 0,
            'out_finishes': 0, 'pauses_entered': 0,
            'ret_attempts': 0, 'ret_starts': 0, 'ret_finishes': 0,
            'ret_skips': Counter(), 'rejections': Counter(),
            'interrupts': Counter(), 'pause_interrupts': Counter(),
            'chain_sizes': Counter(), 'passive_measured': 0,
            'max_disp_from_base': 0.0, 'out_durs': [], 'out_dists': [],
            'min_pair_dist': 99.0, 'open_at_end': {}
        })
        # Pairwise center clearance on frames with at least one placed member
        placed_any = any(fr[13] for fr in frames)
        if placed_any and len(frames) > 1:
            for i in range(len(frames)):
                for j in range(i + 1, len(frames)):
                    if not (frames[i][13] or frames[j][13]):
                        continue
                    d = math.hypot(frames[i][1] - frames[j][1], frames[i][2] - frames[j][2])
                    if d < B['min_pair_dist']:
                        B['min_pair_dist'] = d
        for ev in log:
            kind = ev[0]
            if kind == 'complete':
                B['eligible'] += 1
            elif kind == 'roll':
                slot, seq, res, dr, ln, links, nch = ev[1:8]
                is_dbl = ev[8] if len(ev) > 8 else False
                short = ev[9] if len(ev) > 9 else False
                if res == 'miss':
                    B['miss'] += 1
                else:
                    B['attempts'] += 1
                    if is_dbl: B['double_sel'] += 1
                    else: B['single_sel'] += 1
                    if res == 'start':
                        B['reserved'] += 1
                        if short: B['shortened'] += 1
                        B['chain_sizes'][len(links)] += 1
                        B['open_at_end'][(name, clock, slot)] = ('out', len(links))
                    else:
                        B['rejections'][res] += 1
            elif kind == 'end':
                slot, stage, why, dur, rows, paused, fast = ev[1:8]
                B['open_at_end'].pop((name, clock, slot), None)
                init_cov = rows[0][1] if rows else 0
                for _, cov, disp in rows:
                    if disp > B['max_disp_from_base']:
                        B['max_disp_from_base'] = disp
                if stage == 'out':
                    if init_cov > 1e-8:
                        B['out_measured_starts'] += 1
                        B['out_durs'].append(dur)
                        B['out_dists'].append(init_cov)
                    else:
                        B['out_zero_starts'] += 1
                    for _, cov, _ in rows[1:]:
                        if cov > 1e-8:
                            B['passive_measured'] += 1
                    if why == 'finish':
                        B['out_finishes'] += 1
                    else:
                        B['interrupts'][f'out:{why}'] += 1
                    if paused:
                        B['pauses_entered'] += 1
                        B['open_at_end'][(name, clock, slot)] = ('pause', 1)
                elif stage == 'return':
                    if why == 'finish':
                        B['ret_finishes'] += 1
                    else:
                        B['interrupts'][f'ret:{why}'] += 1
            elif kind == 'pause_end':
                slot, why, pe, pd = ev[1:5]
                B['open_at_end'].pop((name, clock, slot), None)
                B['pause_interrupts'][why] += 1
            elif kind == 'return_plan':
                slot, seq, res, dist, pd = ev[1:6]
                B['open_at_end'].pop((name, clock, slot), None)
                B['ret_attempts'] += 1
                if res == 'start':
                    B['ret_starts'] += 1
                    B['open_at_end'][(name, clock, slot)] = ('return', 1)
                else:
                    B['ret_skips'][res] += 1
    for role, B in summary.items():
        durs = sorted(B['out_durs'])
        dists = sorted(B['out_dists'])
        print(f"  {role:9s} elig={B['eligible']:3d} att={B['attempts']:3d} (s/d={B['single_sel']}/{B['double_sel']}) "
              f"res={B['reserved']:3d} meas={B['out_measured_starts']:3d} zero={B['out_zero_starts']:2d} "
              f"short={B['shortened']:2d} outFin={B['out_finishes']:3d} pause={B['pauses_entered']:2d} "
              f"retAtt={B['ret_attempts']:2d} retSt={B['ret_starts']:2d} retFin={B['ret_finishes']:2d} "
              f"pass={B['passive_measured']:2d} maxBase={B['max_disp_from_base']:.4f} minClr={B['min_pair_dist']:.4f} "
              f"open={len(B['open_at_end'])}")
        if durs:
            med_t = durs[len(durs)//2]
            med_d = dists[len(dists)//2]
            print(f"            dur_med={med_t:.3f}s dist_med={med_d:.4f} chains={dict(B['chain_sizes'])} "
                  f"int={dict(B['interrupts'])} pInt={dict(B['pause_interrupts'])} retSkip={dict(B['ret_skips'])}")

if __name__ == '__main__':
    for path in sys.argv[1:]:
        print('===', path, '===')
        analyze(path)
