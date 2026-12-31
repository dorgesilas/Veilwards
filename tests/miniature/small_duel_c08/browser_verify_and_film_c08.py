"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch) and concise 1x normal-speed comparison montages
for P-VIS-03 / P04-C08 (Spread, Contact, Footwork).
"""
import io
import json
from pathlib import Path
import re
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
C08_HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'artifacts' / 'P-VIS-03-P04-C08' / 'Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P04-C08'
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
            'const __comp=document.createElement("canvas");\n'
            'const __compCtx=__comp.getContext("2d");\n'
            'const __sceneEl=document.getElementById("scene");\n'
            'const __fxEl=document.getElementById("fxLayer");\n'
            'window.__FILM_STEP__=(dt,cropW=0,cropH=0)=>{'
            'smallDuelStep(dt,dt);'
            'if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();'
            'render();'
            'if(cropW>0&&cropH>0){'
            'if(__comp.width!==cropW||__comp.height!==cropH){__comp.width=cropW;__comp.height=cropH;}'
            'const sw=__sceneEl.width,sh=__sceneEl.height;'
            'const sx=Math.max(0,Math.floor((sw-cropW)/2)),sy=Math.max(0,Math.floor((sh-cropH)/2));'
            '__compCtx.fillStyle="#213547";__compCtx.fillRect(0,0,cropW,cropH);'
            '__compCtx.drawImage(__sceneEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            '__compCtx.drawImage(__fxEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            'return {t:state.time,b64:__comp.toDataURL("image/jpeg",0.94).slice(23)};'
            '}'
            'return {t:state.time};'
            '};\n'
            'window.__FILM_RTS__=()=>{'
            'const a=state.squads[0],e=state.enemies[0];'
            'const cx=a&&e?(a.x+e.x)*.5:8.5,cz=a&&e?(a.z+e.z)*.5:7;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.20,span:CAMERA_DEFAULT_SPAN});'
            'resize();render();'
            '};\n'
            'window.__FILM_INSPECT__=()=>{'
            'const a=state.squads[0],e=state.enemies[0];'
            'const cx=a&&e?(a.x+e.x)*.5:8.5,cz=a&&e?(a.z+e.z)*.5:7;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.20,span:6.2});'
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
    raw_html = C08_HTML.read_text(encoding='utf-8')
    m_build = re.search(r'BENCHMARK_BUILD=(\{[^}]+\})', raw_html)
    build_meta = json.loads(m_build.group(1)) if m_build else {}
    assert build_meta.get('buildId') == 'P-VIS-03-P04-C08', f'Unexpected buildId: {build_meta}'

    report = {
        'htmlFile': str(C08_HTML),
        'buildMeta': build_meta,
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, C08_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => ({
        s: window.__SMALL_DUEL__.snapshot(),
        badge: document.getElementById('smallDuelStateBadge').textContent,
        summary: document.getElementById('smallDuelSummary').textContent,
        drawerHidden: document.getElementById('smallDuelDrawer').hidden,
        title: document.title,
        glRenderer: (() => {
            try {
                const c = document.querySelector('canvas');
                const gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
                if (!gl) return 'unknown';
                const ext = gl.getExtension('WEBGL_debug_renderer_info');
                return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
            } catch (e) { return 'unavailable'; }
        })()
    })""")
    assert init['s']['spread'] is False and init['s']['contact'] is False and init['s']['footwork'] is True
    assert init['s']['invincibleAllies'] is True and init['s']['invincibleEnemies'] is True
    assert init['s']['hpVisible'] is True and init['s']['legacyImpact'] is False
    assert init['drawerHidden'] is True
    assert 'Spread:OFF · Contact:OFF · Footwork:ON' in init['badge'], init['badge']
    assert 'P04 C08' in init['title'], init['title']
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    page.click('#sdToggle')
    page.wait_for_timeout(200)
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    page.click('#sdSpread')
    page.wait_for_timeout(200)
    page.click('#sdContact')
    page.wait_for_timeout(200)
    page.click('#sdFootwork')
    page.wait_for_timeout(250)
    target_state = page.evaluate("""() => ({
        s: window.__SMALL_DUEL__.snapshot(),
        badge: document.getElementById('smallDuelStateBadge').textContent,
        tuningHidden: document.getElementById('smallDuelATuning').hidden,
    })""")
    assert target_state['s']['spread'] is True and target_state['s']['contact'] is True and target_state['s']['footwork'] is False
    assert target_state['badge'] == 'Spread:ON · Contact:ON · Footwork:OFF', target_state['badge']
    assert target_state['tuningHidden'] is True

    page.click('#sdInvAllies')
    page.wait_for_timeout(150)
    page.click('#sdReplay')
    page.wait_for_timeout(200)
    after_rep = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
    assert after_rep['invincibleAllies'] is False and after_rep['invincibleEnemies'] is True
    assert after_rep['spread'] is True and after_rep['contact'] is True and after_rep['footwork'] is False

    report['glRenderer'] = init['glRenderer']
    report['viewports']['desktop_1280x720'] = {
        'errors': errors,
        'externalNetworkRequests': net,
        'initBadge': init['badge'],
        'targetBadge': target_state['badge'],
        'pass': len(errors) == 0 and len(net) == 0,
    }
    ctx.close()

    # 2. Phone Portrait 390x844 & Phone Landscape 844x390 (emulated touch)
    for label, vp, shot_name in [
        ('phone_portrait_390x844_touch', {'width': 390, 'height': 844}, 'browser_portrait_390x844.png'),
        ('phone_landscape_844x390_touch', {'width': 844, 'height': 390}, 'browser_landscape_844x390.png'),
    ]:
        ctx, page, errors, net = load_offline_page(browser, C08_HTML, vp, touch=True, freeze_raf=False)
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
        page.tap('#sdSpread')
        page.wait_for_timeout(180)
        page.tap('#sdContact')
        page.wait_for_timeout(180)
        page.tap('#sdFootwork')
        page.wait_for_timeout(180)
        snap = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
        assert snap['spread'] is True and snap['contact'] is True and snap['footwork'] is False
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
    print('VIEWPORTS_OK', flush=True)


