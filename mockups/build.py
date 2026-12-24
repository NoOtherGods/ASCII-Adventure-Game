# Puts the game together: lighting.html plus every file in classes/, as one page.
# Usage: python3 mockups/build.py OUT          the game
#        python3 mockups/build.py OUT --demo   the tech demo: same engine, with a switch for every feature
import sys,pathlib
here=pathlib.Path(__file__).parent;s=(here/'lighting.html').read_text()
demo=next((a[6:].lstrip('=') or 'home' for a in sys.argv if a.startswith('--demo')),'')  # --demo opens on the front page, --demo=people (fire, marks, all) on that page
files=sorted((here/'classes').glob('*.js'))+([here/'demos'/'ember.js',here/'demos'/'watch.js',here/'demos'/'demo.js'] if demo else [])
parts=''.join(f.read_text()+'\n' for f in files)
assert s.count('/*CLASSES*/')==1 and '</script' not in parts
if demo: s=s.replace('TRIAL=0/*TRIAL*/','TRIAL=1')
s=s.replace('/*CLASSES*/',parts).replace('/*TICK*/','Demo.tick();' if demo else '')
if demo:
    import re
    a=s.rindex('window.claude?.hot?.snapshot');b=s.rindex('\n}\n</script>')
    s=s[:a]+'boot({ri:0});Demo.start("'+demo+'");'+s[b:]
    s=s.replace('<title>Firelight rooms</title>','<title>Firelight: '+{'fire':'fire and smoke','marks':'battle marks','people':'characters and movement'}.get(demo,'demos')+'</title>')
    s=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1An interactive tech demo for a pixel art adventure game, with pages for battle marks, simulated fire and smoke, and characters. Nine jointed pixel characters and nine enemies stand in a firelit room. Pick anyone and make them attack, walk, get hit or get thrown, or let everyone brawl. Switches turn each feature on and off: new characters, cartoony or heavy movement, moving cloth and wraparound light. Six lighting setups, and pixel or ASCII letter art.',s)
pathlib.Path(sys.argv[1]).write_text(s)
