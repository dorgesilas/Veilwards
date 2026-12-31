"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch) and synchronized 1x normal-speed A/B/C comparison
montages for P-VIS-03 / P04-C09 (Posture, soft clearance & micro-hops).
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
C09_HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'artifacts' / 'P-VIS-03-P04-C09' / 'Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P04-C09'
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
            'let hopLift=0;'
            'const g=state.squads[0]&&individualVisuals.get(state.squads[0].id);'
            'if(g)for(const m of g.members.values())if(!m.captain&&(m.hopLift||0)>hopLift)hopLift=m.hopLift;'
            'return {t:state.time,hopLift,b64:__comp.toDataURL("image/jpeg",0.94).slice(23)};'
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


def decode_b64_img(b64_str):
    return Image.open(io.BytesIO(base64.b64decode(b64_str))).convert('RGB')


def verify_viewports(browser):
    raw_html = C09_HTML.read_text(encoding='utf-8')
    m_build = re.search(r'BENCHMARK_BUILD=(\{[^}]+\})', raw_html)
    build_meta = json.loads(m_build.group(1)) if m_build else {}
    assert build_meta.get('buildId') == 'P-VIS-03-P04-C09', f'Unexpected buildId: {build_meta}'

    report = {
        'htmlFile': str(C09_HTML),
        'buildMeta': build_meta,
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, C09_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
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
    assert init['s']['mode'] == 'C' and init['s']['hopChance'] == 50
    assert init['s']['invincibleAllies'] is True and init['s']['invincibleEnemies'] is True
    assert init['s']['hpVisible'] is True
    assert init['drawerHidden'] is True
    assert init['badge'] == 'C · Ready stance + hops (50%)', init['badge']
    assert 'P04 C09' in init['title'], init['title']
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    page.click('#sdToggle')
    page.wait_for_timeout(200)
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    # Test mode switching C -> B -> A -> C and hop chance 100% -> 0% -> 50%
    page.click('[data-mode="B"]')
    page.wait_for_timeout(200)
    s_b = page.evaluate("() => ({mode: window.__SMALL_DUEL__.state.mode, badge: document.getElementById('smallDuelStateBadge').textContent, hopHidden: document.getElementById('sdHopRow').hidden})")
    assert s_b['mode'] == 'B' and s_b['badge'] == 'B · Ready stance' and s_b['hopHidden'] is True

    page.click('[data-mode="A"]')
    page.wait_for_timeout(200)
    s_a = page.evaluate("() => ({mode: window.__SMALL_DUEL__.state.mode, badge: document.getElementById('smallDuelStateBadge').textContent})")
    assert s_a['mode'] == 'A' and s_a['badge'] == 'A · Current footwork'

    page.click('[data-mode="C"]')
    page.wait_for_timeout(200)
    page.click('[data-hop="100"]')
    page.wait_for_timeout(200)
    s_c100 = page.evaluate("() => ({mode: window.__SMALL_DUEL__.state.mode, hop: window.__SMALL_DUEL__.state.hopChance, badge: document.getElementById('smallDuelStateBadge').textContent})")
    assert s_c100['mode'] == 'C' and s_c100['hop'] == 100 and '(100%)' in s_c100['badge']

    # Independent live invincibility toggle + Replay persistence
    page.click('#sdInvAllies')
    page.wait_for_timeout(150)
    page.click('#sdReplay')
    page.wait_for_timeout(200)
    after_rep = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
    assert after_rep['invincibleAllies'] is False and after_rep['invincibleEnemies'] is True
    assert after_rep['mode'] == 'C' and after_rep['hopChance'] == 100

    report['glRenderer'] = init['glRenderer']
    report['viewports']['desktop_1280x720'] = {
        'errors': errors,
        'externalNetworkRequests': net,
        'initBadge': init['badge'],
        'badgeB': s_b['badge'],
        'badgeA': s_a['badge'],
        'pass': len(errors) == 0 and len(net) == 0,
    }
    ctx.close()

    # 2. Phone Portrait 390x844 & 3. Phone Landscape 844x390 (emulated touch)
    for label, vp, shot_name in [
        ('phone_portrait_390x844_touch', {'width': 390, 'height': 844}, 'browser_portrait_390x844.png'),
        ('phone_landscape_844x390_touch', {'width': 844, 'height': 390}, 'browser_landscape_844x390.png'),
    ]:
        ctx, page, errors, net = load_offline_page(browser, C09_HTML, vp, touch=True, freeze_raf=False)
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
        page.tap('[data-mode="B"]')
        page.wait_for_timeout(180)
        snap = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
        assert snap['mode'] == 'B'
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


def record_abc_clip(browser, clip_name, segments, keyframe_rts_name, keyframe_close_name):
    """Record 1280x720 30fps (1x normal speed) 3-column synchronized A / B / C comparison:
    Col 0 (x=0..426):   A · Current footwork
    Col 1 (x=427..853): B · Ready stance
    Col 2 (x=854..1280):C · Ready stance + hops (50%)
    """
    modes = [
        ('A · Current footwork', 'A', 0, 426, (190, 210, 224)),
        ('B · Ready stance', 'B', 427, 426, (156, 224, 198)),
        ('C · Ready + hops (50%)', 'C', 854, 426, (255, 221, 130)),
    ]
    ctx, page, _, _ = load_offline_page(browser, C09_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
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
        for warband, opponent, formation, title, rts_n, insp_n in segments:
            col_frames = [[], [], []]
            meta = []
            c_lifts = []
            for m_idx, (_, mode_key, _, cw, _) in enumerate(modes):
                page.evaluate("""([mode, warband, opponent, formation, dt]) => {
                    window.__SMALL_DUEL__.start({
                        mode, hopChance: 50,
                        warband, opponent, formation, seed: 1,
                        invincibleAllies: true, invincibleEnemies: true,
                        hpVisible: false, closeInspect: false
                    });
                    for (let i = 0; i < 78; i++) window.__FILM_STEP__(dt, 0, 0);
                    window.__FILM_RTS__();
                }""", [mode_key, warband, opponent, formation, dt])
                for view_tag, n_frames in [('RTS 16.6 · 1x', rts_n), ('Close 6.2 diagnostic · 1x', insp_n)]:
                    if n_frames <= 0:
                        continue
                    if 'Close' in view_tag:
                        page.evaluate("() => window.__FILM_INSPECT__()")
                    for _ in range(n_frames):
                        r = page.evaluate("([dt, w, h]) => window.__FILM_STEP__(dt, w, h)", [dt, cw, 720])
                        if m_idx == 0:
                            meta.append((view_tag, r['t']))
                        if m_idx == 2:
                            c_lifts.append(r.get('hopLift', 0))
                        col_frames[m_idx].append(decode_b64_img(r['b64']))

            # Pick peak airborne C hop frame in RTS view (or fallback t >= 4.0s) for crisp keyframe
            best_rts_idx = None
            best_rts_lift = 0.0
            for idx_f, (vt, st) in enumerate(meta):
                if 'RTS' in vt and idx_f < len(c_lifts) and c_lifts[idx_f] > best_rts_lift:
                    best_rts_lift = c_lifts[idx_f]
                    best_rts_idx = idx_f

            for f_i, (view_tag, sim_t) in enumerate(meta):
                frame = Image.new('RGB', (1280, 720), (14, 22, 30))
                for m_idx, (_, _, ox, _, _) in enumerate(modes):
                    frame.paste(col_frames[m_idx][f_i], (ox, 0))
                draw = ImageDraw.Draw(frame)
                draw.rectangle([0, 0, 1280, 36], fill=(16, 26, 36))
                draw.line([(426, 0), (426, 720)], fill=(248, 203, 129), width=2)
                draw.line([(853, 0), (853, 720)], fill=(248, 203, 129), width=2)
                for label, _, ox, _, accent in modes:
                    draw.text((ox + 12, 9), label, fill=accent, font=font_hdr)
                draw.rectangle([340, 688, 940, 714], fill=(16, 26, 36))
                draw.text((356, 692), f'P04-C09 · {title} · {view_tag} · t={sim_t:04.2f}s', fill=(230, 238, 244), font=font_bot)

                if not saved_rts and keyframe_rts_name and 'RTS' in view_tag:
                    if (best_rts_idx is not None and f_i == best_rts_idx) or (best_rts_idx is None and sim_t >= 4.0):
                        frame.save(str(OUT / keyframe_rts_name))
                        saved_rts = True
                if not saved_close and keyframe_close_name and 'Close' in view_tag and f_i >= rts_n + 25:
                    frame.save(str(OUT / keyframe_close_name))
                    saved_close = True
                ffmpeg.stdin.write(frame.tobytes())
            print(f'  captured segment: {title} (peak C hopLift={best_rts_lift:.4f})', flush=True)
    finally:
        ctx.close()
        ffmpeg.stdin.close()
        err = ffmpeg.stderr.read().decode('utf-8', errors='replace')
        rc = ffmpeg.wait()
        assert rc == 0, f'ffmpeg failed ({rc}): {err}'
    print(f'CLIP_OK: {clip_name}', flush=True)


def main():
    mode = sys.argv[3] if len(sys.argv) > 3 else 'all'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        try:
            if mode in ('all', 'viewports'):
                verify_viewports(browser)
            if mode in ('all', 'vanguard'):
                record_abc_clip(
                    browser,
                    '01_vanguard_wisp_abc_1x_rts.mp4',
                    [('vanguard', 'wisp', 'shield', 'Vanguard Shield vs Wisp', 240, 90)],  # 8.0s RTS (4 cycles) + 3.0s close
                    'vanguard_wisp_abc_rts_keyframe.png',
                    'vanguard_wisp_abc_close_keyframe.png',
                )
            if mode in ('all', 'lancer'):
                record_abc_clip(
                    browser,
                    '02_lancer_abc_1x_rts.mp4',
                    [
                        ('lancer', 'brute', 'shield', 'Lancer Shield vs Brute', 180, 0),   # 6.0s RTS
                        ('lancer', 'brute', 'spear', 'Lancer Spear vs Brute', 120, 60),   # 4.0s RTS + 2.0s close
                        ('lancer', 'swift', 'spear', 'Lancer Spear vs Swift', 120, 0),    # 4.0s RTS
                    ],
                    'lancer_brute_abc_rts_keyframe.png',
                    'lancer_brute_abc_close_keyframe.png',
                )
        finally:
            browser.close()
    print('ALL_BROWSER_AND_FILM_OK', flush=True)


if __name__ == '__main__':
    main()
