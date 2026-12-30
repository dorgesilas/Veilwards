"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch) and side-by-side 1x normal-speed comparison clips
(A01 original B/D vs A02 strong B/D) for P-VIS-03 / P04-C07-A02.
"""
import io
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
A02_HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dist' / 'Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P04-C07-A02'
A01_HTML = ROOT / 'artifacts' / 'P-VIS-03-P04-C07-A01' / 'Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html'
OUT.mkdir(parents=True, exist_ok=True)

BOOT_TAIL = 'scheduleFrame();\n})();'
FONT_PATH = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
CHROMIUM_ARGS = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
]


def load_offline_page(browser, html_path, viewport, touch=False, freeze_raf=False):
    ctx = browser.new_context(viewport=viewport, has_touch=touch, is_mobile=touch, offline=True)
    page = ctx.new_page()
    errors = []
    network_reqs = []
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    page.on('request', lambda r: network_reqs.append(r.url) if not r.url.startswith(('data:', 'blob:', 'about:', 'file:')) else None)

    if freeze_raf:
        html_text = html_path.read_text(encoding='utf-8')
        assert html_text.count(BOOT_TAIL) == 1, f'Expected single BOOT_TAIL in {html_path}'
        hook = (
            'window.__FILM_STEP__=(dt)=>{'
            'smallDuelStep(dt,dt);'
            'if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();'
            'render();'
            'return {t:state.time};'
            '};\n'
            'window.__FILM_CAM__=(o)=>{Object.assign(cameraRig,o);resize();render();};\n'
            'window.__FILM_INSPECT__=()=>{'
            'const a=state.squads[0],e=state.enemies[0];'
            'const cx=a&&e?(a.x+e.x)*.5:8.5,cz=a&&e?(a.z+e.z)*.5:7;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.20,span:6.2});'
            'resize();render();'
            '};\n'
            'window.__FILM_RTS__=()=>{'
            'const a=state.squads[0],e=state.enemies[0];'
            'const cx=a&&e?(a.x+e.x)*.5:8.5,cz=a&&e?(a.z+e.z)*.5:7;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.20,span:CAMERA_DEFAULT_SPAN});'
            'resize();render();'
            '};\n'
            'render();\n'
            '})();'
        )
        page.set_content(html_text.replace(BOOT_TAIL, hook), timeout=90000)
        page.wait_for_function("typeof window.__FILM_STEP__ === 'function'", timeout=45000)
    else:
        page.goto(html_path.resolve().as_uri(), wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function("typeof window.__SMALL_DUEL__ === 'object'", timeout=45000)
        page.wait_for_timeout(450)
    return ctx, page, errors, network_reqs


def verify_viewports(browser):
    report = {
        'htmlFile': str(A02_HTML),
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    import re
    raw_html = A02_HTML.read_text(encoding='utf-8')
    m_build = re.search(r'BENCHMARK_BUILD=(\{[^}]+\})', raw_html)
    build_meta = json.loads(m_build.group(1)) if m_build else {}
    assert build_meta.get('buildId') == 'P-VIS-03-P04-C07-A02', f"Unexpected buildId: {build_meta}"

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, A02_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => ({
        s: window.__SMALL_DUEL__.snapshot(),
        summary: document.getElementById('smallDuelSummary').textContent,
        drawerHidden: document.getElementById('smallDuelDrawer').hidden,
        title: document.title,
    })""")
    assert init['s']['mode'] == 'A'
    assert init['s']['invincibleAllies'] is True and init['s']['invincibleEnemies'] is True
    assert init['s']['impactResponse'] is False and init['s']['hpVisible'] is True
    assert init['drawerHidden'] is True
    assert 'P04 C07-A02' in init['title'], f"Unexpected title: {init['title']}"
    init['buildId'] = build_meta.get('buildId')
    init['dirty'] = build_meta.get('dirty')
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    page.click('#sdToggle')
    page.wait_for_timeout(200)
    mode_labels = page.evaluate("""() => {
        const out = {};
        for (const b of document.querySelectorAll('#smallDuelPanel [data-mode]')) out[b.dataset.mode] = b.textContent.trim();
        return out;
    }""")
    assert mode_labels['B'] == 'B · Strong recovery', f'Bad B label: {mode_labels}'
    assert mode_labels['D'] == 'D · Active guard (strong)', f'Bad D label: {mode_labels}'
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    # Click B and D and confirm clean mode switching and summary labels
    page.click('[data-mode="B"]')
    page.wait_for_timeout(250)
    sum_b = page.evaluate("() => ({mode: window.__SMALL_DUEL__.state.mode, summary: document.getElementById('smallDuelSummary').textContent})")
    assert sum_b['mode'] == 'B' and 'B · Strong recovery' in sum_b['summary']

    page.click('[data-mode="D"]')
    page.wait_for_timeout(250)
    sum_d = page.evaluate("() => ({mode: window.__SMALL_DUEL__.state.mode, summary: document.getElementById('smallDuelSummary').textContent})")
    assert sum_d['mode'] == 'D' and 'D · Active guard (strong)' in sum_d['summary']

    # Verify invincibility live toggle and persistence across Replay
    page.click('#sdInvAllies')
    page.wait_for_timeout(150)
    page.click('#sdReplay')
    page.wait_for_timeout(200)
    after_rep = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
    assert after_rep['invincibleAllies'] is False and after_rep['invincibleEnemies'] is True

    report['viewports']['desktop_1280x720'] = {
        'errors': errors,
        'externalNetworkRequests': net,
        'buildId': init['buildId'],
        'dirty': init['dirty'],
        'modeLabels': mode_labels,
        'summaryB': sum_b['summary'],
        'summaryD': sum_d['summary'],
        'pass': len(errors) == 0 and len(net) == 0,
    }
    ctx.close()

    # 2. Phone Portrait 390x844 & 3. Phone Landscape 844x390 (emulated touch)
    for label, vp, shot_name in [
        ('phone_portrait_390x844_touch', {'width': 390, 'height': 844}, 'browser_portrait_390x844.png'),
        ('phone_landscape_844x390_touch', {'width': 844, 'height': 390}, 'browser_landscape_844x390.png'),
    ]:
        ctx, page, errors, net = load_offline_page(browser, A02_HTML, vp, touch=True, freeze_raf=False)
        page.tap('#sdToggle')
        page.wait_for_timeout(200)
        geom = page.evaluate("""() => {
            const bar = document.getElementById('smallDuelBar').getBoundingClientRect();
            const dr = document.getElementById('smallDuelDrawer').getBoundingClientRect();
            return {
                vw: window.innerWidth, vh: window.innerHeight,
                barFits: bar.right <= window.innerWidth + 1,
                drawerFits: dr.right <= window.innerWidth + 1 && dr.bottom <= window.innerHeight + 1,
                bar: {w: Math.round(bar.width), h: Math.round(bar.height)},
                drawer: {w: Math.round(dr.width), h: Math.round(dr.height)},
            };
        }""")
        page.screenshot(path=str(OUT / shot_name))
        page.tap('[data-mode="D"]')
        page.wait_for_timeout(200)
        snap = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
        assert snap['mode'] == 'D'
        assert geom['barFits'] and geom['drawerFits'], f'{label} overflow: {geom}'
        report['viewports'][label] = {
            'errors': errors,
            'externalNetworkRequests': net,
            'geometry': geom,
            'pass': len(errors) == 0 and len(net) == 0 and geom['barFits'] and geom['drawerFits'],
        }
        ctx.close()

    assert all(v['pass'] for v in report['viewports'].values()), f'Browser check failed: {report}'
    (OUT / 'browser_report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print('VIEWPORTS_OK')


def record_split_clip(browser, mode, clip_name, keyframe_name, left_title, right_title):
    """Record a 1280x720 30fps (1x normal speed) split-screen comparison:
    Left = A01 baseline (exact native 640x720 center crop from 1280x720)
    Right = A02 candidate (exact native 640x720 center crop from 1280x720)
    Spans Vanguard Shield vs Wisp and Lancer Shield vs Brute, RTS span 16.6 first
    (6.0s = 3 cycles) then close inspect span 6.2 (3.0s) each.
    """
    ctx1, p1, err1, net1 = load_offline_page(browser, A01_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
    ctx2, p2, err2, net2 = load_offline_page(browser, A02_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)

    # Hide UI bars during split-screen recording so top header labels are crisp and never collide
    for p in (p1, p2):
        p.evaluate("""() => {
            document.getElementById('smallDuelPanel').style.display = 'none';
            const ml = document.getElementById('miniLab');
            if (ml) ml.style.display = 'none';
        }""")

    font_lg = ImageFont.truetype(FONT_PATH, 19)
    font_sm = ImageFont.truetype(FONT_PATH, 15)

    out_mp4 = OUT / clip_name
    ffmpeg = subprocess.Popen(
        [
            'ffmpeg', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-s', '1280x720', '-r', '30', '-i', '-',
            '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
            '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
            str(out_mp4),
        ],
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )

    segments = [
        # (warband, opponent, matchup_label, rts_frames, inspect_frames)
        ('vanguard', 'wisp', 'Vanguard Shield vs Wisp', 180, 90),   # 6.0s RTS + 3.0s close
        ('lancer', 'brute', 'Lancer Shield vs Brute', 180, 90),    # 6.0s RTS + 3.0s close
    ]
    dt = 1.0 / 30.0
    keyframe_saved = False
    frame_idx = 0

    try:
        for warband, opponent, match_label, rts_n, insp_n in segments:
            for p in (p1, p2):
                p.evaluate("""([mode, warband, opponent]) => {
                    window.__SMALL_DUEL__.start({
                        mode, warband, opponent, formation: 'shield', seed: 1,
                        invincibleAllies: true, invincibleEnemies: true,
                        impactResponse: false, hpVisible: false, closeInspect: false
                    });
                    window.__SMALL_DUEL__.setDrawer(false);
                }""", [mode, warband, opponent])
                # Warmup 4.5s (135 steps at 1/30s) so opening march settles cleanly into sustained melee
                p.evaluate("""(dt) => {
                    for (let i = 0; i < 135; i++) window.__FILM_STEP__(dt);
                    window.__FILM_RTS__();
                }""", dt)

            for view_tag, n_frames in [('RTS zoom (span 16.6) · 1x', rts_n), ('Close inspect (span 6.2) · 1x', insp_n)]:
                if 'Close' in view_tag:
                    for p in (p1, p2):
                        p.evaluate("() => window.__FILM_INSPECT__()")
                for k in range(n_frames):
                    t1 = p1.evaluate('(dt) => window.__FILM_STEP__(dt).t', dt)
                    t2 = p2.evaluate('(dt) => window.__FILM_STEP__(dt).t', dt)
                    b1 = p1.screenshot(type='jpeg', quality=95, clip={'x': 320, 'y': 0, 'width': 639, 'height': 720})
                    b2 = p2.screenshot(type='jpeg', quality=95, clip={'x': 320, 'y': 0, 'width': 639, 'height': 720})
                    c1 = Image.open(io.BytesIO(b1)).convert('RGB')
                    c2 = Image.open(io.BytesIO(b2)).convert('RGB')
                    canvas = Image.new('RGB', (1280, 720), (14, 22, 30))
                    canvas.paste(c1, (0, 0))
                    canvas.paste(c2, (641, 0))
                    draw = ImageDraw.Draw(canvas)
                    # Divider line
                    draw.rectangle([639, 0, 640, 720], fill=(220, 232, 244))
                    # Top header bar (subtle translucent-feel dark slate)
                    draw.rectangle([0, 0, 1280, 56], fill=(12, 20, 28))
                    draw.line([(0, 56), (1280, 56)], fill=(70, 92, 112), width=1)
                    draw.line([(640, 0), (640, 56)], fill=(220, 232, 244), width=2)
                    draw.text((16, 8), left_title, font=font_lg, fill=(210, 224, 238))
                    draw.text((16, 33), f'{match_label}  |  {view_tag}  |  ON/ON, Impact Off, HP Off', font=font_sm, fill=(148, 174, 198))
                    draw.text((656, 8), right_title, font=font_lg, fill=(255, 226, 130))
                    draw.text((656, 33), f'{match_label}  |  {view_tag}  |  t={t2:4.1f}s', font=font_sm, fill=(180, 212, 236))
                    ffmpeg.stdin.write(canvas.tobytes())
                    if not keyframe_saved and warband == 'vanguard' and 'RTS' in view_tag and k == 48:
                        canvas.save(OUT / keyframe_name)
                        keyframe_saved = True
                    frame_idx += 1
    finally:
        ffmpeg.stdin.close()
        stderr = ffmpeg.stderr.read().decode('utf-8', errors='replace')
        rc = ffmpeg.wait()
        ctx1.close()
        ctx2.close()
        assert rc == 0, f'ffmpeg failed ({rc}): {stderr}'
        assert len(err1) == 0 and len(err2) == 0, f'Page errors during film: {err1} {err2}'
        assert len(net1) == 0 and len(net2) == 0, f'External requests during film: {net1} {net2}'
    print(f'FILMED {out_mp4} ({frame_idx} frames @ 30fps = {frame_idx/30:.1f}s, {out_mp4.stat().st_size} bytes)')


def main():
    only = sys.argv[3] if len(sys.argv) > 3 else 'ALL'
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        try:
            if only in ('ALL', 'VIEW'):
                verify_viewports(browser)
            if only in ('ALL', 'B'):
                record_split_clip(
                    browser, 'B',
                    '01_compare_B_original_vs_strong.mp4',
                    'compare_B_rts_keyframe.png',
                    'A01 Baseline · B · Recovery (original)',
                    'A02 Candidate · B · Strong recovery (planted)',
                )
            if only in ('ALL', 'D'):
                record_split_clip(
                    browser, 'D',
                    '02_compare_D_original_vs_strong.mp4',
                    'compare_D_rts_keyframe.png',
                    'A01 Baseline · D · Active guard (original)',
                    'A02 Candidate · D · Active guard (strong, planted)',
                )
        finally:
            browser.close()


if __name__ == '__main__':
    main()
