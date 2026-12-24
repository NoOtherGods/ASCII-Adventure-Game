# Code plan

Goal: add characters, rooms, enemies and items quickly, without breaking what's there. No rewrite. The game stays playable and shippable after every step, and `sh tests/run.sh` has to pass after each one.

## Where it stands (24 Dec 2026)
- About 3,150 lines of game code, but very dense: around 720 KB. A normally spaced version would be roughly 10,000 lines.
- `mockups/lighting.html` is half of it: drawing, rules, enemies, sound, buttons and styling in one file.
- Every name in the game is shared by every file, so any file can break any other.
- Adding a character means touching the big file in a few places (`cls=='rook'` and friends).
- Some features work by quietly replacing a function in the big file. That breaks silently if the original changes.

## Steps, in order
1. **Safety net.** Done: 129 rule cases with frozen dice, screen checks for phone and desktop, and bots that measure difficulty.
2. **Unpack.** Run a formatter over everything so one line does one thing. Move it from `mockups/` to `src/`. The built game must behave exactly the same.
3. **Split the big file** along the sections it already has: `engine/` (drawing, light, fire, sound), `rules/` (turns, damage, movement, enemies), `ui/` (buttons, labels, aiming, desktop, menu), `content/`. One section at a time.
4. **Real modules.** Each file says what it uses and what it shares. A small bundler still makes one page, so loading stays as fast. The replaced functions become proper hooks: "when a turn starts", "when someone is hit".
5. **Content as data.** Every character, enemy, room, item and boss gets its own small file with the same shape. No more special cases by name. Adding one shouldn't touch the engine.
6. **One saved state.** Everything about a fight lives in one object. That gives save and resume in the middle of a fight, replays of real fights as tests, and later maybe co-op.
7. **Checks on every push,** run by GitHub, so nothing broken reaches dev.

Steps 2 to 5 come before the big new content (themed dungeons, 25 scenes, legendary sets). Steps 6 and 7 can happen alongside it.
