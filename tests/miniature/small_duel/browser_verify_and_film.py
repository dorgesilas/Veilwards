"""Offline browser verification (Desktop + Phone Portrait/Landscape touch)
and direct-from-playable normal-speed (1x, 25 fps) H.264 clip capture for
P-VIS-03 / P04-C07.
"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
HTML_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dist' / 'Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'evidence' / 'P-VIS-03-P04-C07'
OUT.mkdir(parents=True, exist_ok=True)

BOOT_TAIL = 'scheduleFrame();\n})();'
CHROMIUM_ARGS = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
]


def load_offline_page(browser, html_text, viewport, touch=False, freeze_raf=False):
    ctx = browser.new_context(
        viewport=viewport,
        has_touch=touch,
        is_mobile=touch,
        offline=True,
    )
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
        content = html_text.replace(BOOT_TAIL, hook)
        page.set_content(content, timeout=90000)
        page.wait_for_function("typeof window.__FILM_STEP__ === 'function'", timeout=45000)
    else:
        # Load the exact unmodified HTML file via file:// URL offline!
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

    # 1. Desktop 1280x720 (exact unmodified file:// HTML)
    ctx, page, errors, net = load_offline_page(browser, html_text, {'width': 1280, 'height': 720}, touch=False, freeze_raf=False)
    init = page.evaluate("""() => {
        const s = window.__SMALL_DUEL__.snapshot();
        const bar = document.getElementById('smallDuelBar').getBoundingClientRect();
        const drawerHidden = document.getElementById('smallDuelDrawer').hidden;
        const summary = document.getElementById('smallDuelSummary').textContent;
        const ev = window.__SMALL_DUEL__.enemyVisual();
        return {s, bar: {w: bar.width, h: bar.height, right: bar.right, bottom: bar.bottom}, drawerHidden, summary, ev};
    }""")
    assert init['s']['mode'] == 'A' and init['s']['warband'] == 'vanguard' and init['s']['opponent'] == 'wisp' and init['s']['formation'] == 'shield'
    assert init['s']['impactResponse'] is False and init['s']['hpVisible'] is True
    assert init['drawerHidden'] is True
    page.screenshot(path=str(OUT / 'browser_desktop_collapsed.png'))

    # Expand panel & check controls, mode switches, repeated restarts, switches, Stop, camera controls
    page.click('#sdToggle')
    page.wait_for_timeout(200)
    assert page.evaluate("() => !document.getElementById('smallDuelDrawer').hidden")
    page.screenshot(path=str(OUT / 'browser_desktop_expanded.png'))

    # Test Mode A -> B -> C -> D -> E -> A transitions retaining matchup/camera/switches
    page.click('#sdInspect')
    page.wait_for_timeout(150)
    cam_before = page.evaluate("() => ({...window.__VEILWARDS_DEV__.cameraFollow()})")
    mode_results = {}
    for m in ['B', 'C', 'D', 'E', 'A']:
        page.click(f'[data-mode="{m}"]')
        page.wait_for_timeout(350)
        snap = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
        a_hidden = page.evaluate("() => document.getElementById('smallDuelATuning').hidden")
        assert snap['mode'] == m
        assert snap['warband'] == 'vanguard' and snap['opponent'] == 'wisp' and snap['formation'] == 'shield'
        assert a_hidden == (m != 'A'), f'A-only tuning visibility wrong in mode {m}'
        mode_results[m] = {'time': round(snap['time'], 3), 'allyHp': round(snap['squads'][0]['hp'], 1), 'aTuningHidden': a_hidden}

    # Test independent switches
    page.click('#sdImpact')
    page.click('#sdHp')
    page.wait_for_timeout(150)
    sw = page.evaluate("() => ({imp: window.__SMALL_DUEL__.state.impactResponse, hp: window.__SMALL_DUEL__.state.hpVisible})")
    assert sw['imp'] is True and sw['hp'] is False
    page.click('#sdImpact')
    page.click('#sdHp')

    # Repeated restarts
    for _ in range(3):
        page.click('#sdReplay')
        page.wait_for_timeout(250)
    after_restarts = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")

    # Ordinary manual commands (Stop + tap ground) + camera orbit/zoom
    page.click('#sdStop')
    page.wait_for_timeout(150)
    manual_after_stop = page.evaluate("() => window.__SMALL_DUEL__.state.manualModified")
    assert manual_after_stop is True
    page.click('#sdOrbitL')
    page.click('#sdZoomOut')
    page.click('#sdRts')
    page.click('#sdToggle')  # collapse again
    page.wait_for_timeout(150)

    # Tap ground on clear field
    page.mouse.click(400, 420)
    page.wait_for_timeout(150)

    report['viewports']['desktop_1280x720'] = {
        'errors': errors,
        'externalNetworkRequests': net,
        'initialSummary': init['summary'],
        'drawerStartsCollapsed': init['drawerHidden'],
        'enemyVisual': init['ev'],
        'modeSwitchChecks': mode_results,
        'cameraBeforeSwitch': cam_before,
        'after3RestartsTime': round(after_restarts['time'], 3),
        'manualOrderTracked': manual_after_stop,
        'pass': len(errors) == 0 and len(net) == 0,
    }
    ctx.close()

    # 2. Phone Portrait 390x844 (emulated touch) & 3. Phone Landscape 844x390 (emulated touch)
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
        # Tap Mode C, Replay, Collapse, and touch-tap battlefield
        page.tap('[data-mode="C"]')
        page.wait_for_timeout(300)
        page.tap('#sdQuickReplay')
        page.wait_for_timeout(250)
        page.tap('#sdToggle')
        page.wait_for_timeout(150)
        page.touchscreen.tap(vp['width'] // 2, int(vp['height'] * 0.65))
        page.wait_for_timeout(200)
        snap = page.evaluate("() => window.__SMALL_DUEL__.snapshot()")
        assert snap['mode'] == 'C'
        assert geom['barFits'] and geom['drawerFits'], f'{label} panel overflow: {geom}'
        report['viewports'][label] = {
            'errors': errors,
            'externalNetworkRequests': net,
            'geometry': geom,
            'modeAfterTap': snap['mode'],
            'pass': len(errors) == 0 and len(net) == 0 and geom['barFits'] and geom['drawerFits'],
        }
        ctx.close()

    assert all(v['pass'] for v in report['viewports'].values()), f'Browser viewport test failed: {report}'
    (OUT / 'browser_report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    return report


def record_clip(page, out_mp4, segments, fps=25, width=800, height=450):
    """Record deterministic 1x normal-speed frames directly from the playable WebGL+2D canvas."""
    dt = 1.0 / fps
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        frame_idx = 0
        timeline_meta = []
        # Create a subtle corner stamp element on the page (never spoils blind labels).
        page.evaluate("""() => {
            let el = document.getElementById('__filmStamp');
            if (!el) {
                el = document.createElement('div');
                el.id = '__filmStamp';
                el.style.cssText = 'position:fixed;top:10px;left:10px;z-index:20000;background:rgba(12,20,28,0.82);color:#f8cb81;font:600 13px/1.2 monospace;padding:5px 9px;border-radius:6px;pointer-events:none;border:1px solid rgba(248,203,129,0.35);';
                document.getElementById('miniLab').appendChild(el);
            }
            document.getElementById('smallDuelPanel').style.display = 'none';
        }""")

        for seg in segments:
            start_frame = frame_idx
            opts = seg['opts']
            cam = seg['cam']
            warmup_s = seg.get('warmup', 0.0)
            dur_s = seg['duration']
            label = seg['label']

            page.evaluate("(o) => window.__SMALL_DUEL__.start(o)", opts)
            page.evaluate("(c) => window.__FILM_CAM__(c)", cam)
            warmup_frames = int(round(warmup_s * fps))
            for _ in range(warmup_frames):
                page.evaluate("(dt) => window.__FILM_STEP__(dt)", dt)

            n_frames = int(round(dur_s * fps))
            seg_t0 = page.evaluate("() => window.__SMALL_DUEL__.snapshot().time")
            for k in range(n_frames):
                st = page.evaluate("(dt) => window.__FILM_STEP__(dt)", dt)
                page.evaluate(
                    "([lbl, t]) => { document.getElementById('__filmStamp').textContent = lbl + ' · t=' + t.toFixed(2) + 's'; }",
                    [label, st['t']],
                )
                page.screenshot(path=str(tmp / f'f_{frame_idx:05d}.png'))
                frame_idx += 1
            seg_t1 = page.evaluate("() => window.__SMALL_DUEL__.snapshot().time")
            timeline_meta.append({
                'displayLabel': label,
                'clipStartSec': round(start_frame / fps, 2),
                'clipEndSec': round(frame_idx / fps, 2),
                'simStartSec': round(seg_t0, 2),
                'simEndSec': round(seg_t1, 2),
                'actualConfig': opts,
                'cameraSpan': cam['span'],
            })

        subprocess.run([
            'ffmpeg', '-y', '-loglevel', 'error',
            '-framerate', str(fps),
            '-i', str(tmp / 'f_%05d.png'),
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart',
            str(out_mp4),
        ], check=True)
        return {
            'file': out_mp4.name,
            'fps': fps,
            'speed': '1.0x normal speed',
            'source': 'Playable HTML directly (Chromium ANGLE SwiftShader WebGL + 2D FX Canvas)',
            'resolution': f'{width}x{height}',
            'totalFrames': frame_idx,
            'totalSeconds': round(frame_idx / fps, 2),
            'segments': timeline_meta,
        }


def main():
    html_text = HTML_PATH.read_text(encoding='utf-8')
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        browser_report = verify_viewports(browser, html_text)
        print('Browser offline verification PASS:', {k: v['pass'] for k, v in browser_report['viewports'].items()})
        if '--viewports-only' in sys.argv:
            browser.close()
            return

        # Dedicated recording page at crisp 800x450 (16:9) directly from the playable HTML.
        ctx, page, errors, net = load_offline_page(browser, html_text, {'width': 800, 'height': 450}, touch=False, freeze_raf=True)

        # Actual RTS zoom camera (CAMERA_DEFAULT_SPAN = 16.6) centered on the duel midpoint (8.5, 7) -> (-0.5, 0)
        rts_cam = {'x': -0.5, 'z': 0.0, 'yaw': 0.20, 'span': 16.6}
        close_cam = {'x': -0.45, 'z': 0.0, 'yaw': 0.20, 'span': 5.4}

        clips = {}

        # Clip 1: Blind sequential A-E (Vanguard Shield vs Wisp, actual RTS zoom 16.6, fixed camera)
        # Shuffled blind order so owner watches without labels first: B, E, A, D, C
        blind_wisp_order = ['B', 'E', 'A', 'D', 'C']
        clips['01_blind_vanguard_wisp_rts.mp4'] = record_clip(
            page, OUT / '01_blind_vanguard_wisp_rts.mp4',
            [{
                'label': f'Wisp RTS · Sample {i + 1}/5 (unlabeled)',
                'opts': {'mode': m, 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': True},
                'cam': rts_cam, 'warmup': 0.4, 'duration': 4.0,
            } for i, m in enumerate(blind_wisp_order)],
        )

        # Clip 2: Blind sequential A-E Lancer comparison (Kael Lancers Shield vs Brute, actual RTS zoom 16.6)
        # Shuffled blind order: D, A, C, B, E
        blind_lancer_order = ['D', 'A', 'C', 'B', 'E']
        clips['02_blind_lancer_brute_rts.mp4'] = record_clip(
            page, OUT / '02_blind_lancer_brute_rts.mp4',
            [{
                'label': f'Lancer RTS · Sample {i + 1}/5 (unlabeled)',
                'opts': {'mode': m, 'warband': 'lancer', 'opponent': 'brute', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': True},
                'cam': rts_cam, 'warmup': 0.4, 'duration': 4.4,
            } for i, m in enumerate(blind_lancer_order)],
        )

        # Clip 3: Short Swift & Brute Mode A examples at actual RTS zoom (Stage 1 proof of two-sided A)
        clips['03_swift_and_brute_modeA_rts.mp4'] = record_clip(
            page, OUT / '03_swift_and_brute_modeA_rts.mp4',
            [
                {
                    'label': 'Mode A · Vanguard Shield vs Swift (3)',
                    'opts': {'mode': 'A', 'warband': 'vanguard', 'opponent': 'swift', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': True},
                    'cam': rts_cam, 'warmup': 0.0, 'duration': 4.0,
                },
                {
                    'label': 'Mode A · Vanguard Shield vs Brute (1)',
                    'opts': {'mode': 'A', 'warband': 'vanguard', 'opponent': 'brute', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': True},
                    'cam': rts_cam, 'warmup': 0.0, 'duration': 5.6,
                },
            ],
        )

        # Clip 4: Independent switches comparison at actual RTS zoom (Vanguard Shield vs Wisp, Mode B fixed)
        clips['04_switches_impact_and_hp_rts.mp4'] = record_clip(
            page, OUT / '04_switches_impact_and_hp_rts.mp4',
            [
                {
                    'label': 'Switch 1/3 · Impact OFF · HP ON (Mode B)',
                    'opts': {'mode': 'B', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': True},
                    'cam': rts_cam, 'warmup': 0.6, 'duration': 3.6,
                },
                {
                    'label': 'Switch 2/3 · Impact ON · HP ON (Mode B)',
                    'opts': {'mode': 'B', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'impactResponse': True, 'hpVisible': True},
                    'cam': rts_cam, 'warmup': 0.6, 'duration': 3.6,
                },
                {
                    'label': 'Switch 3/3 · Impact OFF · HP OFF (Mode B)',
                    'opts': {'mode': 'B', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': False},
                    'cam': rts_cam, 'warmup': 0.6, 'duration': 3.6,
                },
            ],
        )

        # Clip 5: Close inspection (span 5.4) of the most ambiguous contact (Vanguard Shield vs Wisp, A-E + Impact ON)
        clips['05_close_inspection_contact.mp4'] = record_clip(
            page, OUT / '05_close_inspection_contact.mp4',
            [
                {'label': f'Close Inspect · Mode {m} · Impact OFF',
                 'opts': {'mode': m, 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'impactResponse': False, 'hpVisible': True},
                 'cam': close_cam, 'warmup': 0.8, 'duration': 3.2}
                for m in ['A', 'B', 'C', 'D', 'E']
            ] + [
                {'label': 'Close Inspect · Mode B · Impact ON',
                 'opts': {'mode': 'B', 'warband': 'vanguard', 'opponent': 'wisp', 'formation': 'shield', 'seed': 1, 'impactResponse': True, 'hpVisible': True},
                 'cam': close_cam, 'warmup': 0.8, 'duration': 3.2},
            ],
        )

        assert len(errors) == 0 and len(net) == 0, f'Recording page errors: {errors} net: {net}'
        ctx.close()
        browser.close()

        (OUT / 'clips_manifest.json').write_text(json.dumps(clips, indent=2), encoding='utf-8')
        print('Recorded clips:', list(clips.keys()))


if __name__ == '__main__':
    main()
