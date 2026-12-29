"""C06 Training Solo. Separate live occupation eligibility from committed effects."""
from build_miniature_unified import LAB, build, one_replace, unified

NAME = 'Veilwards_P-VIS-03-P03-C06_Engagement_Eligibility_Solo.html'


def engagement(three, *, shared=True):
    html = unified(three, shared=shared).decode()

    def change(old, new):
        nonlocal html
        html = one_replace(html, old, new)

    change('"buildId":"P-VIS-03-P03-C05"', '"buildId":"P-VIS-03-P03-C06"')
    change('P03 C05 · Unified occupation', 'P03 C06 · Engagement eligibility')
    change('function visualRange(s)', (LAB / 'engagement/eligibility.part').read_text()
           + 'function visualRange(s)')
    change('bowOrders.set(s,{at:t,', 'bowOrders.set(s,{live:e,at:t,')
    change('cue.action=action.id;cue.id=target.id;', 'cue.live=target;cue.action=action.id;cue.id=target.id;')
    # Release all stale claims before the first member chooses a station.
    change('''  const focus=b?.pending?b.shot:shot&&!shot.closed&&t-shot.at<.60?shot:
   guardObservable(m.guardTarget)?m.guardTarget:null;
  if(!moving&&rangeStep(s,g,m,focus,t,dt))continue;
  if(moving||!focus)m.post=false;''', '''  const focus=b?.pending?b.shot.live:shot&&!shot.closed&&t-shot.at<.60?shot.live:m.guardTarget;
  setEngagement(m,moving?null:stationTarget(s,focus,enemyCells));
 }
 for(const m of g.members.values()){
  const b=m.bow;
  if(rangeStep(s,g,m,m.engagement,t,dt))continue;''')
    change('''  m.focus=next&&t<next.start+.46?next:m.patient;
  if(m.focus)active=true;''', '''  const cue=next&&t<next.start+.46?next:null;
  m.focus=cue||m.patient;
  const live=cue?cue.live:m.patient;
  if(setEngagement(m,travel||turning?null:stationTarget(s,live,cells,!!cue)))active=true;''')
    change('  const friend=m.patient,aim=m.focus;', '  const aim=m.engagement;')
    change('  if(travel||turning||!aim)m.post=false;\n', '')
    return html.encode()


if __name__ == '__main__':
    build(engagement, NAME)
