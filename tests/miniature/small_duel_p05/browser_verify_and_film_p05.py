"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch) and synchronized 1x normal-speed A/B/C comparison
montages for P-VIS-03 / P05-ARCHER (Elevated Bow Preparation, Deliberate Recovery,
Slight Forward-Ready Lean, Smooth Facing & One-Joint Sidestep).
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
P05_HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'artifacts' / 'P-VIS-03-P05' / 'Veilwards_P-VIS-03-P05_Archer_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P05'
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
            'p05Step(dt,dt);'
            'if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();'
            'render();'
            'if(cropW>0&&cropH>0){'
            'if(__comp.width!==cropW||__comp.height!==cropH){__comp.width=cropW;__comp.height=cropH;}'
            'const sw=__sceneEl.width,sh=__sceneEl.height;'
            'const sx=Math.max(0,Math.floor((sw-cropW)/2)),sy=Math.max(0,Math.floor((sh-cropH)/2));'
            '__compCtx.fillStyle="#213547";__compCtx.fillRect(0,0,cropW,cropH);'
            '__compCtx.drawImage(__sceneEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            '__compCtx.drawImage(__fxEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            'let maxElev=0,stepCount=0,recCount=0,drawCount=0;'
            'for(const s of state.squads){'
            'if(!s.alive||s.retired)continue;'
            'const g=individualVisuals.get(s.id);'
            'if(g)for(const m of g.members.values()){'
            'if((m.p05Elev||0)>maxElev)maxElev=m.p05Elev;'
            'if(m.p05StepActive)stepCount++;'
            'if(m.p05Phase==="recovery")recCount++;'
            'if(m.p05Phase==="draw")drawCount++;'
            '}}'
            'return {t:state.time,maxElev,stepCount,recCount,drawCount,b64:__comp.toDataURL("image/jpeg",0.94).slice(23)};'
            '}'
            'return {t:state.time};'
            '};\n'
            'window.__FILM_RTS__=()=>{'
            'const a=state.squads.find(u=>u.alive&&!u.retired),e=state.enemies[0];'
            'const cx=a&&e?(a.x+e.x)*.5:8.0,cz=a&&e?(a.z+e.z)*.5:7.0;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.20,span:CAMERA_DEFAULT_SPAN});'
            'resize();render();'
            '};\n'
            'window.__FILM_INSPECT__=()=>{'
            'const a=state.squads.find(u=>u.alive&&!u.retired);'
            'const cx=a?a.x+.3:6.3,cz=a?a.z:7.0;'
            'Object.assign(cameraRig,{x:cx-MAP_CENTER.x,z:cz-(H-1)/2,yaw:.20,span:5.4});'
            'resize();render();'
            '};\n'
            'render();\n'
            '})();'
        )
        page.set_content(html_text.replace(BOOT_TAIL, hook), timeout=90000)
        page.wait_for_function("typeof window.__FILM_STEP__ === 'function'", timeout=45000)
    else:
        page.goto(html_path.resolve().as_uri(), wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function("typeof window.__P05_ARCHER__ === 'object'", timeout=45000)
        page.wait_for_timeout(450)
    return ctx, page, errors, network_reqs


def decode_b64_img(b64_str):
    return Image.open(io.BytesIO(base64.b64decode(b64_str))).convert('RGB')


def verify_viewports(browser):
    raw_html = P05_HTML.read_text(encoding='utf-8')
    m_build = re.search(r'BENCHMARK_BUILD=(\{[^}]+\})', raw_html)
    build_meta = json.loads(m_build.group(1)) if m_build else {}
    assert build_meta.get('buildId') == 'P-VIS-03-P05-ARCHER', f'Unexpected buildId: {build_meta}'

    report = {
        'htmlFile': str(P05_HTML),
        'buildMeta': build_meta,
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, P05_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => ({
        s: window.__P05_ARCHER__.snapshot(),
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
    assert init['s']['mode'] == 'C' and init['s']['stepChance'] == 25
    assert init['s']['invincibleAllies'] is True and init['s']['invincibleEnemies'] is True
    assert init['s']['hpVisible'] is True
    assert init['drawerHidden'] is True
    assert init['badge'] == 'C · Preparation + sidestep (25%)', init['badge']
    assert 'P05 Archer' in init['title'], init['title']
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    page.click('#sdToggle')
    page.wait_for_timeout(200)
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    page.click('[data-mode="B"]')
    page.wait_for_timeout(200)
    s_b = page.evaluate("() => ({mode: window.__P05_ARCHER__.state.mode, badge: document.getElementById('smallDuelStateBadge').textContent, stepHidden: document.getElementById('sdStepRow').hidden})")
    assert s_b['mode'] == 'B' and s_b['badge'] == 'B · Archer preparation' and s_b['stepHidden'] is True

    page.click('[data-mode="A"]')
    page.wait_for_timeout(200)
    s_a = page.evaluate("() => ({mode: window.__P05_ARCHER__.state.mode, badge: document.getElementById('smallDuelStateBadge').textContent})")
    assert s_a['mode'] == 'A' and s_a['badge'] == 'A · Existing archer'

    page.click('[data-mode="C"]')
    page.wait_for_timeout(200)
    page.click('[data-step="100"]')
    page.wait_for_timeout(200)
    s_c100 = page.evaluate("() => ({mode: window.__P05_ARCHER__.state.mode, step: window.__P05_ARCHER__.state.stepChance, badge: document.getElementById('smallDuelStateBadge').textContent})")
    assert s_c100['mode'] == 'C' and s_c100['step'] == 100 and '(100%)' in s_c100['badge']

    page.click('#sdInvAllies')
    page.wait_for_timeout(150)
    page.click('#sdReplay')
    page.wait_for_timeout(200)
    after_rep = page.evaluate("() => window.__P05_ARCHER__.snapshot()")
    assert after_rep['invincibleAllies'] is False and after_rep['invincibleEnemies'] is True
    assert after_rep['mode'] == 'C' and after_rep['stepChance'] == 100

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
        ctx, page, errors, net = load_offline_page(browser, P05_HTML, vp, touch=True, freeze_raf=False)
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
        snap = page.evaluate("() => window.__P05_ARCHER__.snapshot()")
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
    Col 0 (x=0..426):    A · Existing archer
    Col 1 (x=427..853):  B · Archer preparation
    Col 2 (x=854..1280): C · Preparation + sidestep (25%)
    """
    modes = [
        ('A · Existing archer', 'A', 0, 426, (190, 210, 224)),
        ('B · Archer preparation', 'B', 427, 426, (156, 224, 198)),
        ('C · Prep + sidestep (25%)', 'C', 854, 426, (255, 221, 130)),
    ]
    ctx, page, _, _ = load_offline_page(browser, P05_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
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
        for squad_kind, opponent, formation, title, rts_n, insp_n in segments:
            col_frames = [[], [], []]
            meta = []
            c_activity = []
            for m_idx, (_, mode_key, _, cw, _) in enumerate(modes):
                page.evaluate("""([mode, squadKind, opponent, formation, dt]) => {
                    window.__P05_ARCHER__.start({
                        mode, stepChance: 25,
                        squadKind, opponent, formation, seed: 1,
                        invincibleAllies: true, invincibleEnemies: true, hpVisible: true
                    });
                    window.__FILM_RTS__();
                    for (let k = 0; k < 12; k++) window.__FILM_STEP__(dt, 0, 0);
                }""", [mode_key, squad_kind, opponent, formation, dt])

                for fi in range(rts_n):
                    st = page.evaluate("([dt, cw]) => window.__FILM_STEP__(dt, cw, 648)", [dt, cw])
                    col_frames[m_idx].append(decode_b64_img(st['b64']))
                    if m_idx == 0:
                        meta.append((st['t'], 'RTS 1x (default span)'))
                    if m_idx == 2:
                        c_activity.append((st['maxElev'], st['stepCount'], st['drawCount'], st['recCount']))

                if insp_n > 0:
                    page.evaluate("() => window.__FILM_INSPECT__()")
                    for fi in range(insp_n):
                        st = page.evaluate("([dt, cw]) => window.__FILM_STEP__(dt, cw, 648)", [dt, cw])
                        col_frames[m_idx].append(decode_b64_img(st['b64']))
                        if m_idx == 0:
                            meta.append((st['t'], 'Close 5.4 diagnostic (bow/hand)'))
                        if m_idx == 2:
                            c_activity.append((st['maxElev'], st['stepCount'], st['drawCount'], st['recCount']))

            total_seg = rts_n + insp_n
            # Pick crisp representative RTS frame (elevated aim / draw / sidestep) and close frame
            rts_key_i = max(range(min(rts_n, len(c_activity))),
                            key=lambda i: c_activity[i][0] * 2.0 + c_activity[i][1] * 3.0 + c_activity[i][2]) if rts_n > 0 else -1
            close_key_i = -1
            if insp_n > 0:
                close_key_i = max(range(rts_n, total_seg),
                                  key=lambda i: c_activity[i][0] * 3.0 + c_activity[i][2] * 2.0 + c_activity[i][1])

            for fi in range(total_seg):
                canvas = Image.new('RGB', (1280, 720), (14, 24, 34))
                draw = ImageDraw.Draw(canvas)
                for m_idx, (label, _, x0, cw, col_rgb) in enumerate(modes):
                    canvas.paste(col_frames[m_idx][fi], (x0, 38))
                    draw.rectangle([x0, 0, x0 + cw, 37], fill=(15, 25, 36))
                    draw.text((x0 + 10, 10), label, font=font_hdr, fill=col_rgb)
                draw.line([(426, 0), (426, 720)], fill=(120, 152, 178), width=2)
                draw.line([(853, 0), (853, 720)], fill=(120, 152, 178), width=2)
                draw.rectangle([0, 686, 1280, 720], fill=(12, 20, 30))
                t_val, cam_lbl = meta[fi]
                draw.text(
                    (12, 694),
                    f'P-VIS-03 P05-ARCHER | {title} | {cam_lbl} | t={t_val:04.2f}s | 1x Normal Speed (30fps) | Inv A+E ON',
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
            if mode in ('all', 'regiment'):
                record_abc_clip(
                    browser,
                    '01_archer_regiment_abc_1x_rts.mp4',
                    [
                        ('regiment5', 'brute', 'balanced', 'Regiment (5) vs Brute (Active Enemy)', 210, 90),
                        ('regiment5', 'skirmish', 'balanced', 'Regiment (5) vs Skirmish (2 Targets)', 180, 0),
                    ],
                    'keyframe_01_regiment_rts_abc.png',
                    'keyframe_01_regiment_close_abc.png',
                )
            if mode in ('all', 'wren'):
                record_abc_clip(
                    browser,
                    '02_wren_and_dual_abc_1x_rts.mp4',
                    [
                        ('wren', 'wisp', 'balanced', 'Wren (Cap+4) vs Wisp (Captain Planted)', 180, 90),
                        ('regiment10', 'brute', 'balanced', 'Dual-Half (10) Archers vs Brute', 180, 0),
                    ],
                    'keyframe_02_wren_rts_abc.png',
                    'keyframe_02_wren_close_abc.png',
                )
        finally:
            browser.close()


if __name__ == '__main__':
    main()
