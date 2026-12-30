"""Format 200-infantry performance & allocation comparison table (P04-C06 vs P04-C06-A01)."""
from pathlib import Path
import json

D = Path('evidence/P-VIS-03-P04-C06-A01')
rows = [json.loads(l) for l in (D / 'stress.jsonl').open()]
cpu = [r for r in rows if 'allocated' not in r]
alloc = {(r['tag'], r['mode'], r['mounts']): r['allocated'] for r in rows if 'allocated' in r}

print('# 200-Infantry Viewer Performance & Allocation Comparison (P04-C06 vs P04-C06-A01)\n')
print('Software Three.js host (Node 22 + `--expose-gc` / `--trace-gc-nvp`), 40 captains + 160 followers (200 visible), 0 and 6 static mounted pairs, forward and reverse process orders.\n')
print('| Mode | Mounts | Build | Run 1 CPU med / p95 (ms) | Run 2 CPU med / p95 (ms) | Raster med (ms) | Alloc (MiB) | Calls | Triangles | Active samples | Wrists | Drops/Bow/Paths |')
print('|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|')
for mounts in [0, 6]:
    for mode in ['idle', 'motion', 'fire', 'crowd', 'maximum']:
        for tag, lbl in [('baseline_C06', 'P04-C06'), ('P04-C06-A01', 'P04-C06-A01')]:
            m = [r for r in cpu if r['tag'] == tag and r['mode'] == mode and r['mounts'] == mounts]
            if not m:
                continue
            r1 = m[0]
            r2 = m[1] if len(m) > 1 else None
            al = alloc.get((tag, mode, mounts), 0) / (1024 * 1024)
            wrists = f"{r1['instances'][2][0]}/{r1['instances'][2][1]}"
            drops = f"{r1['stats']['drops']}/{r1['stats']['bowDrops']}/{r1['paths']}"
            c1 = f"{r1['cpu'][0]:.2f} / {r1['cpu'][1]:.2f}"
            c2 = f"{r2['cpu'][0]:.2f} / {r2['cpu'][1]:.2f}" if r2 else '—'
            rf = f"{r1['frame'][0]:.1f}" + (f" / {r2['frame'][0]:.1f}" if r2 else '')
            print(f"| {mode} | {mounts} | {lbl} | {c1} | {c2} | {rf} | {al:.1f} | {r1['calls'][1]} | {r1['tris'][1]:,} | {r1.get('steps', 0)} | {wrists} | {drops} |")
