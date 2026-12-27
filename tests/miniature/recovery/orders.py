from observe import *
import capture
# Apply the original tests unchanged to the new pair, including the
# renderer schedules, pauses, Hold, losses and reset.
capture.A=source(6)
capture.B=source(7)
capture.out=dst
exec(compile((here/'extra.py').read_text(),str(here/'extra.py'),'exec'),{'__name__':'__main__'})
