"""Repeat the same workload outside the main replay queue."""
import cost
cost.dst=cost.dst/'repeat'
cost.dst.mkdir(exist_ok=True)
for mode in ('cpu','heap'):cost.profile(mode)
