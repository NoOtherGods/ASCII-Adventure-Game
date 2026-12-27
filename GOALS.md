# Goals

Working title: Bloodline (may change, since the chain isn't only blood).

Items marked **(proposed)** are Claude's suggestions that Luke hasn't confirmed.

## The game in one line

A roguelike adventure where death doesn't reset the world. You die, then
carry on right away as someone else, with what the last person left behind.

## What makes it fun

- "I usually last 20 minutes. I've had this character for 2 hours, and they're
  the strongest I've ever been."
- You get attached to a character because of what they've been through.
- When they die, you start from what they built, not from zero.

**The loop (proposed):** go out, find something good, then decide whether to
take it home or push deeper.

## Decided

**Death**
- Death is common. A typical life is about 20 minutes, and a great one is 2 hours.
- A sharp, locked-in player survives fairly easily. A half-attentive one can
  slip up and die.
- Bad luck happens, but never as a random, unavoidable death. There is always a
  warning and a way out.

**What carries over**
- What you brought home passes to the next person.
- What you were carrying stays in the world. It can be found later, but not easily.
- Play continues instantly. There is no 20-year skip.

**Time and combat**
- Exploring is real-time. Fights are turn-based.
- Magic comes first. You can always cast, and spells cost less near their source.
- Every action changes the room, someone's position, or what they can do next.
- Combos beat careful play, and careful play beats spamming one spell.
- Enemies show their next move, and they use the room too.
- Normal fights are short. Boss fights get longer as you get stronger.
- Falling: you and tough enemies grab the ledge once. Weak enemies, and anyone
  nearly dead, just fall.
- Companion: the player controls both characters for now. Companions who act on
  their own personality are a maybe for later.
- Later fights: a few main enemies who summon weak ones to eat up your actions.
- Knowledge, such as spells, passes to the next character.

**Platform and tech**
- A browser game for phones first, in landscape and portrait. Keyboard and mouse also work.
- All text comes from code. No live AI, no server, no cost per player.
- Two art styles in the end, Live Light and Pixel + ASCII, with a switch.
- The game tracks the world, and drawing code only draws it.

## Working rules (proposed, change if they play badly)

- The chain never ends, and it isn't only blood. Someone close to you inherits
  the house, stash, some skills and your enemies. Someone who barely knew you
  gets less. If nobody is left, you're a stranger who finds one of your things.
- Whatever killed you gets stronger and gets a name.

## Open questions

- Setting and tone. Waiting until the loop is fun.
- What a player tells a friend after 20 minutes. Draft: "I died, and now I'm my
  brother, hunting the thing that killed me. It's using my sword."

## Not in week one

Ghosts, childbirth and aging, more than one town, 100 years of generated
history, live AI text, servers, accounts.

---

# Current plan: get the combat right first

Luke's call: make an endlessly replayable fight that is beautiful, addictive and
readable, then build the rest of the game around it.

**Done**: three lit rooms, both art styles, spreading
fire, and a one-on-one tavern fight with six spells and combos.

**The Broken Span**, a cliffside gatehouse in a thunderstorm.
1. Built, waiting on Luke's playtest: cliffs and ledge grabs, telegraphed
   lightning and wind, a rainy half and a dry half, a bell, a chandelier, oil
   barrels and a rope bridge, in landscape and portrait.
   Lighting is now a headline feature: bounced light, visible beams and fog,
   true reflections, light through glass, ice and water, and letters that reshape
   to the light (Max lighting switch). Usable things are outlined in gold, with a
   button when in reach.
2. Built, waiting on Luke's playtest: team fights. The player controls both
   themselves and Rook (hook and chain, 2 actions each) against a bandit and a
   summoner who calls in weak imps. Imps can't grab ledges and fall apart when the
   summoner dies. The one-on-one duel is still there.

3. Built: tuning pass. Shorter bridge fight, a harder tavern where the bandit soaks you
   and the summoner lights it, slow motion on big hits, sound made in code, and three
   new spells (Riptide, Ice Wall, Raise).

**Order from here**
1. Keep tuning combat from Luke's playtest.
   Sound needs one chosen theme (undecided). Nine spell buttons is fine for the demo;
   the real game should have you pick a smaller set to bring.
2. About 10 pieces of loot.
3. A short trip through 3 places with secrets, a way home, and a choice to turn back.

**Loot:** lots of plain treasure to sell at the inn (or whatever home base becomes),
plus a few rare finds that matter, such as new gear. This replaces the earlier
1-of-3 upgrade idea.

**Magic:** ideas for 50 spells and 10 mage subclasses are in `SPELLS.md`.
A mage can pick from all the subclasses. A full class system is undecided.

**The test:** after losing, does he start another run without being told to?

# Web app

Live at https://firelight-rooms.pages.dev (Cloudflare Pages project `firelight-rooms`).
Public to anyone with the link, hidden from search engines. `web/build.sh` builds it from
the game from `src/` into `web/dist`, including a single `_worker.js` that serves every file.
Phone landscape is the main way to play: the picture fills the screen and buttons float over it.
Main menu art (`src/ui/menu.js`): painted at 2x the world's resolution (`HD=2`), whole shapes with a light and a dark side, a few flat tones each, never random speckle. The user asked for it ("way less muddy, really high def"); use the same rules if rooms get repainted. The menu is alive: weather changes every 30 to 60 seconds (clear, breezy, rain, thunderstorm, snow that settles, mist), each with sound; grass and ivy bend, windows flicker, wet ground shines, bats, leaves, eyes in the trees, a cat that wakes up. `Title.sky='rain'` forces one, `Title.poke()` sets off lightning, bats and the cat.
The inn on the menu is every room in the game stacked up (user: "out of your way to make it look crazy"): book tower (Archive), ice window (Pond), coloured glass that leaks (Chapel), kitchen (Hearth), theater, forge with a wheel, crypt hatch, broken bridge (Span), roof with someone's legs through it, and a cliff face that spits a waterfall (Throat). Painted in `src/ui/menu/`: `brush.js` (paint box, inking, lamp light, moving parts), `house.js` (walls, roofs, windows, people), `wings.js`, `folk.js` (everything that moves), `inn.js`, `land.js`. `part(x, Y, w, h, frames, speed, draw)` makes something move. The clock tells the real time. New rooms should get a place on it.
Android: installed to the home screen it opens full screen and sideways. In a browser tab the menu has "Full screen, sideways" (`src/ui/fullscreen.js`), and if full screen drops mid-fight a button offers it again. iPhones don't allow that in a tab, so they don't see it.

## Variety (first batch built)
Every fight deals an opening, an enemy group, a room layout and weather from hand-made lists (`OPEN`, `GROUPS`, `spots`, `deal()` in the mockup). Built: starts, groups, shieldbearer, archer, lamplighter, hound, leech, captain, shuffled rooms, weather. "Next fight" can switch rooms.
Later: enemy personalities. Maybe later: fight goals (hold out, stop a ritual, grab and escape). Offered, not answered: a run of five fights with a reward pick after each. Strong maybe: disguise.

## The run (part 1 built)
Ten rounds in small scenes, full health and mana every fight, one of three items after each win, lose it all on death, endless after round 10. Rook joins on round 3. Rounds 5 and 10 are tougher groups for now.
Part 2: a random companion on round 3 (Rook, Thief or Brawler), a real mini boss on 5 and a real boss on 10.
Small fights should build you up for the big one, never wear you down first.

**Loot engine:** slot + when + effect + maybe a catch (`WHEN`, `EFF`, `forge()` in the mockup). Treasure for selling, the inn and finding a dead character's gear come with the small trip.
**Gear feedback:** shows on the character, icon lights up on trigger, name only the first time each run. Must never get annoying hours in.

**Starting classes the user likes:** Mage (picks subclass spells), Chainwarden (Rook: hook, swing, chain two, yank, spends tension), Duelist, Thief, Brawler, Bellringer, Beastkeeper. Dropped: Trapper (hard on mobile), Alchemist (hard to make compelling).

**Moving:** the first 3 tiles each turn are free. After that, one action buys 3 more, and unused steps stay free until the turn ends.
**Shoving:** pick who, then pick any direction. Never make the player walk around someone to line it up.

## Going down (built)
Two chances each per run, so a loss is always the player's fault.
- **First time down:** back up after the fight with 2 less max health for the rest of the run.
- **Second time, Rook down:** drag him home (run ends, keep everything), use a rare healing item, or leave him. If you leave him he may come back as an enemy wearing his gear.
- **Second time, you down:** Rook drags you home and you lose some loot.
- **Both down:** lose everything.
- Help up has its own button and a marker over the body.
- Gear lost when Rook drags you home sits in that room until a looter wears it on a later run. Beat them to get it back.
- Gear brought home goes in a chest. What you take from it sets the start round: two before the best piece was found, up to 8.
- After round 10 (and every 10 after) you can walk home with everything.

## Inventory (20-space pack and chest built)
**Next, the real slots:** main weapon (staff, wand, sword, bow, crossbow), off hand, helmet, chest, gloves, leggings, boots, amulet, 2 rings. Companions get the same slots plus Auto-equip.
**Getting broken on purpose:** effects set each other off with each link weaker, duplicates stack, rare rule breakers, and the game gets louder as a chain grows. About one run in ten.

## Name and length
Working name: **Firelight**. No big game found with that exact name; do a real trademark check before selling.
Full dungeons: 12 to 15 rooms or about an hour at most, most of them 20 to 30 minutes, saving after every room.

## Right now: prove the fights
All loot is switched off (`LOOT=0` in the mockup) until the combat loop is fun by itself. Win, go straight to the next round. First fall: 2 less max health. Rook's second fall: he's out. Yours: the run ends. No new gear, bosses or companions until this is settled.

## Height (first room built: the Burning Archive's balcony)
High ground in some rooms, not all of them. Essential to the feel. Two levels at most. It has to read at a glance on a phone.
- Get up by stairs, ladder, or Rook's chain. Swords only reach across at the stairs and ladder.
- Pushed off: 3 damage, and 3 to whoever you land on.
- A barrel rolled into you does 2. A barrel dropped on you does 6, stuns you and covers you in oil.
- Barrels kick in any direction: hold and drag to aim, let go to kick. A line shows the path and who it hits.
- Water and oil spilled near the edge pour onto whoever is below.
- Spells reach about a third further from up there. Nothing ever blocks a shot between upstairs and downstairs.
- Rook can haul someone up to him, or drag someone down off it.
- Enemies like to be up there, and will drop a barrel on you if you stand under it.
- A small arrow marks anyone above you. "Balcony fight" in the menu goes straight there.

## Never black
The area outside a room is never empty. Every room carries on past its walls, dim and out of reach: more building, more forest, more rooftops, mist over drops. New rooms get this for free from their own floor and walls.

**How Rook plays (rebuilt after playtesting; Tension and Swing are gone):** he decides where everyone stands. He has two chains.
- The one in his hand: Hook grabs someone and he keeps hold. They can't leave, and get dragged along when he walks. Throw spins them round, hits everyone beside him for 2, then lets go at any angle (drag to aim, like barrels).
- The one he leaves behind: ties someone to a wall for 3 turns (about 2 spots of room), or to another enemy. Only one of these at a time.
- He loses his grip if he's shoved or stunned. While holding he can't Hook, Yank or Sweep.
- Open question from the user: should Rook be a permanent partner?

**Rook's chain:** two chained enemies can never get further apart than when they were chained. Past that, whoever moves drags the other the same way and the same distance, or gets held if the other can't follow.

## Where the whole game is heading (agreed; later, not in the demo)

This replaces the heirs-and-inheritance version of the bloodline. The chain now happens inside a run.

- You pick a class. **At the inn you're offered 3 random companions from the classes you've unlocked, and you pick one** (replaces the fully random companion). Leaning this way; the user wants to think about it more. Why: picking lets you plan and learn the deep stuff, and the 3 random ones keep some of the "LFG" luck.
- **The only way to unlock a new companion type is to go out alone and find them in the wild** (user's idea). The demo already plays like this: a couple of fights alone, then Rook joins.
- If you both die out there, you lose everything you brought.
- You have to get a new companion home alive to unlock their class (agreed).
- The 3 offered stay the same until you've gone out, even if you close the game. Only wiping the save changes them (agreed).
- If your companion dies while you're out, you can only find someone from a class you already know (agreed).
- **The first person you meet of each class is a unique, handmade character with a real personality** (Rook, Wren). Once they die, they're gone (unless you manage the rare quest below), and from then on that class turns up as generated people (user's call).
- **Bringing an original back (user's idea, loved):** deep in a hard dungeon, right when you're thinking about going home, you sometimes find a rare item that can bring back a dead original. Reach the end of that dungeon and get home, and you can uncorrupt Rook.
  - Proposed: he's waiting at the end, corrupted and wearing what he died in. You beat him down, then use the item instead of finishing him. Then you have to get him home alive. It only shows up if you've lost an original, it can't be saved for later, and he comes back changed: he remembers, and he looks different.
- Proposed for generated people: a name, a look, one quirk that changes how they play a little, a few lines of written dialogue, and a history of what they've done with you.
- Proposed: while the original is alive, they're the only one of their class who gets offered. After they die they can turn up corrupted, still themselves.
- If your companion dies, you're alone until you find another. Never on a set round: a chance after each fight, going up the longer you survive. You might have to save them.
- If you die, you become your companion and the run goes on.
- If you die alone, the run is over: complete fresh start.
- **Unlock a class by finding a companion of that class.** The user loves this one. (Out alone only, see above.)
- **Your old characters are still out there,** with what they were carrying: a body, someone still living, undead, or a corrupted version that fights you.
- No permanent boosts to health or damage between runs.
- Difficulty: some kind of sliding percentage scale, to be worked out later.
- What makes a class good (the Rook test): one big idea, it changes the whole room, and it's better with a partner.
- Companions are random, so every pair has to be able to win. No class can depend on its partner for damage. Test every pair with bots.
- The demo stays as it is: a couple of fights alone, then Rook joins, two chances each.

## Gear for every class you've unlocked (user's idea, loved; later, once loot comes back)

- You can find gear for any class you've unlocked, even if nobody in this run plays it. Example: a Bigger Bomb for the Thief while you're a Mage.
- It takes up space in your pack. Get it home to the inn, and it waits in the chest until you play that class.
- It gets home as long as either of you makes it back, you or your companion.
- You can bring gear from the chest into a new run. That gives you a reason to turn back early.
- **No limit on what you bring (user's call): "why are we punishing them for playing the game correctly?"** If you collected a full legendary Thief set, you start as a legendary Thief.
- **The game never forces a harder start.** Once you've built up really good gear, it hints that you can skip the 1v1s and the really easy early fights. It's always optional: a legendary Thief who wants five easy levels for some quick money can do that.
- The hint is something in the world, not a floor number. Work it out along with the lore and setting.
- Whatever you bring is at risk. If nobody makes it back, it's lost until you find your old character out there wearing it. That keeps the "no permanent boosts" rule: power is something you own and can lose.
- Proposed: a character lost in great gear comes back as a great enemy, with those same powers.
- Proposed: a companion can use found gear for their class right away.

## The overnight build (rules from the user)

- Today's version stays live and untouched on firelight-rooms.pages.dev (branch claude/upbeat-bell-bm7hiv). Everything after it lives on branch claude/upbeat-bell-night and night.firelight-rooms.pages.dev.
- Order: Warrior (Guardian), Archer (Trick Shot), Drifter, three or four unlockables, pick 1 of 3 companions at the inn, one boss room with a crowd and a leader.
- Loot stays off, so it doesn't skew the tests.
- Drifter must not have Light and Shadow all the time: too strong.
- Characters are fine to invent. The place is an inn. The old "no lore" rule ended on 24 Dec: see "The seven days".
- Helper agents: blunt bug tests first, then at most one or two playtests per class. Fine for building features.

## Class list

The user sorted 50 more ideas into absolutely, maybe and no: see CLASS-IDEAS.md. Playable corrupted versions: not for now.

The user wants the three everyone expects as starters, then a huge pile of unlockables that all play differently.

**Starters**
- **Mage** (built): sets up the room with fire, water, ice and shadow.
- **Warrior** (idea): soaks up hits for everyone behind the shield, and stores that damage for one huge swing.
- **Archer** (idea): the path matters. An arrow that flies through fire burns, through water soaks, and it can pin someone to a wall.

**Subclasses (user's call): Mage, Warrior and Archer each split into subclasses,** and the Mage picks from a huge list of spells. Healers and battle mages were named by the user; the rest are proposed.
- Mage: 9 subclasses, listed in SPELLS.md with 50 spell ideas: Drifter (the default mage, uses whatever the environment is made of), Necromancer, Shade, Gravewright, Mesmer, Chronomancer, Bloodbinder, Healer, Battle Mage (glass cannon). The user wants a Mage to be able to pick from all of them. Watch for overlap with unlockable classes: Mesmer and Liar, Chronomancer and Clockmaker, Bloodbinder and Bloodletter.
- Warrior: Guardian (blocks, then pays it back), Paladin (blocking protects and mends friends), Weapon Master (swaps between spear, hammer and axe).
- Archer: Trick Shot (the arrow's path), Hunter (marks one target and never lets go), Scout (shoots on the move).
- Proposed: unlockable classes don't get subclasses, since each is already one sharp idea. A Healer mostly stops damage before it lands or moves it onto enemies, so fights don't drag. A Mage knows lots of spells but brings only a handful into a fight.

**Unlockables**
- **Chainwarden, Rook** (built): decides where everyone stands.
- **Thief, Wren** (built, in the Thief fight button only, not in the run): takes the move an enemy was about to do and uses it.
  - Steal needs you right beside them. They lose the turn, then guard their pockets for 2 turns. Stolen plain hits do double the enemy's damage. One stolen move at a time.
  - Swap trades places with anyone in range, even past walls and barrels; arrows hit whoever is standing in the spot. Plant is a bomb, 3 per fight, the Thief's main damage: goes off after the enemies move, 5 to the carrier, 3 to anyone within one spot (friends too), and throws them back a step. The blast area shows on the floor. Backstab does 5 to someone just robbed or helpless, otherwise 2.
  - 8 health, 5 free steps. Can walk beside enemies while hidden without being spotted.
- **Duelist** (idea): wants to be attacked, and turns the hit back or into someone else.
- **Bellringer** (idea): plants bells. Hit one and it blasts everyone near it, and one bell sets off the next.
- **Brawler** (idea): picks up anything and throws it. Hits harder the more they're hurt.
- **Beastkeeper** (idea): a beast you can't control directly. Throw meat and it charges through whatever's in the way.
- **Echo** (idea): leaves a ghost that repeats your whole last turn.
- **Puppeteer** (idea): ties strings between two enemies, so when one moves, the other does too.
- **Clockmaker** (idea): puts one person back where they were last turn, health and all.
- **Doorpainter** (user chose the full version, not built): paints two doors on the floor. Everything goes through: people, arrows, spells, barrels, water, fire.
  - What goes in comes out the other door still moving the same way, unless the door has been turned.
  - Proposed moves: Paint (a third door erases the oldest), Turn (pick which way things come out), Slam (shut both, hurting anyone on or beside them), Smear (paint in the eyes, blinds).
  - Has to do real damage alone (user's call, thinking of a Rook and Doorpainter pair). Proposed: anything coming out of a door hits for 2 more, and enemies forced through take 2; strikes reach through a door; Slam does 5 to someone standing on a door and 2 beside it.
  - Enemies can use the doors too. Each thing goes through once per move, so nothing loops forever. No doors right at a cliff edge.
- **Plague Doctor** (idea): a sickness that spreads when enemies stand close, then pops all at once.
- **Gambler** (idea): rolls three dice each turn and chooses which move gets which number.
- **Giant** (idea): slow and huge. Picks up friends and throws them.

**The mage can help friends (built):** tap your partner instead of an enemy. Fire: their next 2 hits burn. Shock: their next 2 hits shock. Frost: ice armor that stops one hit. Shadow: hides them. Water already protected them from fire.

## Classes (talk through each one later)
Complicated classes are fine as long as their playstyle is explained. Every class needs an answer for both: how it plays as your main character, and how it plays as a companion.
Open idea: an option to let companions act for themselves (written rules, not live AI).

## Boss rooms (agreed direction, not built)

- A boss fight is a crowd of small enemies plus one moderately strong leader, never one big bag of health. A lone strong boss turns into spamming basic attacks; a crowd gives you things to throw, steal, chain and blow up.
- Proposed: the boss makes the crowd more dangerous instead of hitting hard alone, and the room itself changes as the fight goes on.
- Keep it quick on a phone: small enemies move together, so a big crowd doesn't mean a long wait.

## Difficulty target
Like the first floor in Binding of Isaac: hard for a while, then something you barely think about. After 3 or 4 hours of play, an ordinary player should usually clear the first dungeon. That's experience, not high skill. Real skill is tested by later dungeons. Bad luck makes a run harder, never impossible.

## Good to know (rules every new thing should follow)

Learned by having a fresh AI player try the game with no help. Check new screens, enemies and classes against these.

- **Nothing prints on top of anything else.** Enemy warnings are how you avoid damage, so they must always be readable.
- **A move that can't work costs nothing, and says why.** Never take someone's action for a blocked move.
- **Buttons stay put.** Strike, Shove and End turn sit in the same place for every character.
- **Anything you can't take back asks first,** and never sits beside a button you press every turn.
- **Leaving is never a trick.** Coming back to a run gives you the same room, the same enemies and the same start.
- **Taps go to what you're aiming at.** If an enemy is behind a faded button while you aim, the tap hits the enemy.
- **Numbers have to be readable at a glance.** Digits use their own font (Silkscreen).
- **Every enemy bigger than a pest always says what it's doing,** even if it's only walking closer.
- **Clean up after a fight.** Nothing from it should still show on the title screen.

Noticed but not fixed yet: the chandelier can completely hide an enemy; "too far away" when someone looks in range; no message when Rook loses his grip; no "you're out of actions" message; with lots of enemies, the health bars cover the top of the map; it only ever used 3 of the 9 spells.

From the Thief playtest, not fixed yet: the two action marks beside each name are easy to miss; it's not always clear what hurt you; enemy signs can cover the spots beside them; it's hard to tell which spots you can walk to near the bridge.

How to test this way: one Sonnet player, screen only, told nothing, about four fights, keeps a diary. Check its complaints against its own screenshots. Good for finding confusion, not for judging fun.

## The overnight version: what got built, and every guess to overrule

Lives on its own branch and its own link (night.firelight-rooms.pages.dev). The daytime version was not touched.

**Main menu (user's idea: a campfire outside the inn at night).** Continue, New Game, Options. Guess: the people round the fire are the ones in your save. Tap the fire to stir it, tap people to hear them. Practice stayed inside the inn.

**Nine classes, all unlocked:** Drifter, Chainwarden, Thief, Warrior, Archer, Doorpainter, Magnet, Executioner, Mimic.

Guesses, change any of them:
- Names: Ember, Bram, Fenn, Pim, Juno, Vesper, Odd. Everyone has two lines to say at the inn.
- Magnet, Executioner and Mimic were picked from the "absolutely" list.
- Drifter always has Fire, Water and Shock. Each room lends two more, and one can be carried to the next room. Shadow and Light only come from rooms.
- Warrior: the stored-up swing tops out at 12. Charge is once a turn, and goes through painted doors.
- Archer: three arrows, plus 1 damage for each bounce.
- Doorpainter: turning a door is free. No doors beside a cliff.
- Round 10 is the boss: a ringleader with runts who take hits for them. Killing the ringleader makes the rest run.
- Balance pass (user agreed): the Drifter's first spell each turn is free right beside what it's made of. Fireball does 3 and costs one action instead of two (the one-action part is a guess; it's what brought the Drifter level). Dry Shock does 2. The Executioner's number only rises once a turn.
- Executioner against the boss: landing on the number costs him 6 instead of killing him, once a turn. He dies to it only when he has 6 or less left.
- The Bridge is in the normal mix of rooms after round 3.
- Stronger pairs meet slightly bigger groups, so every pair gets a fair fight.
- Danger squares are now an outline with a light tint, so the room stays visible.
- The health bar says "off the edge!" or "falls!" when a shove would send someone over.

**Difficulty:** the last 90 test runs won 22 (24%). The target was about one in five.

**Playtests (one each):** Doorpainter with Warrior won its fight, Archer with Drifter lost on round 4. Fixed from those: misleading shield, taunt, smear and charge messages, the missing cliff warning, the booze count, moves that looked usable while hanging off a ledge.

**Still open:** enemy signs pile up when a group stands close together; Pin and Smear may be too weak; Shock feels poor on a dry enemy; you can't always tell which spots you can reach; Magnet, Executioner and Mimic have only been played by simple bots; none of this has been tried on a real phone.

## Three builds (user's rule, 24 Dec)

1. **Demo** (demo.firelight-rooms.pages.dev, plus an artifact per feature): completely new, unexplored features. The user experiments here.
2. **Dev** (night.firelight-rooms.pages.dev): new classes, characters, items and builds, plus demo features the user approved. Everything is unlocked so things can be tested fast. It isn't a preview of main; it's its own thing.
3. **Main** (firelight-rooms.pages.dev): the one friends play. Things move here only after the user signs them off on dev, and they get worked in the way that makes sense for the real game, not just copied over.

The demo opens on a front page. Each feature gets its own page (`PAGES` in `src/demo/demo.js`), and every page has five small tabs: Tools, People, Room, Look, Compare. Nothing should need scrolling on a phone. "Everything together" mixes tools and switches whole features on and off. A new feature adds a page there, plus a switch on "Everything together".

Features on trial are switched on by `TRIAL` in `lighting.html`, which is only 1 in the demo build. When the user approves one, set it to 1 for dev.

## The beautify mission (user, 23 Dec)

Do this before anything else. The user wants all of it, in the order Claude picks, with **a tech demo artifact for every feature**. Each demo has a few settings, lighting choices and both art styles (pixel and ASCII). Every feature can be switched on and off one by one to compare how they work together.

Order: characters and movement, fire and smoke, fights leave scars, every death looks different, Fiend Fire, class showstoppers, living rooms, glowing-letter big moments, the boss's entrance.

Rule: effects go wild during a move, then clear before the player has to think. Enemy warnings stay on top.

**Bodies:** about a third taller, smaller heads, a different outline for each. Recognisable as black shadows. Still one square.
**Movement:** big and cartoony first (tumble, squash and stretch, flailing, bounce, skid). The user loves all three styles; heavy and brutal is a switch to try.

The user tried them and said "Heavy is by far the best", so heavy is the default. Everything else that moves should feel heavy too. They then asked for ragdolls: a fourth style, tuned heavy.

**If it ragdolls, it has to matter (user's rule, 24 Dec).** Anything flashy enough to change how someone moves must also change the fight. Default movement is now heavy with ragdolls.
- Any single hit of 5 or more launches an enemy 3 to 6 squares (the ringleader only 2). They clear railings, can't grab the ledge, and hurt whoever they hit. The dead fly too. Built in `src/fight/launch.js`.
- Only the captain and the ringleader can launch you: 3 squares, always shown first. Guarding, or Bram's shield, stops it. You still get your one ledge grab.
- The Strike button and a ring on the floor show where they'll land.

**Looks the user picked**
- Ember, Drifter: heroin chic. Sketchy, bad news, handsome. Not a bad person. Has weird powers they probably shouldn't have. Not ugly, no missing teeth.
- Rook, Chainwarden: huge, wrapped in chain, hook at the hip.
- Wren, Thief: small and quick, very long pink scarf.
- Bram, Warrior: old champion. Gray beard, one bad eye, once-beautiful armor, tattered red cape.
- Fenn, Archer: forest ghost. Deep green hood, ragged leaf cloak, bow taller than they are.
- Pim, Doorpainter: half somewhere else. Missing pieces show another place through the gap.
- Juno, Magnet: everything floats. White hair on end, metal bits circling, one red glove and one blue.
- Vesper, Executioner: off-duty headsman. Huge, tired, black hood with eye holes, stained apron, very polite.
- Odd, Mimic: bad at being human. Smile too wide, arms too long, wood grain, coat buttoned wrong.

**Where it's at**
- 1. Characters and movement: built. `src/art/rig.js` (jointed bodies, cloth, poses), `src/art/looks.js` (what everyone looks like, enemies included), `src/art/bodies.js` (hooks into fights). Demo: `node tools/build.js OUT --demo`, from `src/demo/demo.js`. `SHOW` in `src/core/flags.js` holds the switches.
- 2. Fire and smoke: approved, on dev. The user wants playtime before judging the 1 in 4. `src/art/blaze.js` (moving air over the whole room, plus the smoke rule). Smoke hangs for 2 turns where a fire burned out, and just above one still burning. Each square of it an arrow crosses adds a 1 in 4 chance to miss, up to 3 in 4, for both sides, shown before you shoot. Gust and wind clear it. Anyone launched through a fire comes out burning and lights whoever they hit.
- 3. Fights leave marks: built, user signed it off, **on dev and main**. `src/world/marks.js`. Burned floors with cooling embers, cracks (white in ice, glowing in the forge), blood that shows who bled (Pim bleeds paint, bones leave dust), footprints, drag trails. Everything stays until you leave the room. Water washes blood off. The gameplay part: tables, stools, pews, bookcases and tombs break when someone is launched into them or a barrel goes off beside them. That opens the path and the line of sight, and broken wood and paper burn. The preview says "through the table!". The user likes it but said broken wood read as floor marks, so wreckage is now raised pieces (boards, split tabletops, books, stone) that burn and blacken; the user has since approved it. Also new: fire eats through wood and books until they collapse, barrels smash through furniture, and hits of 4+ break what's right behind the target.
- Archer aiming (24 Dec, user's idea): Shoot, Pin and Watch are aimed by pulling back from anywhere on the screen, like a bow (`pull:1` on `aimAt`). Everyone else still points forward. On dev and main.
- New Ember (24 Dec, `src/heroes/ember.js`): user tried it on the demo and liked it. Now on dev in place of today's Ember; main keeps today's until sign-off (`newE`). No spells, no mana. Take fire, water, ice, lightning or wind out of the room, hold two, throw or mix. Every mix is one action and hits harder than the two thrown separately. What Ember holds comes along to the next room. Difficulty is set with `NEWE.pow` (1.55, about 1 in 5 bot runs).
- Aiming (24 Dec, user: a finger must never cover the target): everything aimed is pull back and let go, from anywhere on the screen: arrows, Charge, Payback, Gust, Roll, Rook's throw, barrels. Charge and Payback also take a tap on the enemy. With a mouse: point and click, or pull back. Any new aimed move goes through `aimAt`.
- Desktop version (24 Dec): `src/ui/desktop.js`. Big text, number keys, hover hints, wheel zoom, whole room in view. A Steam or app wrapper is later.
- Difficulty (24 Dec, user: too easy, but don't make it Souls): target is bots winning about 1 run in 6 with a friend. Rooms 1 and 2 start with real groups, the captain in room 5 has guards, the ringleader has more health. Measure with `node tests/balance.js`.
- Difficulty (25 Dec, user: "kind of hard right now, drop it about 20%"): one number, `TOUGHNESS` in `src/fight/deal.js`, times every enemy's health in every mode (small fry excepted). At 0.8 bots lose 19% fewer fights (14.9% down to 12.0%) and win 24% of runs with a friend, 16% alone. This replaces the 1 in 6 target.
- Enemy plans (25 Dec, user: the sentences over heads eat the screen, "just health might be better"): enemies show health only. Tap one, or hold a finger on them if a tap would hit, for their plan in words and one line to who they're going for. A yellow ! marks only the worst: the ringleader's moves, things kicked or dropped on you, going over an edge. The red total by your own health stays. Hiding plans completely was talked about and left for later.
- Rook's throw (25 Dec, user): whoever he throws somebody into goes flying too, except the captain and the ringleader. Hitting anything solid, furniture or a person does 4 damage, fire 3, an open floor 1. Thrown people go over railings and through furniture like everybody else who's sent flying.
- Wren's bomb (27 Dec, user: "take one more turn to explode, right now you can't definitely escape"): it goes off the moment you end your next turn, before anybody moves. So there's always one whole turn to get clear, whoever planted it, and the orange square is exactly what blows.
- Clashes (25 Dec, user: "start the Clash hunt. Track as much data and information as we can get out of them"): built, `node tests/clash.js 85 wild` or `smart`, and a short one in every full test. Found and fixed: the ringleader stood in mid-air after being knocked off an edge; enemies still aimed at somebody who'd died; chained to the dead; a chain stretched past its length by hooking up to a height; hanging off a ledge while still a chair or hidden; runts could shove you off an edge with no warning; the red number left out bombs, the storm, taunted archers who run up and shoot, friends in an arrow's way or near a firebomb, and used where you stood before you moved for shoves. Bots playing sensibly: the red number is right 89% of the time. What's left is mostly enemies changing their minds mid-turn when somebody falls or moves out of the way.
- Code plan: `CODE-PLAN.md`.
- Steal (24 Dec, user's idea): pressing it from anywhere shows what Wren could take from every enemy and how hard it hits. Bright = in reach, dim = too far. You can still walk while it's up. On dev and main.
- 4. Living rooms, deaths that show the cause, the ringleader's entrance, weight when people move: built, user approved all four, **on dev and main** (24 Dec, with smarter enemies, the Rook changes and the bouncing ragdolls). Files `x-alive.js`, `x-ends.js`, `z-enter.js`, and `SHOW.weight` in `x-bodies.js`/`x-stage.js`. Switches: `alive`, `ends`, `enter`, `weight`. Looks only, no rule changes. Things made of many dots are kept as a picture and repainted about 12 times a second (`kept`), so rooms stay quick. Weight is the subtlest of the four. User tried them on the demo: speed good, deaths "fantastic". Ragdolls now bounce, and the floor no longer hides limbs below the feet line.
- **Feature freeze (24 Dec): the user builds faster than they can playtest.** Nothing new goes in until what's there has been played; only fix what they find. All nine characters stay (Pim's door limits were suggested, not agreed).
- **Main is becoming the real game (user, 24 Dec): "a full playable version", with the rooms and rounds as they are.** Live on main: you start with Drifter, Warrior and Archer. Leaving alone is the only way to meet the other six (Rook or Wren first, then Vesper or Juno, then Odd or Pim). Save them, last 2 more rounds with them, take them home, and they're yours. Lose them and you only meet people you know until you go out alone again. The inn shows dark outlines and a hint. Code: `src/run/known.js`; dev and demo still have everybody (add `#locks` to try it there). Simple bots get someone home 31% (Drifter) to 58% (Warrior) of solo runs.
- **Everything on dev went to main on 24 Dec (user signed off):** new characters, heavy ragdolls, launches, fire and smoke, doors, ledge catches. Main and dev now run the same code. By web address: main has the locks, dev has everybody plus Today's Test. Battle marks are still demo only (waiting on the user's OK for the wood).
- **First real playtest of main (24 Dec), what the user asked for and got:** archer trick shots are the best part, keep that feeling. Aiming no longer recenters the view (it zooms out and slides at the screen edge). Tap a spell again or Cancel to back out. The buttons never fade; if the other person still has a turn it says so. Arrow Recall hits everybody it passes through. Fireball: 5 aimed at someone, 3 to those around, 3 to everyone from the middle of a crowd. Bram's Shield ends his turn, has no direction, and every bit of damage to him goes into Payback (Cover also ends his turn and protects a friend beside him). Shoving someone into a barrel breaks it: they're soaked in oil, and it blows up near fire. Charge goes in any direction. Taunt reaches the whole room: fighters run at Bram at double speed; archers and summoners do NOT rush in, they aim at him instead (user's call).
- **Strangers (user, 24 Dec):** the first fight with somebody new, they act on their own (`theirTurn` in `y-found.js`, using the bots' brain). Win it, then choose: team up or go on alone. Only then can you play both.
- **Balance after that:** robots win about 1 in 4 with a partner (112 runs); set with `pow` (Drifter 1.3, Warrior 1.32). Going out alone gets somebody home in roughly half to three quarters of runs.
- **Robot playthroughs (24 Dec, 23 of them, fresh save to all nine people, always going out alone):** 11 runs on average (6 to 18), 48 rounds, 226 turns.
- **Screen cleanup (24 Dec, user asked):** enemy health sits on each enemy's sign (heart and number), not in a list on top; only the boss gets a bar there. A red sign means they're about to do something to you; a dark one with just a heart means they aren't. Messages have a dark backing. Panels hide the fight buttons behind them.
- Fight tracking is on dev **and main** (`src/core/track.js`): no names, a random code per device, a note on the menu, and "Save my fights" in Options turns it off. Main got only this, nothing else from dev.
- Today's Test (dev menu only, `src/modes/test.js`): the two least-tested characters, three short fights, everyone healed between. Every fight on dev and main (tests, runs, practice) is saved to the private Cloudflare store `firelight-plays`. **When the user says they played: run `sh web/plays.sh` (list), then `sh web/plays.sh KEY` (one fight: buttons pressed, damage, messages, time per turn), read it, and ask them a few short questions about what actually happened.**
- Doors: anyone sent out of a door flies 4 spots, limp, and landing doesn't hurt them (fires and ledges still do; whoever they hit is hurt). A punch through a door does normal damage; arrows and spells through one still do 2 more.
- Watch a fight (demo page, asked for by the user): bots play all nine characters for real (`src/bots/bot.js` picks moves, `watch.js` is the page). Eight preset fights, Surprise me, and Make your own (two people, room, tidy/barrels/on fire, enemy). Pause, speed, whole room or follow, show plans, keep them coming. Heroes get 1.5x health there so fights last. New demo features should show up in these fights too.
- Ledges: anyone who goes limp over an edge and is allowed to catch it now grabs the lip with one hand, swings, gets the second hand up and hangs there kicking (`catchLedge`). On far edges they cling with head and arms over the lip. Climbing back is a real haul up. Launched enemies still fly off and die.
- Dungeon idea from the user (not decided, not started): each dungeon run keeps one theme for all 10 stages (a theater, a mine). Every stage needs a new twist on the theme; every room must work for every character.
- 4 to 9: not started. Each new feature adds its switch to `SHOW` and its row to the demo.

## Enemies that think as a group
From round 2 on (round 1 stays simple): they plan in an order that lets them set each other up, pile on whoever is nearly down, avoid bunching up or stopping by barrels and drops, shieldbearers step in front of archers and summoners, archers back off after shooting. Groups are picked to work together and lined up that way. Rule: every hit still shows as a warning first, and nobody changes their mind after you've moved. Code: `src/enemies/squads.js`.

## Legendary gear ideas (not built, loot is still off)
- **Archer, legendary bow (user's idea):** arrows pass through enemies and keep going, so one shot can hit someone, carry on, bounce off a wall and hit someone else. The trick shot never has to end at the first body.
  - To settle when it's built: does each enemy hit add damage like a wall does, or does the arrow lose some? Does it go through a raised shield? The aiming line has to show the whole path and everyone it will hit.

## The seven days (user, 24 Dec)
- At least 7 days of work, ending in a full, complete, near-perfect game, sent live to their friends.
- **No ending, ever, and no plot line (user, 24 Dec; replaces "full plot, full storyline").** The game is infinitely replayable: you keep fighting and unlocking characters. Story is only a frame in the background that explains why everyone's there and why a door can lead to a sky island or a mine. Maybe small lore drops as characters are unlocked, and something for unlocking them all. Not too dark. Never pitch an ending.
- **The ten rounds are a stopgap** until the procedural dungeon generator. At least 25 preset themes to start with, many pixel tile sets for each, and themes mix and match.
- **Real dungeon crawling (user, 24 Dec):** not only one combat stage after another. Combat stays number one, but with some exploration, big wide open places, and huge set pieces now and then. A dungeon can be split into levels to save space. First version goes on the demo.
- Frame, signed off "for right now" (user, 24 Dec): **The Lost**. Everything that goes missing washes up in the dark past the inn: places, things, people. The inn keeps a fire lit so they can find their way in. Runts are grown adults, never children.
- Even better artwork. Gameplay dialled in.
- Clean code first, before the game gets much bigger: `CODE-PLAN.md`, `src/README.md`.
- Steam is a possibility later: the web game in a desktop wrapper, Windows first. The user needs a Steam account and pays the $100 fee. Offered: a plain Windows test version, and a frame counter in Options on dev.
- Helper agents: always ask first and say why. Jobs that would suit them once every character, enemy and room is its own file: one per dungeon, one per character's art, playtesting many teams at once, and reading the whole script for mistakes.

## The Old Mine (first walkable floor, on the demo only, 24 Dec)
- One connected floor, 90 by 60 fighting squares, laid out fresh every time: start, night shift camp, crystal cave, flooded crypt, somebody's library, a quiet nook, the shipwreck cave, and a door standing on its own.
- Aim is 70% fighting, 30% exploring. Six groups of enemies. Fights start where you stand. Lantern out to sneak, tap somebody who hasn't seen you to jump them. Five lost things with tags to find. A map of what you've seen.
- First fall: back up, weaker. Companion's second fall: they're out. Your second fall, or both down at once: start over on a new floor. Never permadeath.
- Bots lose about 1 fight in 15, mostly to the captain's crew.
- **Best graphics in the business** (user, 24 Dec: "the whole reason this game's going to sell"). Every new floor gets an art pass before the user sees it: things that move with nobody touching them, clean shapes with a light side and a dark side, light that belongs to something you can see.
- Later: companions who get lost for real and can be found again. More themes on the same layout maker.

## How a floor has to look (24 Dec, from the user going back to the first three scenes)

The user on the first mine: "Everything's muddy... low detail, not enough going on. Make the worlds look living." Coloured rays alone are "cool" but aren't the point. Every new floor is checked against this list before the user sees it:

- **Something lives there and is busy doing it.** Skeleton crew swabbing the deck and doing their washing, ghosts in the pews, a librarian still shelving, fish, frogs, penguins, crabs, mice, grass that bends when you walk through. Creatures duck out of sight when a fight starts, so nobody mistakes them for an enemy.
- **No empty ground and no empty rock.** Moss, stones, puddles, vines, roots, fossils, little front doors with a lamp on.
- **Warm against cold in every picture.** One fire, one cold light. Never one colour all over.
- **Light with a shape:** window panes, stained glass, a hole in the roof. Beams stay faint enough to see through.
- **Sharp shapes in a few flat tones**, with a light side and a dark side. No smears, no speckle.

## Asked about, not to be built until the user says so (25 Dec)

- **Ice that breaks.** Heavy hits crack a frozen lake, a lot of fire melts it, people drop in and the map changes for good. Told: feasible, medium job. Suggested you climb out soaked and frozen instead of dying, enemies avoid ice that's about to go, and some ground always stays solid.
- **Three players at once.** The user: "if we had bigger spaces, we could totally have three players. I don't know if we want to do that." An idea for the open worlds.
- **"Improve performance" in the options.** One button that drops resolution, lighting, smoke and extras together and remembers it, for people with weak phones. Most of the parts exist already. Needs trying on a real old phone.
