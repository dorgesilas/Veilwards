"""Encode labeled side-by-side C05 vs C06 normal-speed MP4 clips using FFmpeg."""
from pathlib import Path
import subprocess, json

D = Path(__file__).parent
CLIPS = [
    ('field', 'P04-C05', 'P04-C06', 0, 150, 25, 'Mixed Warbands (RTS 16.6) / normal play', ''),
    ('bow', 'P04-C05', 'P04-C06', 150, 300, 25, 'Wren vs 1 target (slot 4) / normal play', ''),
    ('double_jab', 'P04-C05', 'P04-C06', 300, 450, 25, 'Kael planted double jab (slot 4) / normal play', ''),
    ('interrupt', 'P04-C05', 'P04-C06', 450, 540, 40, 'Directed: Attack + prep plant (Bran slot 4)', ",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=yellow:fontsize=16:x=30:y=h-32:text='Order at 0.50s':enable='between(n,20,55)'"),
    ('cf34_double', 'P04-C05', 'P04-C06', 540, 645, 25, 'Directed long-window: CF-34 full double (Bran slot 4)', ",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=yellow:fontsize=16:x=w-tw-24:y=h-32:text='Out -> Planted Pause -> Mirrored Return'"),
    ('blocked_return', 'P04-C05', 'P04-C06', 645, 735, 25, 'Directed: Occupied-origin blocked return (Bran slot 4)', ",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=yellow:fontsize=16:x=w-tw-24:y=h-32:text='Origin blocked in pause -> hold station'"),
    ('crowded_shield', 'P04-C05', 'P04-C06', 735, 835, 25, 'Crowded Warband sword shield (0 starts: 0.28 < 0.30)', ''),
    ('melee', 'mixed8', 'mixed9', 0, 150, 25, 'Regiment spear shield + passive yield (slot 0) / harness', ''),
]

font = 'drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=white:fontsize=18:y=14'
for name, left_tag, right_tag, s, e, fps, title, extra in CLIPS:
    params = ['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-filter_complex_threads', '1']
    for tag in (left_tag, right_tag):
        rows = [json.loads(line) for line in (D / f'{tag}-film.jsonl').open()]
        assert len(rows) >= e, (tag, len(rows), e)
        params += ['-skip_initial_bytes', str(s * 320 * 240 * 3), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '320x240', '-r', str(fps), '-i', f'dist/{tag}-film9.rgb']
    l_lbl = 'C05 (mixed8)' if left_tag == 'mixed8' else 'C05 reference'
    r_lbl = 'C06 (mixed9)' if right_tag == 'mixed9' else 'C06 dueling + CF-34'
    fx = (
        f"[0:v][1:v]hstack,scale=1280:480:flags=neighbor,pad=1280:530:0:50:color=0x101e2b,"
        f"{font}:x=20:text='{l_lbl}',{font}:x=(w-tw)/2:text='{title}',{font}:x=w-tw-20:text='{r_lbl}'"
        f",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=0x94e1da:fontsize=15:x=20:y=h-30:text='Software Three render (normal speed)'"
        f"{extra}"
    )
    out = D / f'{name}.mp4'
    subprocess.run(
        params + ['-filter_complex', fx, '-frames:v', str(e - s), '-c:v', 'libx264', '-threads', '1',
                  '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)],
        check=True,
    )
    print(f'{name}.mp4: {e-s} frames @ {fps} fps ({out.stat().st_size} bytes)')
