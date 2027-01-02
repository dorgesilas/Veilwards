"""P-VIS-03 / P06-C01 isolated wand-orientation correction standalone Solo HTML builder.

Wraps the pinned P06 Healer builder cleanly with zero modifications to src/engine/,
build.py, or any prior C07/C08/C09/C10/P05/P06 source, builder, test, or artifact.

Corrects Mode B wand orientation ONLY:
  - Settled neutral: near-vertical tip-down beside body (~8.6° from world downward vertical)
  - Settled alert:   partially lifted yet still predominantly vertical tip-down (~16.1–16.4° from world down, <= 20°)
  - Minimal grip clearance adjustment at neutral/alert; exact preserved P06 cast peak, timing,
    hold, recovery, arm/gait/facing/support motion, healing effects & spacing, Mode A, and authority.
"""
from build_dueling import build_dueling, LAB, one_replace, build
from build_small_duel_c09 import small_duel_c09
from build_small_duel_c10 import small_duel_c10
from build_small_duel_p05 import small_duel_p05
from build_small_duel_p06 import small_duel_p06

NAME = 'Veilwards_P-VIS-03-P06-C01_Healer_Solo.html'


def small_duel_p06_c01(html):
    c01_folder = LAB / 'small_duel_p06_c01'
    c01_js = (c01_folder / 'p06_c01_wand_fix.part').read_text(encoding='utf-8')

    # 1. Update ONLY standby wand pitch constants in P06_CONFIG to near-vertical tip-down (<= 20 deg from world down).
    html = one_replace(
        html,
        " neutralPitchX:2.22,       // tip genuinely down (-37.2 deg below horizontal), clear of ground & robe\n"
        " alertPitchX:1.24,         // contextual partial lift when watching valid fighting/wounded ally",
        " neutralPitchX:3.00,       // P06-C01: near-vertical tip-down beside body (~8.6 deg from world down)\n"
        " alertPitchX:2.84,         // P06-C01: partial lift yet predominantly vertical tip-down (~16.4 deg from world down)",
    )

    # 2. Update wand pitch rate limit during active vertical sweep so the wider vertical arc reaches preserved cast peaks on time.
    html = one_replace(
        html,
        "  const rPitch=cue?14.0:(moving?9.0:6.8);",
        "  const rPitch=cue?22.0:(moving?11.0:9.0);",
    )

    # 3. Inject isolated p06C01EquipMira and route p06EquipMira through it (wand orientation + minimal grip clearance only).
    html = one_replace(
        html,
        "function p06EquipMira(m,p,s){\n const isCap=m.slot===4;",
        c01_js + "\nfunction p06EquipMira(m,p,s){\n p06C01EquipMira(m,p,s);return;\n const isCap=m.slot===4;",
    )

    # 4. Update Mode B description badge text slightly (clarifying vertical tip-down standby) without changing Mode A or controls.
    html = one_replace(
        html,
        " B:{short:'B · New healer',desc:'Tip-down standby · partial alert lift · compact vertical sweep · brief hold & gradual lower · wider streak spacing'}",
        " B:{short:'B · New healer',desc:'Vertical tip-down standby · predominantly vertical alert · compact vertical sweep · brief hold & gradual lower · wider streak spacing'}",
    )

    # 5. Unique P06-C01 build title and buildId stamp.
    html = one_replace(
        html,
        'P06 Healer · Deliberate casting, wand standby & recovery',
        'P06-C01 Healer · Vertical tip-down wand correction',
    )
    html = one_replace(
        html,
        '"buildId":"P-VIS-03-P06-HEALER"',
        '"buildId":"P-VIS-03-P06-C01"',
    )
    return html


def build_small_duel_p06_c01(three):
    return small_duel_p06_c01(
        small_duel_p06(small_duel_p05(small_duel_c10(small_duel_c09(build_dueling(three).decode('utf-8')))))
    ).encode('utf-8')


if __name__ == '__main__':
    build(build_small_duel_p06_c01, NAME)
