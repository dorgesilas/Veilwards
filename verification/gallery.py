from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json
root=Path(__file__).resolve().parents[1]
solo,=(root/'delivery').glob('*Solo.html')
art="""pair|Paired Regiment|Compare the broad blue steel plates, dark legs and uninterrupted teal cloth at the same camera angle.
one|Seated Knight|The visor, raised sword and bent knees carry the silhouette. The metallic edging and tiny buckles are gone.
archer|Archer Backup|An open helmet and lighter torso distinguish the rear rider. The simplified bow keeps both string endpoints.
front|Front armor|One forehead plate and one breastplate replace the small brow stripe, bridle fittings and chest ornament.
side|Horse profile|The shorter mesh description keeps the sloped muzzle, pointed ears, bent legs and flowing tail. The ranks overlap in projection.
rear|Rear quarter|Compare the flat color masses on the saddle, rider and hindquarters.
scale|Infantry reference|Vanguard, Lancer, Archer, foot Knight and the healer study model, from left to right.
tactical|Tactical view|The live Warband lineup uses 80% soldiers and 130% Captains. The pair stands in front.
roster|Regiment lineup|Four native Regiments at 100%, plus Mira’s Warband and the mounted display.
knights|Knight comparison|The native drill includes a wounded foot Knight. Compare the armor weight across the two scales.
sun|Pale terrain|A light palette in the capture harness checks contrast. The normal standalone retains its original terrain.
sun-backup|Pale terrain with Backup|Compare the two rear archers over the same substituted light tiles.
tint|Faction tint|Team cloth and crests change together. The neutral coat and steel stay legible.
two|Two melee riders|One detachment after the rear rider leaves.
restore|Return to three|The front and rear stations fill again without replacing the survivor.
both|Paired Backup|The archer replaces the rear rider in each detachment.
backup|Three with Backup|Two heavy Knights lead one archer.
duo|Two with Backup|A melee rider and the same archer regroup.
walk|Walk|Four staggered beats at 24% pace.
trot|Trot|Diagonal contacts take over at the native march speed.
turn|Reverse|The whole group pivots together. Some hoof drift remains during tight turns.
grade|Slope|A 9.5% display ramp tests contact on a grade.
windup|Sword windup|A local attack cue raises the sword.
cut|Downward stroke|The blade follows the sword hand. Compare the guard and pommel.
recover|Recovery|The rider returns to the saddle pose.
draw|Bow draw|The nock meets the drawing hand and both string segments.
loose|Release|The arrow leaves the string on the local cue. No live projectile is created."""
phone="""device-360|Windowed phone|Original standalone in Chromium touch emulation. The roster scrolls sideways. Swipe the lower panel vertically.
device-mounted-360|Mounted preview|Choose Mounted Knight preview, then Single, Backup or a survivor count. Use the minus button to fold just the preview card.
device-412|Embedded phone|The original page inside an iframe. Its own viewport determines the split.
device-mounted-412|Embedded preview|The mounted card replaces Training controls until Exit.
top|Training • top|The full-width launch button opens the visual fixture. Hide controls expands the field.
training|Training • sliders|The scale sliders and existing drill buttons retain their bindings.
middle|Training • middle|Scroll down for native placement and dummy settings.
bottom|Training • bottom|Camera, tactical and group controls are accessible in the same scroll region.
expanded|Battlefield expanded|The top health strip stays visible. Select Controls at lower right to reopen.
restored|Scroll restored|Reopening returns to the previous scroll position.
mounted|Mounted • top|The count applies only to the preview. The cards at the top belong to the live units.
mounted-bottom|Mounted • bottom|Scroll within the panel while Move here stays armed.
mounted-expanded|Preview expanded|The preview, armed command and selection persist.
mounted-reopen|Preview reopened|The camera keeps its center, zoom and heading while the aspect ratio changes.
landscape|Phone landscape|The original landscape tools return. Rotate back to resume the split.
portrait-back|Back to portrait|The same controls return after rotation.
insets|Simulated safe area|A 390 × 844 screen with 23 pixels reserved at top, 13 at bottom and 4 on each side.
chrome|Browser height change|After a shorter viewport is reported, the armed destination still waits for a battlefield tap.
open-320|Short phone|320 × 480 with the controls open.
open-412|Tall phone|412 × 915 with the controls open.
open-768|Tablet|768 × 1024 with the controls open.
regiments|Regiment roster|Both live health indicators belong to the original paired card.
regiments-last|Roster scrolled|A horizontal swipe reveals the later pairs.
settings|Settings|Expand Settings in the lower region.
graphics|Graphics|The original graphics dialog scrolls independently.
fullscreen|Fullscreen|User-initiated fullscreen in the emulated browser. Portrait remains usable if the browser stays vertical.
window|Exit fullscreen|The browser returns to windowed mode.
denied|Fullscreen unavailable|A simulated denial leaves the control panel available.
main-menu|Main menu|The original navigation remains available."""
def rows(s):return [r.split('|') for r in s.splitlines()]
sets=[rows(art),rows(phone)]
html=(root/'verification/gallery.html').read_text().replace('@@ROWS@@',json.dumps(sets)).replace('@@SOLO@@',solo.name)
with ZipFile(solo.with_name(solo.name.replace('Solo.html','review.zip')),'w') as z:
 def add(name,data):z.writestr(ZipInfo(name),data,compress_type=ZIP_DEFLATED,compresslevel=9)
 add('review.html',html);add('README.txt',(root/'verification/guide.txt').read_bytes());add(solo.name,solo.read_bytes())
 for name,*_ in sets[0]:
  for label in ['before','after']:
   path=f'views/{label}-{name}.png'
   add(path,(root/path).read_bytes())
 for name,*_ in sets[1]:
  path=f'screens/{name}.png';add(path,(root/path).read_bytes())
print(len(sets[0]),len(sets[1]))
