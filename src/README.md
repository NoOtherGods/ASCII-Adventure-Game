# The game's code

One idea per file. `order.json` lists the files in the order they start up.

| Folder | What's in it |
|---|---|
| `core/` | The engine: graphics card, sound, input, the loop, saving. `game.js` holds everything that changes and is shared. `hooks.js` lets one file add to another's big moments |
| `art/` | How things are drawn: bodies, clothes, spells, fire, deaths |
| `rooms/` | The rooms, and the pieces they're built from |
| `world/` | What rooms do: burn, spill, freeze, storm, break |
| `fight/` | The rules of a fight, the same for everyone |
| `enemies/` | Who they are, how they decide, and the boss |
| `heroes/` | One file per character |
| `run/` | From the first room to the last: the inn, loot, who you know |
| `ui/` | Buttons, labels, the menu, desktop |
| `bots/`, `modes/`, `demo/` | Bots that play, Today's Test, the demo page |

## Working on it
- Set up once: `npm install`.
- After adding or moving code: `npm run imports`. It writes the import lines and tidies the layout. Never write those by hand.
- `npm run check`: a few seconds. Typos, clashing names, unused code, a file changing something it doesn't own.
- `npm run test:quick`: about a minute and a half. `npm test`: everything, about eight minutes.
- `node tools/build.js tests/out/game.html` makes the game as one page.

## Rules
- Something more than one file changes goes in `core/game.js` and is read as `game.thing`. Anything else stays private to its file.
- To add to another file's moment (`endTurn`, `startFight`, `hud`...), use `around('endTurn', ...)`. Never replace its function.
- Order matters for the dice: moving a `Math.random()` changes the replays in `tests/runs`.
