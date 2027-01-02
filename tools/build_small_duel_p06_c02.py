"""P-VIS-03 / P06-C02 isolated upright white-mage staff posture standalone Solo HTML builder.

Wraps the original pinned P06 Healer builder cleanly (NOT C01) with zero modifications to
src/engine/, build.py, or any prior C07/C08/C09/C10/P05/P06 source, builder, test, or artifact.

Implements conventional upright white-mage staff posture in Mode B:
  - Orb/tip strictly above gripping hand and butt strictly below gripping hand at ALL phases.
  - Lowered standby = lower hand beside body with relaxed bent elbow (<= 20° from world up).
  - Alert standby   = slightly raised hand, upright staff (<= 20° from world up).
  - Active cast     = lifted hand with modest forward tilt (<= 35° from world up).
  - Recovery        = brief raised hold + gradual hand lowering while staff stays upright.
  - Preserves all other P06 timing, stagger, facing, support motion, 120% spacing, Mode A, and authority.
"""
from build_dueling import build_dueling, LAB, one_replace, build
from build_small_duel_c09 import small_duel_c09
from build_small_duel_c10 import small_duel_c10
from build_small_duel_p05 import small_duel_p05
from build_small_duel_p06 import small_duel_p06

NAME = 'Veilwards_P-VIS-03-P06-C02_Healer_Solo.html'


def small_duel_p06_c02(html):
    c02_folder = LAB / 'small_duel_p06_c02'
    c02_js = (c02_folder / 'p06_c02_upright_staff.part').read_text(encoding='utf-8')

    # 1. Replace ONLY staff pitch angles in P06_CONFIG with upright white-mage angles (orb above hand at all phases).
    html = one_replace(
        html,
        " neutralPitchX:2.22,       // tip genuinely down (-37.2 deg below horizontal), clear of ground & robe\n"
        " alertPitchX:1.24,         // contextual partial lift when watching valid fighting/wounded ally\n"
        " castPitchCaptain:.26,     // Mira vertical cast peak (+75 deg above horizontal)\n"
        " castPitchFollower:.38,    // Acolyte vertical cast peak (+68 deg above horizontal)\n"
        " moveCastPitch:.58,        // Compact reduced-excursion cast while moving (P06-D05 B)",
        " neutralPitchX:.08,        // P06-C02: upright staff beside body (~7-8 deg from world up), low hand\n"
        " alertPitchX:.15,          // P06-C02: upright staff (~11-12 deg from world up), hand slightly raised\n"
        " castPitchCaptain:.34,     // P06-C02: Mira lifted hand + modest forward tilt (~25 deg from world up)\n"
        " castPitchFollower:.28,    // P06-C02: Acolyte lifted hand + modest forward tilt (~20 deg from world up)\n"
        " moveCastPitch:.24,        // P06-C02: compact walking cast upright with modest forward tilt",
    )

    # 2. Inject isolated p06C02EquipMira and route p06EquipMira through it (upright staff + hand lift/lower only).
    html = one_replace(
        html,
        "function p06EquipMira(m,p,s){\n const isCap=m.slot===4;",
        c02_js + "\nfunction p06EquipMira(m,p,s){\n p06C02EquipMira(m,p,s);return;\n const isCap=m.slot===4;",
    )

    # 3. Clarify Mode B description text without altering Mode A or any control.
    html = one_replace(
        html,
        " B:{short:'B · New healer',desc:'Tip-down standby · partial alert lift · compact vertical sweep · brief hold & gradual lower · wider streak spacing'}",
        " B:{short:'B · New healer',desc:'Upright staff (low hand standby) · partial alert lift · raised cast with modest tilt · brief hold & gradual lower · wider streak spacing'}",
    )

    # 4. Unique P06-C02 build title and buildId stamp.
    html = one_replace(
        html,
        'P06 Healer · Deliberate casting, wand standby & recovery',
        'P06-C02 Healer · Upright white-mage staff posture',
    )
    html = one_replace(
        html,
        '"buildId":"P-VIS-03-P06-HEALER"',
        '"buildId":"P-VIS-03-P06-C02"',
    )
    return html


def build_small_duel_p06_c02(three):
    return small_duel_p06_c02(
        small_duel_p06(small_duel_p05(small_duel_c10(small_duel_c09(build_dueling(three).decode('utf-8')))))
    ).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel_p06_c02, NAME)
