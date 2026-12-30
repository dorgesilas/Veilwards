"""Offline browser verification (Desktop 1280x720, Phone Portrait 390x844 touch,
Phone Landscape 844x390 touch) and brief normal-zoom (span 16.6, 1x speed)
playable evidence clip for P-VIS-03 / P04-C07-A01.
"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
HTML_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dist' / 'Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P04-C07-A01'
OUT.mkdir(parents=True, exist_ok=True)

BOOT_TAIL = 'scheduleFrame();\n})();'
FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
CHROMIUM_ARGS = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
]


def load_offline_page(browser, html_text, viewport, touch=False, freeze_raf=False):
    ctx = browser.new_context(viewport=viewport, has_touch=touch, is_mobile=touch, offline=True)
    page = ctx.new_page()
    errors = []
    network_reqs = []
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    page.on('request', lambda r: network_reqs.append(r.url) if not r.url.startswith(('data:', 'blob:', 'about:', 'file:')) else None)

    if freeze_raf:
        assert html_text.count(BOOT_TAIL) == 1
        hook = (
            'window.__FILM_STEP__=(dt)=>{'
            'smallDuelStep(dt,dt);'
            'if(typeof updateEnemyOccupation==="function")updateEnemyOccupation();'
            'render();'
            'return {t:state.time,allyHp:state.squads[0]?.hp??0,enemyHp:state.enemies[0]?.hp??0};'
            '};\n'
            'window.__FILM_CAM__=(o)=>{Object.assign(cameraRig,o);resize();render();};\n'
            'render();\n'
            '})();'
        )
        page.set_content(html_text.replace(BOOT_TAIL, hook), timeout=90000)
        page.wait_for_function("typeof window.__FILM_STEP__ === 'function'", timeout=45000)
    else:
        page.goto(HTML_PATH.resolve().as_uri(), wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function("typeof window.__SMALL_DUEL__ === 'object'", timeout=45000)
        page.wait_for_timeout(450)
    return ctx, page, errors, network_reqs


def verify_viewports(browser, html_text):
    report = {
        'htmlFile': str(HTML_PATH),
        'environment': 'Headless Chromium (Playwright) with ANGLE SwiftShader software WebGL; touch/mobile emulated; offline=True',
        'viewports': {},
    }

    # 1. Desktop 1280x720
    ctx, page, errors, net = load_offline_page(browser, html_text, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => {
        const s = window.__SMALL_DUEL__.snapshot();
        const summary = document.getElementById('smallDuelSummary').textContent;
        const drawerHidden = document.getElementById('smallDuelDrawer').hidden;
        return {s, summary, drawerHidden};
    }""")
    assert init['s']['invincibleAllies'] is True and init['s']['invincibleEnemies'] is True
    assert init['s']['impactResponse'] is False and init['s']['hpVisible'] is True
    assert 'Inv:A+E' in init['summary']
    assert init['drawerHidden'] is True
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    page.click('#sdToggle')
    page.wait_for_timeout(200)
    btns = page.evaluate("""() => ({
        alliesText: document.getElementById('sdInvAllies').textContent,
        alliesPressed: document.getElementById('sdInvAllies').getAttribute('aria-pressed'),
        enemiesText: document.getElementById('sdInvEnemies').textContent,
        enemiesPressed: document.getElementById('sdInvEnemies').getAttribute('aria-pressed'),
    })""")
    assert btns['alliesPressed'] == 'true' and btns['enemiesPressed'] == 'true'
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    # Live toggle Invincible allies OFF, then check persistence across Mode C and Replay
    page.click('#sdInvAllies')
    page.wait_for_timeout(150)
    after_toggle = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
    assert after_toggle['invincibleAllies'] is False and after_toggle['invincibleEnemies'] is True
    assert after_toggle['squads'][0]['invulnerable'] is False and after_toggle['enemies'][0]['invulnerable'] is True

    page.click('[data-mode="C"]')
    page.wait_for_timeout(250)
    page.click('#sdReplay')
    page.wait_for_timeout(250)
    after_reset = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
    assert after_reset['mode'] == 'C'
    assert after_reset['invincibleAllies'] is False and after_reset['invincibleEnemies'] is True

    # Toggle Impact & HP independently
    page.click('#sdImpact')
    page.click('#sdHp')
    page.wait_for_timeout(150)
    sw = page.evaluate("() => ({imp: window.__SMALL_DUEL__.state.impactResponse, hp: window.__SMALL_DUEL__.state.hpVisible})")
    assert sw['imp'] is True and sw['hp'] is False

    report['viewports']['desktop_1280x720'] = {
        'errors': errors,
        'externalNetworkRequests': net,
        'initialSummary': init['summary'],
        'protectButtons': btns,
        'liveToggleRetainedAcrossModeAndReplay': True,
        'switchesIndependent': True,
        'pass': len(errors) == 0 and len(net) == 0,
    }
    ctx.close()

    # 2. Phone Portrait 390x844 & 3. Phone Landscape 844x390 (emulated touch)
    for label, vp, shot_name in [
        ('phone_portrait_390x844_touch', {'width': 390, 'height': 844}, 'browser_portrait_390x844.png'),
        ('phone_landscape_844x390_touch', {'width': 844, 'height': 390}, 'browser_landscape_844x390.png'),
    ]:
        ctx, page, errors, net = load_offline_page(browser, html_text, vp, touch=True, freeze_raf=False)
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
        page.tap('#sdInvEnemies')
        page.wait_for_timeout(200)
        snap = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
        assert snap['invincibleAllies'] is True and snap['invincibleEnemies'] is False
        assert geom['barFits'] and geom['drawerFits'], f'{label} overflow: {geom}'
        report['viewports'][label] = {
            'errors': errors,
            'externalNetworkRequests': net,
            'geometry': geom,
            'afterTapProtect': [snap['invincibleAllies'], snap['invincibleEnemies']],
            'pass': len(errors) == 0 and len(net) == 0 and geom['barFits'] and geom['drawerFits'],
        }
        ctx.close()

    assert all(v['pass'] for v in report['viewports'].values()), f'Browser check failed: {report}'
    (OUT / 'browser_report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    return report


def record_brief_clip(browser, html_text):
    ctx, page, errors, net = load_offline_page(browser, html_text, {'width': 800, 'height': 450}, touch=False, freeze_raf=True)
    page.evaluate("() => { document.getElementById('smallDuelPanel').style.display = 'none'; }")
    rts_cam = {'x': -0.5, 'z': 0.0, 'yaw': 0.20, 'span': 16.6}
    fps = 25
    dt = 1.0 / fps
    segments = [
        {
            'label': 'Default ON/ON · Impact OFF · Mode A · Vanguard vs Wisp',
            'opts': {'mode': 'A', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'invincibleAllies': True, 'invincibleEnemies': True, 'impactResponse': False, 'hpVisible': True},
            'warmup': 4.0, 'duration': 4.0,
        },
        {
            'label': 'ON/ON · Impact ON · Mode B · Protected Recoil',
            'opts': {'mode': 'B', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'invincibleAllies': True, 'invincibleEnemies': True, 'impactResponse': True, 'hpVisible': True},
            'warmup': 1.0, 'duration': 4.0,
        },
        {
            'label': 'OFF/OFF · Impact OFF · Mode A · Real Casualties',
            'opts': {'mode': 'A', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'invincibleAllies': False, 'invincibleEnemies': False, 'impactResponse': False, 'hpVisible': True},
            'warmup': 0.8, 'duration': 4.0,
        },
    ]
    out_mp4 = OUT / '01_invincibility_and_impact_rts.mp4'
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        frame_idx = 0
        filters = []
        for seg in segments:
            t0 = frame_idx / fps
            page.evaluate("(o) => window.__SMALL_DUEL__.start(o)", seg['opts'])
            page.evaluate("(c) => window.__FILM_CAM__(c)", rts_cam)
            for _ in range(int(round(seg['warmup'] * fps))):
                page.evaluate("(dt) => window.__FILM_STEP__(dt)", dt)
            for _ in range(int(round(seg['duration'] * fps))):
                page.evaluate("(dt) => window.__FILM_STEP__(dt)", dt)
                page.screenshot(path=str(tmp / f'f_{frame_idx:05d}.png'))
                frame_idx += 1
            t1 = frame_idx / fps
            lbl = seg['label'].replace(':', '\\:')
            filters.append(
                f"drawtext=fontfile={FONT}:text='Playable 1x · {lbl}':x=12:y=12:fontsize=14:fontcolor=0xF8CB81"
                f":box=1:boxcolor=0x0C141CD8:boxborderw=6:enable='between(t,{t0},{t1 - 0.001})'"
            )
        filters.append(
            f"drawtext=fontfile={FONT}:text='%{{pts\\:hms}}':x=w-tw-12:y=12:fontsize=14:fontcolor=0xDCE6EC"
            f":box=1:boxcolor=0x0C141CD8:boxborderw=6"
        )
        subprocess.run([
            'ffmpeg', '-y', '-loglevel', 'error',
            '-framerate', str(fps), '-i', str(tmp / 'f_%05d.png'),
            '-vf', ','.join(filters),
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart',
            str(out_mp4),
        ], check=True)
    assert len(errors) == 0 and len(net) == 0
    ctx.close()
    print('Recorded clip:', out_mp4.name, out_mp4.stat().st_size, 'bytes')


def main():
    html_text = HTML_PATH.read_text(encoding='utf-8')
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        rep = verify_viewports(browser, html_text)
        print('Browser offline verification PASS:', {k: v['pass'] for k, v in rep['viewports'].items()})
        if '--viewports-only' not in sys.argv:
            record_brief_clip(browser, html_text)
        browser.close()


if __name__ == '__main__':
    main()
