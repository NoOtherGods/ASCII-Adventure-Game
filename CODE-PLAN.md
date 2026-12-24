# Code plan

Goal: add characters, rooms, enemies and story quickly, without breaking what's there. How the code is laid out and how to work on it: `src/README.md`.

## Done (24 Dec 2026)
1. **Safety net:** 129 rule cases, 12 whole runs replayed, pictures of every room, and screen checks for phone and desktop.
2. **Unpacked:** one line does one thing. About 31,000 lines, the same download size as before.
3. **Split:** the one big file is now about 115, by what they do.
4. **Real modules:** each file says what it borrows. A checker catches typos, clashing names, dead code and files changing what isn't theirs. Functions are no longer replaced from outside: files add to named moments instead.
5. **Content as files:** one per room, one per character, one per enemy, special moves included.
6. **One shared state:** everything that changes and is shared is in `core/game.js`.
7. **Checks on every push,** run by GitHub: the code itself, the rules and the replays.

## Left for when it's needed
- Saving in the middle of a fight. The shared state makes it possible, but it's a new feature, so ask first.
- Looks: every body and outfit is still in `art/looks.js`. Split it by character when the art gets its big pass.
- The biggest files are the menu, bodies and looks. Same moment.
- Some small enemy differences (what the summoner's death does, how blood looks) are still told apart by name in the shared fight code.
