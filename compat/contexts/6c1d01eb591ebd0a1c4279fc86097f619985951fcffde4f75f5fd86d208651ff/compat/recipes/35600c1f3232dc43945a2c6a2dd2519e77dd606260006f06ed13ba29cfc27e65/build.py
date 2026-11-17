#!/usr/bin/env python3
import sys
sys.dont_write_bytecode = True
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'tools'))
from m1_core import main
if __name__ == '__main__':
    raise SystemExit(main('build'))
