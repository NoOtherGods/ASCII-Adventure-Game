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
- Real-time, with pause.
- Try two combat modes, switched by a setting: fights that keep moving, with
  attacks shown before they land, and fights that stop after every move.

**Platform and tech**
- A browser game designed for an upright phone first. Keyboard and mouse also work.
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

# Step 1 plan: is the loop fun?

**Not started. Waiting for Luke's okay.**

The pitch starts with a room and lighting. This starts with an ugly, playable
version of the loop, because lighting can't tell us whether the game is fun.

**Build**
- One home with a stash, and one dangerous area that gets riskier and more
  rewarding the deeper you go.
- Tap to move, tap a thing to see what you can do with it, and a pause button.
- Three enemies, each with a different warning sign to learn.
- Both combat modes, with a switch.
- A few items worth keeping, and injuries that last.
- Death, then instantly playing the next of three people who live at home.
- The old body's gear moves: something takes it, and you get a clue where it went.
- A plain-English line saying why you got hurt or died.

**Leave out**
- Lighting, pixel art, the full town, daily routines, relationships, story and
  sound. Plain colored letters only.

**Checks**
- Automated tests: every attack shows a warning first, nothing kills from full
  health in one hit, stashed items pass on, and carried items stay in the world.
- It runs and is readable on a phone-sized screen.

**The real test: Luke plays it for 30 minutes**
1. After dying, do you start the next life without being told to?
2. Did you ever stop and think about whether to go home or go deeper?
3. Did each death feel like your own fault?
4. Which combat mode was better?

If 1 or 2 is a no, we fix the loop before adding anything else.
