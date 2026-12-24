# Checks

`sh tests/run.sh` builds the game and checks everything (about eight minutes). `sh tests/run.sh quick` does the first four below in a minute and a half. Add a word to run just some: `sh tests/run.sh aiming`, `sh tests/run.sh rules`.

- `rules.js` plays 129 small situations with frozen dice and compares them with what the game did when they were last approved (`rules/expected`). If a rule changed on purpose, look at the differences, then `node tests/rules.js --save`.
- `../tools/check.js` reads the code without running it.
- `replay.js` has bots play 12 whole runs with frozen dice. Every line has to match `runs/`. `--save` approves a change made on purpose.
- `pictures.js` compares what every room looks like. `--save` approves.
- `ragdoll.js` throws everyone around every room and counts how much of the bodies on the floor is hidden. `--pics` saves close-ups.
- `speed.js` measures the work in one frame. Not a pass or fail.
- `ui/` uses the real buttons with a finger or a mouse, on a phone sideways, a phone upright and a desktop. Pictures land in `tests/out`.
- `balance.js` has bots play whole runs and prints how hard each room is. The target is 1 run in 6 with a friend, a bit less alone. People do better than the bots.
- `deep.js` has bots walk whole mine floors: everywhere can be reached, and every fight ends. Build `deep.html` first.
- `lib.js` opens the game. `ev('code')` runs code inside it.

Playwright and Chromium have to be installed.
