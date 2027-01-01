"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch) and synchronized 1x normal-speed A/B comparison
videos for P-VIS-03 / P06-HEALER (Mira & Acolytes — Deliberate Casting,
Contextual Wand Standby, Vertical Sweep, Brief Hold/Lower & 120% Streak Spacing).
"""
import base64
import io
import json
from pathlib import Path
import re
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
P06_HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'artifacts' / 'P-VIS-03-P06' / 'Veilwards_P-VIS-03-P06_Healer_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P06'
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
            'p06Step(dt,dt);'
            'if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();'
            'render();'
            'if(cropW>0&&cropH>0){'
            'if(__comp.width!==cropW||__comp.height!==cropH){__comp.width=cropW;__comp.height=cropH;}'
            'const sw=__sceneEl.width,sh=__sceneEl.height;'
            'const sx=Math.max(0,Math.floor((sw-cropW)/2)),sy=Math.max(0,Math.floor((sh-cropH)/2));'
            '__compCtx.fillStyle="#213547";__compCtx.fillRect(0,0,cropW,cropH);'
            '__compCtx.drawImage(__sceneEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            '__compCtx.drawImage(__fxEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            'const mira=state.squads.find(u=>u.alive&&!u.retired&&u.type==="healer");'
            'const g=mira&&individualVisuals.get(mira.id);'
            'let capAmt=0,capPhase="",lines=activeLines.length;'
            'if(g?.captain){capAmt=g.captain.p06CastAmt||0;capPhase=g.captain.p06Phase||"";}'
            'return {t:state.time,capAmt,capPhase,lines,b64:__comp.toDataURL("image/jpeg",0.94).slice(23)};'
            '}'
            'return {t:state.time};'
            '};\n'
            'window.__FILM_RTS__=()=>{'
            'Object.assign(cameraRig,{x:7.2-MAP_CENTER.x,z:7.1-(H-1)/2,yaw:.22,span:CAMERA_DEFAULT_SPAN});'
            'resize();render();'
            '};\n'
            'window.__FILM_INSPECT__=()=>{'
            'const m=state.squads.find(u=>u.alive&&!u.retired&&u.type==="healer");'
            'const cx=m?m.x+.45:6.45,cz=m?m.z-.25:6.75;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.22,span:4.6});'
            'resize();render();'
            '};\n'
            'render();\n'
            '})();'
        )
        page.set_content(html_text.replace(BOOT_TAIL, hook), timeout=90000)
        page.wait_for_function("typeof window.__FILM_STEP__ === 'function'", timeout=45000)
    else:
        page.goto(html_path.resolve().as_uri(), wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function("typeof window.__P06_HEALER__ === 'object'", timeout=45000)
        page.wait_for_timeout(450)
    return ctx, page, errors, network_reqs


def decode_b64_img(b64_str):
    return Image.open(io.BytesIO(base64.b64decode(b64_str))).convert('RGB')


def verify_viewports(browser):
    raw_html = P06_HTML.read_text(encoding='utf-8')
    m_build = re.search(r'BENCHMARK_BUILD=(\{[^}]+\})', raw_html)
    build_meta = json.loads(m_build.group(1)) if m_build else {}
    assert build_meta.get('buildId') == 'P-VIS-03-P06-HEALER', f'Unexpected buildId: {build_meta}'

    report = {
        'htmlFile': str(P06_HTML),
        'buildMeta': build_meta,
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, P06_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => ({
        s: window.__P06_HEALER__.snapshot(),
        badge: document.getElementById('smallDuelStateBadge').textContent,
        drawerHidden: document.getElementById('smallDuelDrawer').hidden,
        spacingHidden: document.getElementById('sdSpacingRow').hidden,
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
    assert init['s']['mode'] == 'B' and init['s']['lineSpacingPct'] == 120
    assert init['drawerHidden'] is True and init['spacingHidden'] is False
    assert init['badge'] == 'B · New healer (120%)', init['badge']
    assert 'P06 Healer' in init['title'], init['title']
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    page.click('#sdToggle')
    page.wait_for_timeout(200)
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    # Test Mode A switch -> spacing slider must hide/disable!
    page.click('[data-mode="A"]')
    page.wait_for_timeout(200)
    s_a = page.evaluate("""() => ({
        mode: window.__P06_HEALER__.state.mode,
        badge: document.getElementById('smallDuelStateBadge').textContent,
        spacingHidden: document.getElementById('sdSpacingRow').hidden,
        sliderDisabled: document.getElementById('sdSpacingSlider').disabled
    })""")
    assert s_a['mode'] == 'A' and s_a['badge'] == 'A · Previous healer'
    assert s_a['spacingHidden'] is True and s_a['sliderDisabled'] is True

    # Switch back to B, adjust spacing slider to 100% and 140%, wound Wren, trigger Focused Mend, move Mira, replay
    page.click('[data-mode="B"]')
    page.wait_for_timeout(200)
    page.click('[data-spacing="100"]')
    page.wait_for_timeout(120)
    assert page.evaluate("() => window.__P06_HEALER__.state.lineSpacingPct") == 100
    page.evaluate("""() => {
        const el = document.getElementById('sdSpacingSlider');
        el.value = '140';
        el.dispatchEvent(new Event('input', {bubbles: true}));
    }""")
    page.wait_for_timeout(120)
    assert page.evaluate("() => window.__P06_HEALER__.state.lineSpacingPct") == 140
    page.click('#sdWoundWren')
    page.wait_for_timeout(120)
    page.click('#sdFocusedMend')
    page.wait_for_timeout(120)
    page.click('#sdMoveMira')
    page.wait_for_timeout(150)
    page.click('#sdReplay')
    page.wait_for_timeout(200)
    after_rep = page.evaluate("() => window.__P06_HEALER__.snapshot()")
    assert after_rep['mode'] == 'B' and after_rep['lineSpacingPct'] == 140

    report['glRenderer'] = init['glRenderer']
    report['viewports']['desktop_1280x720'] = {
        'errors': errors,
        'externalNetworkRequests': net,
        'initBadge': init['badge'],
        'badgeA': s_a['badge'],
        'spacingHiddenInA': s_a['spacingHidden'],
        'replayPreservedSpacing': after_rep['lineSpacingPct'],
        'pass': len(errors) == 0 and len(net) == 0,
    }
    ctx.close()

    # 2. Phone Portrait 390x844 & 3. Phone Landscape 844x390 (emulated touch)
    for label, vp, shot_name in [
        ('phone_portrait_390x844_touch', {'width': 390, 'height': 844}, 'browser_portrait_390x844.png'),
        ('phone_landscape_844x390_touch', {'width': 844, 'height': 390}, 'browser_landscape_844x390.png'),
    ]:
        ctx, page, errors, net = load_offline_page(browser, P06_HTML, vp, touch=True, freeze_raf=False)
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
        page.tap('[data-mode="A"]')
        page.wait_for_timeout(180)
        snap = page.evaluate("() => window.__P06_HEALER__.snapshot()")
        assert snap['mode'] == 'A'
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


def record_ab_clip(browser, clip_name, segments, keyframe_rts_name, keyframe_close_name):
    """Record 1280x720 30fps (1x normal speed) 2-column synchronized A / B comparison:
    Col 0 (x=0..639):   A · Previous healer (100% spacing)
    Col 1 (x=641..1280):B · New healer (120% spacing)
    """
    modes = [
        ('A · Previous healer (100% spacing)', 'A', 0, 639, (190, 210, 224)),
        ('B · New healer (120% spacing, tip-down & vertical sweep)', 'B', 641, 639, (255, 221, 130)),
    ]
    ctx, page, _, _ = load_offline_page(browser, P06_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
    page.evaluate("""() => {
        document.getElementById('smallDuelPanel').style.display = 'none';
        const ml = document.getElementById('miniLab');
        if (ml) ml.style.display = 'none';
    }""")

    font_hdr = ImageFont.truetype(FONT_PATH, 16)
    font_bot = ImageFont.truetype(FONT_PATH, 14)
    out_mp4 = OUT / clip_name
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

    dt = 1.0 / 30.0
    saved_rts = False
    saved_close = False
    try:
        for seg in segments:
            scenario, title, rts_n, insp_n, scripted = seg
            col_frames = [[], []]
            meta = []
            b_activity = []
            for m_idx, (_, mode_key, _, cw, _) in enumerate(modes):
                page.evaluate("""([mode, scenario, dt]) => {
                    window.__P06_HEALER__.start({
                        mode, lineSpacingPct: 120, scenario, seed: 1,
                        invincibleAllies: false, invincibleEnemies: true, hpVisible: true
                    });
                    window.__FILM_RTS__();
                    for (let k = 0; k < 8; k++) window.__FILM_STEP__(dt, 0, 0);
                }""", [mode_key, scenario, dt])

                for fi in range(rts_n):
                    if fi in scripted:
                        page.evaluate(scripted[fi])
                    st = page.evaluate("([dt, cw]) => window.__FILM_STEP__(dt, cw, 648)", [dt, cw])
                    col_frames[m_idx].append(decode_b64_img(st['b64']))
                    if m_idx == 0:
                        meta.append((st['t'], 'RTS 1x (default span)'))
                    if m_idx == 1:
                        b_activity.append((st['lines'], st['capAmt'], st['capPhase']))

                if insp_n > 0:
                    page.evaluate("() => window.__FILM_INSPECT__()")
                    for fi in range(insp_n):
                        key = rts_n + fi
                        if key in scripted:
                            page.evaluate(scripted[key])
                        st = page.evaluate("([dt, cw]) => window.__FILM_STEP__(dt, cw, 648)", [dt, cw])
                        col_frames[m_idx].append(decode_b64_img(st['b64']))
                        if m_idx == 0:
                            meta.append((st['t'], 'Close 4.6 diagnostic (wand grip/tip/lower)'))
                        if m_idx == 1:
                            b_activity.append((st['lines'], st['capAmt'], st['capPhase']))

            total_seg = rts_n + insp_n
            rts_key_i = max(range(min(rts_n, len(b_activity))),
                            key=lambda i: b_activity[i][0] * 2.0 + b_activity[i][1] * 4.0) if rts_n > 0 else -1
            close_key_i = -1
            if insp_n > 0:
                close_key_i = max(range(rts_n, total_seg),
                                  key=lambda i: b_activity[i][0] * 2.0 + b_activity[i][1] * 4.0)

            for fi in range(total_seg):
                canvas = Image.new('RGB', (1280, 720), (14, 24, 34))
                draw = ImageDraw.Draw(canvas)
                for m_idx, (label, _, x0, cw, col_rgb) in enumerate(modes):
                    canvas.paste(col_frames[m_idx][fi], (x0, 38))
                    draw.rectangle([x0, 0, x0 + cw, 37], fill=(15, 25, 36))
                    draw.text((x0 + 12, 10), label, font=font_hdr, fill=col_rgb)
                draw.line([(640, 0), (640, 720)], fill=(120, 152, 178), width=2)
                draw.rectangle([0, 686, 1280, 720], fill=(12, 20, 30))
                t_val, cam_lbl = meta[fi]
                draw.text(
                    (12, 694),
                    f'P-VIS-03 P06-HEALER | {title} | {cam_lbl} | t={t_val:04.2f}s | 1x Normal Speed (30fps) | A:100% vs B:120%',
                    font=font_bot,
                    fill=(232, 240, 246),
                )
                if not saved_rts and fi == rts_key_i:
                    canvas.save(str(OUT / keyframe_rts_name))
                    saved_rts = True
                if not saved_close and fi == close_key_i:
                    canvas.save(str(OUT / keyframe_close_name))
                    saved_close = True
                ffmpeg.stdin.write(canvas.tobytes())
    finally:
        ffmpeg.stdin.close()
        err = ffmpeg.stderr.read().decode('utf-8', errors='replace')
        rc = ffmpeg.wait()
        ctx.close()
        if rc != 0:
            raise RuntimeError(f'ffmpeg failed ({rc}): {err[-500:]}')
    print(f'VIDEO_OK {out_mp4} ({out_mp4.stat().st_size} bytes)', flush=True)


def main():
    mode = sys.argv[3] if len(sys.argv) > 3 else 'all'
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        try:
            if mode in ('all', 'viewports'):
                verify_viewports(browser)
            if mode in ('all', 'support'):
                record_ab_clip(
                    browser,
                    '01_healer_support_ab_1x_rts.mp4',
                    [
                        (
                            'support',
                            'Mira + Bran + Wren vs Brute · Heal + Focused Mend + Close Diagnostic',
                            180,
                            120,
                            {
                                55: "() => window.__P06_HEALER__.focusedMend()",
                                195: "() => window.__P06_HEALER__.wound('vanguard', '25')",
                            },
                        ),
                    ],
                    'keyframe_01_support_rts_ab.png',
                    'keyframe_01_support_close_ab.png',
                )
            if mode in ('all', 'motion'):
                record_ab_clip(
                    browser,
                    '02_healer_walkcast_and_turn_ab_1x_rts.mp4',
                    [
                        (
                            'multi',
                            'Multi-Patient Directional Turn (Bran -> Wren) + Walking Cast',
                            240,
                            60,
                            {
                                40: "() => window.__P06_HEALER__.wound('archer', '50')",
                                115: "() => { const m = state.squads.find(u => u.type === 'healer'); if (m) action(m.id, {type:'move', x:5, z:9}); }",
                                145: "() => window.__P06_HEALER__.focusedMend()",
                                255: "() => window.__P06_HEALER__.wound('vanguard', '25')",
                            },
                        ),
                    ],
                    'keyframe_02_motion_rts_ab.png',
                    'keyframe_02_motion_close_ab.png',
                )
        finally:
            browser.close()


if __name__ == '__main__':
    main()
