# Changelog

## v4.49 — Responsive UI Foundations

- Expanded the battlefield to the browser viewport and kept canvas picking, camera proportions and render settings aligned through resize and fullscreen.
- Added three roster densities, consistent Warband and Regiment slot sizing, horizontal Regiment squads and two-slot Lone Hero cards with visible skills.
- Isolated HUD command regions and kept recovery, room controls, the Training recorder and Performance Lab reachable.
- Improved Hero Focus target acquisition and camera restoration, and added wheel and pinch zoom.
- Enabled both landscape orientations on mobile. Portrait fallback blocks manual input while simulation continues. Orientation changes clear held input, and the first deliberate Exit tap restores RTS controls.

[Release and acceptance record](docs/v4.49-release.md)

## v4.48 — Hero Focus Integration

- Made VIS-04C swords, lance segmentation, attachments and animated standards the default production assets. Presets still customize colors and banner styling.

- Integrated keyboard and mouse and landscape touch Focus controls for an owned Lone Hero.
- Added aim-based attacks, mobile target locks, planted basic attack commitments and skill previews and poses.
- Integrated host-authoritative Focus input, guest prediction, interruption handling and negotiated snapshot state.
- Kept VIS-04C appearance presets and the existing production renderer and room lifecycle.

- Corrected several resurrection handoffs and added battlefield Assist on a downed army marker. The intermittent owner-reported resurrection failure remains open.

[Release record](docs/v4.48-release.md) · [Control guide](docs/hero-focus-controls.md) · [Integration and acceptance](docs/hf-int-01.md)

## v4.47 — Visual Foundations Integration

- Added Visual Showcase with 50-, 100- and 200-figure lineups, terrain and camera controls, and an appearance editor.
- Integrated the accepted VIS-04C figures, equipment materials, original and refined swords, and Regiment and Warband standards into the production renderer.
- Added named appearance presets and portable appearance libraries. A player can explicitly apply a local preset to gameplay.
- Kept Performance Lab access in the Showcase and Training Ground, with explicit developer access in ordinary modes.
- Adopted the accepted REL-04-M foundation and recorded the remaining responsive UI, physical hardware and public multiplayer limitations.

[Release and acceptance record](docs/v4.47-release.md)
