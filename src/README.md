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
| `ui/menu/` | The painting on the front page: paint box, buildings, everything that moves |
| `bots/`, `modes/`, `demo/` | Bots that play, Today's Test, the demo page |
| `deep/` | The Old Mine: `plan.js` lays the floor out, `mine.js` and `ship.js` paint it, `glow.js` works out hundreds of lights once per floor, `halls.js` paints the rooms somebody built, `green.js` is moss, pebbles and vines, `life.js` and `critters.js` are what moves, `roam.js` is walking, sneaking and starting fights. Only in `--deep` builds, which have a map 3 times as wide and tall |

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

## Adding things
Add the new file to `order.json` beside its neighbours, then run `npm run imports`.
- **A room:** copy `rooms/frozen-pond.js`, a map made of letters plus its colors and light. Put it after the other rooms, since saved runs remember rooms by position. `zones` and `openings` are optional: where a fight can start.
- **An enemy:** copy one from `enemies/who/`. `kinds.js` lists what a file can say. Numbers, how it decides, and its own moves are all in there. Its body and clothes go in `art/looks.js`, and groups it turns up in are in `fight/deal.js` and `enemies/squads.js`.
- **A character:** copy one from `heroes/`. `heroes.js` lists what a file can say. Its body goes in `art/looks.js`, and how bots play it in `bots/bot.js`.
- Anything new gets a few cases in `tests/rules/`.
