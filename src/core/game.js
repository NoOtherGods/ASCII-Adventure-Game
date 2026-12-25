// Everything that changes while you play and that more than one file has a say in. Read and write it as game.hero, game.round...
// Things only one file changes stay in that file.

export const game = {
  // art/paint.js
  RW: 336,
  RH: 304,
  col: null /* set later */,
  nrm: null /* set later */,
  occ: null /* set later */,
  gly: null /* set later */,
  glf: null /* set later */,
  lights: null /* set later */,
  room: null /* set later */,

  // Big maps: only the part near the screen is lit and drawn. win is that part, here is a fight that starts where you stand
  win: null,
  here: null,
  arena: null,
  roam: 0,
  look: null,

  // core/state.js
  sky: 0,
  wx: null,
  props: [],
  rolling: null,
  pan: null,
  bellRest: 0,
  // Fights shuffle where things stand, from spots that are known to work. Walking around, rooms stay as built.
  i7: 0,
  mix: false,
  taken: [],
  wxKind: 'storm',
  // State
  rich: 1,
  qual: 2,
  fr: 0,
  fresh: 1,
  beam: 1.57,
  ri: 0,
  mode: 0,
  lamp: 1,
  lampK: 1,
  cam: null,
  parts: [],
  trail: [],
  path: null,
  tipOn: true,
  dirty: false,
  gdirty: 0,
  shake: 0,
  hold: 0,
  act: null,
  arm: -1,
  sayT: 0,

  // rooms/tilemap.js
  // The world past the walls: the room's own stone and timber, carried on for ever, dim and out of reach. Never black.
  farC: null,

  // world/walk.js
  sec: 2,
  diag: '',

  // world/stuff.js
  under: null /* set later */,
  fogs: [],
  tlog: null,

  // core/sound.js
  snd: 1,
  rainK: 0,
  // A beat of slow motion for the hits that matter
  beatT: 0,
  zoom: 0,

  // fight/state.js
  fight: false,
  foe: null,
  lock: false,
  over: false,
  tick: 0,
  spell: -1,
  anims: [],
  zone: [],
  reachMe: null,
  hero: null,
  lead: null,
  round: 0,
  team: [],
  mob: [],
  mate: null,
  duo: false,
  who2: 'rook',
  fc: null,
  chainFx: null,
  dying: [],
  bones: [],
  corpses: [],
  walls: [],
  waiting: 0,
  said1: {},
  guests: [],
  todo: [],
  myTurn: true,

  // run/gear.js
  run: null,

  // heroes/heroes.js
  newE: 0,
  mine: 'mage',

  // heroes/rook.js
  links: [],
  linkA: null,
  dragging: false,
  yanks: null,

  // fight/strike.js
  // ---- striking: always works, and finishes what a spell set up ----
  walkTip: 0,
  shoveTo: null,

  // fight/doors.js
  // ---- Painted doors: whatever goes in one comes out of the other, the way that one points ----
  doors: [],
  org: null,

  // core/view.js
  scale: 3,
  baseS: 3,
  cap: 2.5,
  slow: 0,
  glide: [0, 0],
  zoomW: 1,
  zoomTo: 0,

  // art/effects.js
  // ---- Spell art: hard-edged pixels, few colors, drawn at a hand-animated pace ----
  art: [],

  // ui/targets.js
  lookT: null,

  // ui/peek.js
  // The enemy whose plan you're looking at
  peek: null,

  // ui/sweep.js
  // Opening sweep: from the far corner, a pause on the enemies, then home to you. Any tap skips it.
  intro: null,

  // fight/deal.js
  // Picks where everyone starts: somewhere you can walk to, off the edges, and never right on top of each other
  // The demo can say exactly who shows up (stageG), and hide the hints on the floor while you're only watching
  stageG: null,

  // run/loot.js
  lit0: [],

  // heroes/thief.js
  fuses: [],
  bigSh: 0,
  knowThief: 0,

  // fight/aim.js
  // Aiming a kick: hold and drag, the line shows where it goes, let go to kick
  kickO: null,
  kickA: null,
  kickSaid: '',
  aimPt: null,
  stay: 0,
  wasK: '',
  // A bow is aimed by pulling back: start anywhere, drag away from where it should go. The finger never covers the target
  // Everything you aim works the same. Finger: pull back from anywhere and let go, so nothing under your thumb matters. Mouse: point and click, or pull back too
  pull0: null,
  pullK: 0,
  mouse: false,

  // core/input.js
  aiming: false,

  // heroes/warrior.js
  tauntBy: null,

  // heroes/archer.js
  shafts: [],
  watching: null,

  // world/marks.js
  // Fights leave marks: burned floors, cracks, blood and wrecked furniture, all painted into the room and there until you leave
  decor: [],
  embers: [],
  pools: [],

  // world/rubble.js
  // ---- What's left of furniture: real pieces with a top, an edge and a shadow, not marks on the floor ----
  // A piece is a flat shape lying at an angle, tipped up at one end. rub marks its pixels: 1 burns, 2 doesn't.
  rub: null,

  // For the demo page and the bots
  rate: 1, // how fast time runs
  eyesOnly: 0, // set up a fight to look at, without starting it
  moreKegs: 0, // extra barrels
};
