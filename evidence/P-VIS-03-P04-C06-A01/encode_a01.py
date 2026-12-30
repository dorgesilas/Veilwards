"""Encode labeled normal-speed side-by-side P04-C06 (left) vs P04-C06-A01 (right) MP4 clips."""
from pathlib import Path
import json, subprocess

D = Path(__file__).parent
CLIPS = [
    ('vanguard_shield', 0, 150, 25, 'Full Vanguard Shield Warband (normal 1x combat)'),
    ('lancer_shield', 150, 300, 25, 'Full Lancer Shield Warband (normal 1x combat)'),
    ('adjacent_melee', 300, 450, 25, 'Full Adjacent Vanguard + Lancer Warbands (normal 1x)'),
    ('vanguard_balanced', 450, 600, 25, 'Full Vanguard Balanced Warband (normal 1x combat)'),
    ('lancer_spear', 600, 750, 25, 'Full Lancer Spear Warband (normal 1x combat)'),
    ('archer_control', 750, 900, 25, 'Full Wren Archer Warband control (ranged preserved)'),
]

font = 'drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=white:fontsize=18:y=14'
for name, s, e, fps, title in CLIPS:
    params = ['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-filter_complex_threads', '1']
    act_counts = []
    for tag in ('baseline_C06', 'P04-C06-A01'):
        rows = [json.loads(line) for line in (D / f'{tag}-film.jsonl').open()]
        assert len(rows) >= e, (tag, len(rows), e)
        act_frames = sum(1 for r in rows[s:e] if r[3])
        act_counts.append(act_frames)
        params += ['-skip_initial_bytes', str(s * 320 * 240 * 3), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '320x240', '-r', str(fps), '-i', f'dist/{tag}-filmA01.rgb']
    fx = (
        f"[0:v][1:v]hstack,scale=1280:480:flags=neighbor,pad=1280:530:0:50:color=0x101e2b,"
        f"{font}:x=20:text='P04-C06 baseline',"
        f"{font}:x=(w-tw)/2:text='{title}',"
        f"{font}:x=w-tw-20:text='P04-C06-A01 corrected',"
        f"drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=0x94e1da:fontsize=15:x=20:y=h-30:text='Software Three render (normal 1x speed, full-strength Warband)'"
    )
    out = D / f'{name}.mp4'
    subprocess.run(
        params + ['-filter_complex', fx, '-frames:v', str(e - s), '-c:v', 'libx264', '-threads', '1',
                  '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)],
        check=True,
    )
    print(f'{name}.mp4: {e-s} frames @ {fps} fps ({out.stat().st_size} bytes) activeFrames C06={act_counts[0]} vs A01={act_counts[1]}')
