"""C09 Training Solo overlay. The accepted C07/C08 builders stay replayable."""
from build_miniature_captains import LAB, build, captains, one_replace

NAME = "Veilwards_P-VIS-03-P03-C09_Stability_Articulation_Solo.html"


def stability(three, *, mixed=False, march=True, dress=True):
    html = captains(three, mixed=mixed).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    # A rejected attempt must not move a safe guard backwards. Always
    # retest against the current displayed geometry, including peer reach.
    change("  else if(clear(draw,0))slide=0;", """  else if(clear(draw,0))slide=0;
  else if(draw>last&&clear(last,p.slide)){
   draw=last;slide=p.slide;
  }""")
    change(" if(!clear(open)){", """ const rejected=!clear(open);
 if(rejected&&open>last&&clear(last))open=last;
 else if(rejected){""")
    if mixed:
        return html.encode()
    change("P03 C08 · Captain combat articulation", "P03 C09 · Stability and articulation")
    change('"buildId":"P-VIS-03-P03-C08"', '"buildId":"P-VIS-03-P03-C09"')
    change("  while(open>0&&!captainLane(s,m,p,spear,size,open,false))open=Math.max(0,open-.03125);",
           """  while(open>0&&!captainLane(s,m,p,spear,size,open,false)){
   const next=Math.max(0,open-.03125);
   open=next<p.open&&p.open<open?p.open:next;
  }""")
    if march:
        # Keep eligibility for engagement steps, attack spacing and Archer
        # regiments unchanged. Only the local Training viewer opts in.
        change("momentumEligible(s)||supportMarch(s));}",
               "momentumEligible(s)||supportMarch(s)||fieldBand(s));}")
        change("if(dt&&momentumEligible(s))observePlant",
               "if(dt&&(momentumEligible(s)||fieldMelee(s)))observePlant")
        change("if(momentumEligible(s))turningStep",
               "if(momentumEligible(s)||fieldMelee(s))turningStep")
        change("// Local viewer adapters only. Root movement still sees the original",
               "// Local C09 root dispatch also admits fieldBand. Keep the original")
    if dress:
        # New coat and arm recipes are confined to the four captain calls.
        change("function commandCoat(type){",
               (LAB / "stability/arms.part").read_text() + "function commandCoat(type){")
        change("   rings(10,[[.22,.062,.059],[.284,.075,.070],[.328,.065,.058]],k?'#577985':'#758094');", "")
        change("   oval('#442e29',side*.027,.407,.079,.005,.008,.005);", "")
        change("function supportBody(captain){\n return miniGeometry((add,rings)=>{",
               "function supportBody(captain){\n return miniGeometry((add,rings,cloth)=>{")
        change("[.309,.056,.054],[.34,.047,.045]],robe);",
               "[.309,.056,.054],[.34,.047,.045]],robe,1,captain?cloth:undefined);")
        change("  rings(8,[[.281,.074,.066],[.30,.071,.064],[.34,.044,.042]],captain?'#b489c2':robe);",
               "  if(!captain)rings(8,[[.281,.074,.066],[.30,.071,.064],[.34,.044,.042]],robe);")
        for side,root,hand in [(-1,"leftRoot","firstGrip"),(1,"rightRoot","secondGrip")]:
            pair = f"sleeveSegment({root},miniElbow,upperPaint);sleeveSegment(miniElbow,{hand},cuffPaint);"
            change(pair, f"if(m.slot===4)captainArm('healer',{side},miniElbow,{hand});else {{{pair}}}")
        change("miniElbow.set(-.079,.226,.006);", "miniElbow.set(-.079,.226,m.slot===4?.049:.006);")
        change("firstGrip.set(-.083,.152,.032);", "firstGrip.set(-.083,.152,m.slot===4?.083:.032);")
        change(".226+.095*a,.021+.058*a);", ".226+.095*a,(m.slot===4?.046:.021)+.058*a);")
        change(".157+.238*a,.046+.093*a);", ".157+.238*a,(m.slot===4?.083:.046)+.093*a);")

        # Keep Wren's draw hand ahead of the chest through the entire lift.
        change("-.115+.063*r,.276+.049*r,.1094+.0806*r", "-.026-.026*r,.276+.049*r,.1094+.0806*r")
        change("nock.z-=.064+.124*d;", "nock.z-=.025+.039*r+.099*d;")
        change("miniElbow.set(-.112,.196+.082*r,.066+.055*r);\n sleeveSegment(leftRoot,miniElbow,kit.color);sleeveSegment(miniElbow,grip,kit.color);",
               "miniElbow.set(-.112,.196+.082*r,.066+.055*r);\n captainArm(s.type,-1,miniElbow,grip);")
        change(html[html.index(" miniElbow.set(.105,.201+.118*r"):html.index(" if(b.emit){",html.index("function equipLongbow("))],
               """ miniElbow.set(.105,.201+.118*r,.064+.054*r-.060*d);
 secondGrip.set(.094,.159,.084).lerp(nock,r);
 captainArm(s.type,1,miniElbow,secondGrip);
""")
        # The clearance test and submission use the same grip, even folded.
        change("const pitch=p.angle*open;", "const pitch=p.angle*open-(spear?p.lean*(1-open):0);")
        change("miniRig.rotation.set(p.angle*p.open,0,0,",
               "miniRig.rotation.set(p.angle*p.open-(spear?p.lean*(1-p.open):0),0,0,")
        change(".044+(p.handZ-.044)*open", ".086+(p.handZ-.086)*open")
        change("spear?.061+.047*ready-.078*a+.095*e:", "spear?.086+.044*ready-.044*a+.095*e:")
        change(".049+.021*guard-.055*a+.122*e;", ".086+.031*guard-.031*a+.122*e;")
        change(".014+.081*e-.060*a", ".055+.081*e-.022*a")
        change("miniElbow.set(-.090,.211,.013);", "miniElbow.set(-.096,.211,.050);")
        change(".077+.034*guard", ".092+.034*guard")
        change("spear?.047:.113,.210+.027*guard+(chop?.078:0)*a,.020-.055*a+.108*e",
               "spear?.102:.113,.210+.027*guard+(chop?.078:0)*a,(spear?.120:.060)-.024*a+.108*e")
        pair = "sleeveSegment(leftRoot,miniElbow,kit.color);sleeveSegment(miniElbow,firstGrip,kit.color);"
        commander = html[html.index("function equipCommander("):html.index("function submitMiniature(")]
        assert commander.count(pair)==2
        change(commander, commander.replace(pair, "captainArm(s.type,-1,miniElbow,firstGrip);")
               .replace("sleeveSegment(rightRoot,miniElbow,kit.color);sleeveSegment(miniElbow,secondGrip,kit.color);",
                        "captainArm(s.type,1,miniElbow,secondGrip);"))
    return html.encode()


if __name__ == "__main__":
    build(stability, NAME)
