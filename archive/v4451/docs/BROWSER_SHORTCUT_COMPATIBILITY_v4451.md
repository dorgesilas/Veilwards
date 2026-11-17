# Browser Ctrl+number compatibility — v4.45.1

Checked 2026-11-11. Preserve originals: bare1–8 recall, Ctrl+1–8 Set, Shift+1–8 Add. **Ctrl+Shift+1–8** is the additional Set alternative (existing Ctrl-over-Shift precedence), not a replacement. The on-screen Select/Set/Add interface plus number picker/✓ is always available when game input is available. Focus the battlefield rather than a typing/menu field for keyboard groups.

## Published browser behavior

- Chrome Help, [keyboard shortcuts](https://support.google.com/chrome/answer/157179?hl=en): “Jump to a specific tab” lists “Ctrl + 1 through Ctrl + 8” on Windows/Linux; Mac uses platform-specific Command shortcuts.
- Mozilla Support, [Firefox keyboard shortcuts](https://support.mozilla.org/en-US/kb/keyboard-shortcuts-perform-firefox-tasks-quickly): “Go to Tab 1 to 8” lists platform variants Ctrl+1–8, Command+1–8 and Alt+1–8. OS/platform shortcuts differ; do not infer Linux Firefox behavior from a Windows Ctrl table.

These browser-level bindings and user/OS extensions make preventDefault portability uncertain. Do not claim the game always overrides them.

## Actual native browser experiment

Chromium **156.0.8078.79**, Linux, headed browser under Xvfb1280×800; nine tabs opened with native Ctrl+T in **one tab strip**. xdotool/XTest sent real Ctrl combinations, not Playwright keyboard/CDP-only events. The active tab was measured by the native X11 window title. Playwright emulated document visibility was unsuitable for this evidence and was not used to establish tab switching. Source tools/browser_shortcuts_v4451.cjs; full32 observations BROWSER_SHORTCUT_PROBE_v4451.json.

| Page keydown behavior | Ctrl+1–8 | Ctrl+Shift+1–8 |
|---|---|---|
| No preventDefault | Native UI switched to tab1–8 in all 8 cases | Stayed on tab 9 in all 8 cases |
| Calls preventDefault | Stayed on tab 9 in all 8 cases; handler received/prevented each key | Stayed on tab 9 in all 8 cases; handler received/prevented each key |

Conclusion: **this Chromium build allowed interception**, and the fallback had no observed native tab conflict. This does not prove other browsers, extensions, OS keyboard managers, embedded itch frames or keyboard layouts behave identically. The separate rendered-game smoke checks Ctrl+Shift+2 through the real game callback; all eight callback actions also have behavioral regression coverage.

Actual Firefox, Windows, macOS, physical Android keyboard and browser extensions were **not** tested. Firefox finding above is documentation-based. No browser-specific reserved-key workaround or protocol change was introduced. Use on-screen Set/Add if either shortcut is intercepted on a player's system.
