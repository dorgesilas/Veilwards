# Hero Focus controls

Choose a Lone Hero in the opening draft or place a Lone Swordsman in Training Ground. Select an active Lone Hero you own. Enter with **F** or **Focus**. Entry clears that hero’s orders. A committed action can finish. The camera follows the hero. Use the dedicated **×** to return deliberately to RTS control.

## Keyboard and mouse

- Move with **WASD** and aim with the mouse. LMB tap attempts a single basic attack. Hold LMB to repeat at the ordinary cadence. Release LMB to stop repeats, including while another mouse button remains down.
- Click directly on an eligible enemy to select it for the basic attack. A new click on the ground returns to directional targeting. A basic attack without a valid direct selection prefers an eligible enemy within 45° to either side of the aim. If the cone is empty, it picks the nearest enemy in basic attack range. Focus movement never chases a target.
- Use **Q**, **E**, **R**, and **Shift+F** for unlocked skills. **F** still controls ordinary camera follow when a selected unit is ineligible for Focus.
- Scroll the mouse wheel over the battlefield to zoom while the camera follows the hero.

## Landscape touch

- Move with the left joystick. On entry Attack starts disarmed. Tap **Attack** while stationary to arm automatic attacks. Moving beyond the joystick deadzone disarms immediately. Releasing the joystick leaves it disarmed and keeps the target lock.
- During movement, tap **Attack** to attempt one strike or hold for repeated manual strikes. Hold recognition occurs at 200 ms. Releasing stops new attacks and lets an active swing finish.
- Drag **Attack** before hold recognition to choose a target in a 90° cone. A directional drag changes the lock. A recognized hold continues as a hold until release. Tap an enemy on the battlefield to select it directly and clear the previous cone preference.
- A valid direct selection persists through disarming and takes priority over automatic acquisition. A saved cone guides reacquisition. If its direction is empty, the hero can pick another enemy in range. New locks favor lowest absolute remaining HP, then shortest distance, then stable enemy ID. The armed attack displays **Seeking** while no enemy is in range.
- Hold **Slash** to preview the three tiles the cast can hit. A direct selection in reach takes priority. Otherwise Slash finds an enemy in its actual sweep, favoring the direction you drag when that direction can hit. When no enemy can be hit, the preview uses the drag direction or the hero’s facing. Hold a radial skill to preview its range. Release to cast, or release over the cancel zone to abandon. Holding a preview pauses new basic attacks.
- Pinch with two fingers on the battlefield to zoom. The controls keep their own touch input streams.

Wide Slash chooses its heading when the cast begins and holds it through the swing. The camera uses the ordinary zoom limits and eases back to the RTS view present at entry, including the live position and span during ordinary Follow. Exiting Focus returns to RTS control with Follow off. If the RTS camera was already restoring a previous view at entry, it completes that restoration on exit.

An authorized attack starts before that frame’s movement and plants the hero for the existing 340 ms commitment. The latest movement resumes when the swing ends. With neutral movement the hero stays in place.

## Online interruption

**Focus input paused** means the guest or host has missed updates. Movement and attack authorization clear. After reception resumes, move or press Attack again to issue fresh intent. A deliberate exit is separate from a disconnect. A returning touch guest can re-enter Focus or issue a valid RTS order.

Training Ground retains its existing deployment, damage, cooldown and recovery tools. Appearance presets continue to apply in ordinary gameplay through Visual Showcase. The optional attack trace uses `?focusTrace=1` and exports local diagnostic JSON.