def decode_b64_img(b64_str):
    import base64
    return Image.open(io.BytesIO(base64.b64decode(b64_str))).convert('RGB')


def record_4way_vanguard_montage(browser):
    """Record 1280x720 30fps (1x normal speed) 2x2 synchronized montage on
    Vanguard Shield vs Wisp at RTS span 16.6 (9.0s = 4.5 settled 2.0s exchanges).
    """
    configs = [
        ('1. Reference (OFF / OFF / ON)', False, False, True, (0, 0), (190, 210, 224)),
        ('2. Spread (ON / OFF / ON)', True, False, True, (640, 0), (248, 203, 129)),
        ('3. Spread + Contact (ON / ON / ON)', True, True, True, (0, 360), (156, 224, 198)),
        ('4. Target (ON / ON / OFF · No Footwork)', True, True, False, (640, 360), (255, 221, 130)),
    ]
    dt = 1.0 / 30.0
    n_frames = 270  # 9.0 seconds @ 30fps (>4 consecutive settled 2.0s exchanges)

    ctx, page, _, _ = load_offline_page(browser, C08_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
    page.evaluate("""() => {
        document.getElementById('smallDuelPanel').style.display = 'none';
        const ml = document.getElementById('miniLab');
        if (ml) ml.style.display = 'none';
    }""")

    quad_frames = [[] for _ in configs]
    sim_times = []
    try:
        for idx, (label, sp, co, fw, _, _) in enumerate(configs):
            page.evaluate("""([sp, co, fw, dt]) => {
                window.__SMALL_DUEL__.start({
                    spread: sp, contact: co, footwork: fw,
                    warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1,
                    invincibleAllies: true, invincibleEnemies: true,
                    legacyImpact: false, hpVisible: false, closeInspect: false
                });
                for (let i = 0; i < 78; i++) window.__FILM_STEP__(dt, 0, 0);
                window.__FILM_RTS__();
            }""", [sp, co, fw, dt])
            for _ in range(n_frames):
                res = page.evaluate("([dt, w, h]) => window.__FILM_STEP__(dt, w, h)", [dt, 640, 360])
                if idx == 0:
                    sim_times.append(res['t'])
                quad_frames[idx].append(decode_b64_img(res['b64']))
            print(f'  captured quadrant {idx+1}/4: {label}', flush=True)
    finally:
        ctx.close()

    font_lbl = ImageFont.truetype(FONT_PATH, 16)
    font_hdr = ImageFont.truetype(FONT_PATH, 14)
    out_mp4 = OUT / '01_vanguard_wisp_4way_1x_rts.mp4'
    ffmpeg = subprocess.Popen(
        [
            'ffmpeg', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-s', '1280x720', '-r', '30', '-i', '-',
            '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
            '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
            str(out_mp4),
        ],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )

    keyframe_saved = False
    try:
        for f in range(n_frames):
            sim_t = sim_times[f]
            canvas = Image.new('RGB', (1280, 720), (14, 22, 30))
            draw = ImageDraw.Draw(canvas)
            for idx, (label, _, _, _, (ox, oy), accent) in enumerate(configs):
                canvas.paste(quad_frames[idx][f], (ox, oy))
                draw.rectangle([ox + 6, oy + 6, ox + 372, oy + 30], fill=(16, 26, 36))
                draw.text((ox + 12, oy + 9), label, fill=accent, font=font_lbl)
            draw.line([(640, 0), (640, 720)], fill=(248, 203, 129), width=2)
            draw.line([(0, 360), (1280, 360)], fill=(248, 203, 129), width=2)
            draw.rectangle([365, 692, 915, 716], fill=(14, 22, 30))
            draw.text((380, 695), f'P04-C08 · Vanguard Shield vs Wisp · RTS 16.6 · 1x · t={sim_t:04.2f}s', fill=(230, 238, 244), font=font_hdr)

            # Save keyframe right at spread follower contact beat (~t=3.68s)
            if not keyframe_saved and sim_t >= 3.68:
                canvas.save(str(OUT / 'vanguard_wisp_4way_keyframe.png'))
                keyframe_saved = True
            ffmpeg.stdin.write(canvas.tobytes())
    finally:
        ffmpeg.stdin.close()
        err = ffmpeg.stderr.read().decode('utf-8', errors='replace')
        rc = ffmpeg.wait()
        assert rc == 0, f'ffmpeg failed ({rc}): {err}'
    print('MONTAGE_4WAY_OK', flush=True)


def record_lancer_check_clip(browser):
    """Record 1280x720 30fps (1x normal speed) Reference (Left) vs Target ON/ON/OFF (Right)
    across Lancer Shield vs Brute, Lancer Spear vs Brute, and Lancer Spear vs Swift.
    Normal RTS zoom (span 16.6) primary + brief diagnostic close inspect (span 6.2) for spear contact.
    """
    ctx, page, _, _ = load_offline_page(browser, C08_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
    page.evaluate("""() => {
        document.getElementById('smallDuelPanel').style.display = 'none';
        const ml = document.getElementById('miniLab');
        if (ml) ml.style.display = 'none';
    }""")

    dt = 1.0 / 30.0
    segments = [
        ('shield', 'brute', 'Lancer Shield vs Brute', 180, 0),    # 6.0s RTS
        ('spear', 'brute', 'Lancer Spear vs Brute', 120, 60),    # 4.0s RTS + 2.0s close diagnostic
        ('spear', 'swift', 'Lancer Spear vs Swift', 120, 60),    # 4.0s RTS + 2.0s close diagnostic
    ]

    font_lg = ImageFont.truetype(FONT_PATH, 18)
    font_sm = ImageFont.truetype(FONT_PATH, 14)
    out_mp4 = OUT / '02_lancer_matchups_1x_rts.mp4'
    ffmpeg = subprocess.Popen(
        [
            'ffmpeg', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
            '-s', '1280x720', '-r', '30', '-i', '-',
            '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
            '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
            str(out_mp4),
        ],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )

    keyframe_saved = False
    try:
        for formation, opponent, title, rts_n, insp_n in segments:
            side_frames = [[], []]
            meta = []
            for side_idx, (sp, co, fw) in enumerate([(False, False, True), (True, True, False)]):
                page.evaluate("""([sp, co, fw, opponent, formation, dt]) => {
                    window.__SMALL_DUEL__.start({
                        spread: sp, contact: co, footwork: fw,
                        warband: 'lancer', opponent, formation, seed: 1,
                        invincibleAllies: true, invincibleEnemies: true,
                        legacyImpact: false, hpVisible: false, closeInspect: false
                    });
                    for (let i = 0; i < 75; i++) window.__FILM_STEP__(dt, 0, 0);
                    window.__FILM_RTS__();
                }""", [sp, co, fw, opponent, formation, dt])
                for view_tag, n_frames in [('RTS 16.6 · 1x', rts_n), ('Close 6.2 diagnostic · 1x', insp_n)]:
                    if n_frames <= 0:
                        continue
                    if 'Close' in view_tag:
                        page.evaluate("() => window.__FILM_INSPECT__()")
                    for _ in range(n_frames):
                        r = page.evaluate("([dt, w, h]) => window.__FILM_STEP__(dt, w, h)", [dt, 640, 720])
                        if side_idx == 0:
                            meta.append((view_tag, r['t']))
                        side_frames[side_idx].append(decode_b64_img(r['b64']))

            for f_i, (view_tag, sim_t) in enumerate(meta):
                frame = Image.new('RGB', (1280, 720))
                frame.paste(side_frames[0][f_i], (0, 0))
                frame.paste(side_frames[1][f_i], (640, 0))
                draw = ImageDraw.Draw(frame)
                draw.rectangle([0, 0, 1280, 38], fill=(16, 26, 36))
                draw.line([(640, 0), (640, 720)], fill=(248, 203, 129), width=2)
                draw.text((14, 9), 'Reference (OFF / OFF / ON)', fill=(190, 210, 224), font=font_lg)
                draw.text((654, 9), 'Target (ON / ON / OFF · No Footwork)', fill=(255, 221, 130), font=font_lg)
                draw.rectangle([365, 688, 915, 714], fill=(16, 26, 36))
                draw.text((380, 692), f'{title} · {view_tag} · t={sim_t:04.2f}s', fill=(230, 238, 244), font=font_sm)
                if not keyframe_saved and formation == 'spear' and opponent == 'brute' and 'RTS' in view_tag and sim_t >= 3.66:
                    frame.save(str(OUT / 'lancer_spear_contact_keyframe.png'))
                    keyframe_saved = True
                ffmpeg.stdin.write(frame.tobytes())
            print(f'  captured lancer segment: {title}', flush=True)
    finally:
        ctx.close()
        ffmpeg.stdin.close()
        err = ffmpeg.stderr.read().decode('utf-8', errors='replace')
        rc = ffmpeg.wait()
        assert rc == 0, f'ffmpeg failed ({rc}): {err}'
    print('LANCER_CLIPS_OK', flush=True)


def main():
    mode = sys.argv[3] if len(sys.argv) > 3 else 'all'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        try:
            if mode in ('all', 'viewports'):
                verify_viewports(browser)
            if mode in ('all', 'vanguard'):
                record_4way_vanguard_montage(browser)
            if mode in ('all', 'lancer'):
                record_lancer_check_clip(browser)
        finally:
            browser.close()
    print('ALL_BROWSER_AND_FILM_OK', flush=True)


if __name__ == '__main__':
    main()
