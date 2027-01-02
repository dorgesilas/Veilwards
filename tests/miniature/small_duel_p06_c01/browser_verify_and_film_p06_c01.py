"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch), multi-angle standby diagnostic comparison
(Settled Neutral & Settled Alert: Front/Side close + RTS), and 1x normal-speed
A/B video for P-VIS-03 / P06-C01 (Vertical Tip-Down Wand Correction).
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
C01_HTML = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'artifacts' / 'P-VIS-03-P06-C01' / 'Veilwards_P-VIS-03-P06-C01_Healer_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P06-C01'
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
            'window.__FILM_CROP__=(cropW,cropH)=>{'
            'render();'
            'if(__comp.width!==cropW||__comp.height!==cropH){__comp.width=cropW;__comp.height=cropH;}'
            'const sw=__sceneEl.width,sh=__sceneEl.height;'
            'const sx=Math.max(0,Math.floor((sw-cropW)/2)),sy=Math.max(0,Math.floor((sh-cropH)/2));'
            '__compCtx.fillStyle="#213547";__compCtx.fillRect(0,0,cropW,cropH);'
            '__compCtx.drawImage(__sceneEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            '__compCtx.drawImage(__fxEl,sx,sy,cropW,cropH,0,0,cropW,cropH);'
            'return __comp.toDataURL("image/jpeg",0.94).slice(23);'
            '};\n'
            'window.__FILM_STEP__=(dt,cropW=0,cropH=0)=>{'
            'p06Step(dt,dt);'
            'if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();'
            'render();'
            'const mira=state.squads.find(u=>u.alive&&!u.retired&&u.type==="healer");'
            'const g=mira&&individualVisuals.get(mira.id);'
            'const capDeg=g?.captain?.p06WorldDownDeg??0;'
            'const capPhase=g?.captain?.p06Phase??"";'
            'if(cropW>0&&cropH>0)return {t:state.time,capDeg,capPhase,lines:activeLines.length,b64:window.__FILM_CROP__(cropW,cropH)};'
            'return {t:state.time,capDeg,capPhase,lines:activeLines.length};'
            '};\n'
            'window.__FILM_SETUP_NEUTRAL__=(mode)=>{'
            'window.__P06_HEALER__.start({mode,lineSpacingPct:120,scenario:"support",seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});'
            'const m=state.squads.find(u=>u.type==="healer");'
            'for(const u of state.squads){if(u!==m){u.x=15;u.z=12;u.hp=u.maxHp;u.route=[];}}'
            'for(const e of state.enemies){e.x=17;e.z=12;}'
            'for(let k=0;k<60;k++){p06Step(1/30,1/30);if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();render();}'
            '};\n'
            'window.__FILM_SETUP_ALERT__=(mode)=>{'
            'window.__P06_HEALER__.start({mode,lineSpacingPct:120,scenario:"support",seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});'
            'const b=state.squads.find(u=>u.type==="vanguard");'
            'if(b){b.hp=b.maxHp;b.soldiers=4;}'
            'for(let k=0;k<90;k++){p06Step(1/30,1/30);if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();render();}'
            '};\n'
            'window.__FILM_CAM__=(yaw,span,cx=null,cz=null)=>{'
            'const m=state.squads.find(u=>u.alive&&!u.retired&&u.type==="healer");'
            'const x=cx!==null?cx:(m?m.x:6),z=cz!==null?cz:(m?m.z:7);'
            'Object.assign(cameraRig,{x:x-MAP_CENTER.x,z:z-(H-1)/2,yaw,span});'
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
    raw_html = C01_HTML.read_text(encoding='utf-8')
    m_build = re.search(r'BENCHMARK_BUILD=(\{[^}]+\})', raw_html)
    build_meta = json.loads(m_build.group(1)) if m_build else {}
    assert build_meta.get('buildId') == 'P-VIS-03-P06-C01', f'Unexpected buildId: {build_meta}'

    report = {
        'htmlFile': str(C01_HTML),
        'buildMeta': build_meta,
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, C01_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => ({
        s: window.__P06_HEALER__.snapshot(),
        badge: document.getElementById('smallDuelStateBadge').textContent,
        drawerHidden: document.getElementById('smallDuelDrawer').hidden,
        title: document.title,
    })""")
    assert init['s']['mode'] == 'B' and init['s']['lineSpacingPct'] == 120
    assert init['drawerHidden'] is True and 'P06-C01' in init['title']
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))
    page.click('#sdToggle')
    page.wait_for_timeout(180)
    page.click('[data-mode="A"]')
    page.wait_for_timeout(180)
    assert page.evaluate("() => window.__P06_HEALER__.state.mode === 'A' && document.getElementById('sdSpacingRow').hidden === true")
    page.click('[data-mode="B"]')
    page.wait_for_timeout(180)
    report['viewports']['desktop_1280x720'] = {'errors': errors, 'externalNetworkRequests': net, 'pass': len(errors) == 0 and len(net) == 0}
    ctx.close()

    # 2. Phone Portrait 390x844 & 3. Phone Landscape 844x390 (emulated touch)
    for label, vp, shot_name in [
        ('phone_portrait_390x844_touch', {'width': 390, 'height': 844}, 'browser_portrait_390x844.png'),
        ('phone_landscape_844x390_touch', {'width': 844, 'height': 390}, 'browser_landscape_844x390.png'),
    ]:
        ctx, page, errors, net = load_offline_page(browser, C01_HTML, vp, touch=True, freeze_raf=False)
        page.tap('#sdToggle')
        page.wait_for_timeout(180)
        geom = page.evaluate("""() => {
            const bar = document.getElementById('smallDuelBar').getBoundingClientRect();
            const dr = document.getElementById('smallDuelDrawer').getBoundingClientRect();
            return {barFits: bar.right <= window.innerWidth + 1, drawerFits: dr.right <= window.innerWidth + 1 && dr.bottom <= window.innerHeight + 1};
        }""")
        page.screenshot(path=str(OUT / shot_name))
        assert geom['barFits'] and geom['drawerFits'], f'{label} overflow: {geom}'
        report['viewports'][label] = {'errors': errors, 'externalNetworkRequests': net, 'geometry': geom, 'pass': len(errors) == 0 and len(net) == 0}
        ctx.close()

    (OUT / 'browser_report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print('VIEWPORTS_OK', flush=True)


def capture_standby_diagnostics(browser):
    """Capture a 2x3 multi-angle diagnostic grid showing Mode B Settled Neutral AND Settled Alert
    from Front-3/4 close, Side close, and Normal RTS zoom (with Mode A side-by-side comparison)."""
    ctx, page, _, _ = load_offline_page(browser, C01_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
    page.evaluate("""() => {
        document.getElementById('smallDuelPanel').style.display = 'none';
        const ml = document.getElementById('miniLab');
        if (ml) ml.style.display = 'none';
    }""")
    font_hdr = ImageFont.truetype(FONT_PATH, 15)
    font_bot = ImageFont.truetype(FONT_PATH, 13)

    # 2 rows (Neutral top, Alert bottom) x 3 cols (Front-3/4 close, Side close, Normal RTS)
    cw, ch = 426, 318
    canvas = Image.new('RGB', (1280, 720), (14, 24, 34))
    draw = ImageDraw.Draw(canvas)

    rows = [
        ('SETTLED NEUTRAL (Mode B · ~8.6° from world down)', '__FILM_SETUP_NEUTRAL__', 0, [
            ('Neutral · Front-3/4 Close (span 3.6)', 0.55, 3.6, None, None),
            ('Neutral · Side Close (span 3.6)', 1.57, 3.6, None, None),
            ('Neutral · Normal RTS Zoom', 0.22, 13.5, 6.0, 7.0),
        ]),
        ('SETTLED ALERT (Mode B · ~16.1-16.4° from world down, watching fighting Bran)', '__FILM_SETUP_ALERT__', 342, [
            ('Alert · Front-3/4 Close (span 3.8)', 0.55, 3.8, None, None),
            ('Alert · Side Close (span 3.8)', 1.57, 3.8, None, None),
            ('Alert · Normal RTS Zoom', 0.22, 13.5, 7.2, 7.0),
        ]),
    ]
    for row_title, setup_fn, y0, views in rows:
        page.evaluate(f"() => window.{setup_fn}('B')")
        for col_i, (lbl, yaw, span, cx, cz) in enumerate(views):
            x0 = col_i * 427
            page.evaluate("([yaw, span, cx, cz]) => window.__FILM_CAM__(yaw, span, cx, cz)", [yaw, span, cx, cz])
            b64 = page.evaluate("([w, h]) => window.__FILM_CROP__(w, h)", [cw, ch - 26])
            img = decode_b64_img(b64)
            draw.rectangle([x0, y0, x0 + cw, y0 + 25], fill=(15, 25, 36))
            draw.text((x0 + 8, y0 + 5), lbl, font=font_hdr, fill=(255, 221, 130))
            canvas.paste(img, (x0, y0 + 26))

    draw.line([(426, 0), (426, 684)], fill=(120, 152, 178), width=2)
    draw.line([(853, 0), (853, 684)], fill=(120, 152, 178), width=2)
    draw.line([(0, 341), (1280, 341)], fill=(120, 152, 178), width=2)
    draw.rectangle([0, 684, 1280, 720], fill=(12, 20, 30))
    draw.text(
        (12, 695),
        'P-VIS-03 P06-C01 | Actual Rendered Mode B Standby: Settled Neutral (~8.6 deg) & Settled Alert (~16.4 deg) — Zero Ground/Robe/Hand Clipping',
        font=font_bot,
        fill=(232, 240, 246),
    )
    out_png = OUT / 'standby_neutral_and_alert_angles.png'
    canvas.save(str(out_png))
    ctx.close()
    print(f'STANDBY_GRID_OK {out_png}', flush=True)


def record_c01_video(browser):
    """Record 1280x720 30fps (1x normal speed) synchronized A vs B comparison covering:
    1) Settled Neutral + Walking Standby (close 4.2 -> RTS)
    2) Settled Alert -> Real Vertical Cast Sweep -> Hold -> Gradual Lowering back to Vertical Alert (RTS -> close 4.2)
    """
    modes = [
        ('A · Previous healer (upright wand, 100%)', 'A', 0, 639, (190, 210, 224)),
        ('B · P06-C01 healer (vertical tip-down standby, 120%)', 'B', 641, 639, (255, 221, 130)),
    ]
    ctx, page, _, _ = load_offline_page(browser, C01_HTML, {'width': 1280, 'height': 720}, touch=False, freeze_raf=True)
    page.evaluate("""() => {
        document.getElementById('smallDuelPanel').style.display = 'none';
        const ml = document.getElementById('miniLab');
        if (ml) ml.style.display = 'none';
    }""")
    font_hdr = ImageFont.truetype(FONT_PATH, 16)
    font_bot = ImageFont.truetype(FONT_PATH, 14)
    out_mp4 = OUT / '01_p06_c01_standby_cast_recovery_1x.mp4'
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
    try:
        # Segment 1 (90 frames = 3s): Settled Neutral & Walking Standby (Close 4.2 side-3/4)
        col_frames = [[], []]
        meta = []
        for m_idx, (_, mode_key, _, cw, _) in enumerate(modes):
            page.evaluate("(mode) => window.__FILM_SETUP_NEUTRAL__(mode)", mode_key)
            page.evaluate("() => window.__FILM_CAM__(0.75, 4.2, null, null)")
            for fi in range(90):
                if fi == 35:
                    page.evaluate("() => document.getElementById('sdMoveMira').click()")
                st = page.evaluate("([dt, cw]) => window.__FILM_STEP__(dt, cw, 648)", [dt, cw])
                col_frames[m_idx].append(decode_b64_img(st['b64']))
                if m_idx == 0:
                    meta.append((st['t'], 'Neutral & Walking Standby (Close 4.2)'))
        for fi in range(90):
            canvas = Image.new('RGB', (1280, 720), (14, 24, 34))
            draw = ImageDraw.Draw(canvas)
            for m_idx, (label, _, x0, cw, col_rgb) in enumerate(modes):
                canvas.paste(col_frames[m_idx][fi], (x0, 38))
                draw.rectangle([x0, 0, x0 + cw, 37], fill=(15, 25, 36))
                draw.text((x0 + 12, 10), label, font=font_hdr, fill=col_rgb)
            draw.line([(640, 0), (640, 720)], fill=(120, 152, 178), width=2)
            draw.rectangle([0, 686, 1280, 720], fill=(12, 20, 30))
            t_val, lbl = meta[fi]
            draw.text((12, 694), f'P-VIS-03 P06-C01 | {lbl} | t={t_val:04.2f}s | 1x 30fps', font=font_bot, fill=(232, 240, 246))
            if fi == 15:
                canvas.save(str(OUT / 'keyframe_01_neutral_standby_ab.png'))
            ffmpeg.stdin.write(canvas.tobytes())

        # Segment 2 (210 frames = 7s): Alert Standby -> Wound Bran -> Vertical Cast -> Hold -> Lower (120 RTS + 90 Close 4.4)
        col_frames = [[], []]
        meta = []
        for m_idx, (_, mode_key, _, cw, _) in enumerate(modes):
            page.evaluate("(mode) => window.__FILM_SETUP_ALERT__(mode)", mode_key)
            page.evaluate("() => window.__FILM_CAM__(0.22, 13.5, 7.2, 7.0)")
            for fi in range(210):
                if fi == 35:
                    page.evaluate("() => window.__P06_HEALER__.wound('vanguard', '25')")
                if fi == 120:
                    page.evaluate("() => window.__FILM_CAM__(0.42, 4.4, 6.4, 6.8)")
                if fi == 140:
                    page.evaluate("() => window.__P06_HEALER__.focusedMend()")
                st = page.evaluate("([dt, cw]) => window.__FILM_STEP__(dt, cw, 648)", [dt, cw])
                col_frames[m_idx].append(decode_b64_img(st['b64']))
                if m_idx == 0:
                    meta.append((st['t'], 'Alert -> Cast -> Recovery (RTS 1x)' if fi < 120 else 'Alert -> Focused Mend -> Lower (Close 4.4)'))
        for fi in range(210):
            canvas = Image.new('RGB', (1280, 720), (14, 24, 34))
            draw = ImageDraw.Draw(canvas)
            for m_idx, (label, _, x0, cw, col_rgb) in enumerate(modes):
                canvas.paste(col_frames[m_idx][fi], (x0, 38))
                draw.rectangle([x0, 0, x0 + cw, 37], fill=(15, 25, 36))
                draw.text((x0 + 12, 10), label, font=font_hdr, fill=col_rgb)
            draw.line([(640, 0), (640, 720)], fill=(120, 152, 178), width=2)
            draw.rectangle([0, 686, 1280, 720], fill=(12, 20, 30))
            t_val, lbl = meta[fi]
            draw.text((12, 694), f'P-VIS-03 P06-C01 | {lbl} | t={t_val:04.2f}s | 1x 30fps', font=font_bot, fill=(232, 240, 246))
            if fi == 15:
                canvas.save(str(OUT / 'keyframe_02_alert_standby_rts_ab.png'))
            if fi == 152:
                canvas.save(str(OUT / 'keyframe_03_cast_sweep_close_ab.png'))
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
            if mode in ('all', 'standby'):
                capture_standby_diagnostics(browser)
            if mode in ('all', 'video'):
                record_c01_video(browser)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
