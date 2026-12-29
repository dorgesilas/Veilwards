"""C09 Training Solo overlay. The accepted C07/C08 builders stay replayable."""
from build_miniature_captains import LAB, build, captains, one_replace

NAME = "Veilwards_P-VIS-03-P03-C09_Stability_Articulation_Solo.html"


def stability(three, *, mixed=False, march=True):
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
    change(" if(!clear(open)){", """ if(open>last&&!clear(open)&&clear(last))open=last;
 else if(!clear(open)){""")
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
    return html.encode()


if __name__ == "__main__":
    build(stability, NAME)
