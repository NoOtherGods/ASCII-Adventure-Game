# Puts the game together: lighting.html plus every file in classes/, as one page. Usage: python3 mockups/build.py OUT
import sys,pathlib
here=pathlib.Path(__file__).parent;s=(here/'lighting.html').read_text()
parts=''.join(f.read_text()+'\n' for f in sorted((here/'classes').glob('*.js')))
assert s.count('/*CLASSES*/')==1 and '</script' not in parts
pathlib.Path(sys.argv[1]).write_text(s.replace('/*CLASSES*/',parts))
