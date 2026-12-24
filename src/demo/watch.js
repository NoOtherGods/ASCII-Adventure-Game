// ---------- Watch a fight: two bots against a room full of trouble, for real, with every rule and every move ----------

import { Bot } from '../bots/bot.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { $, any, rnd, shuf } from '../core/util.js';
import { size } from '../core/view.js';
import { Demo } from './demo.js';
import { plan } from '../enemies/plan.js';
import { endFight, startFight } from '../fight/deal.js';
import { pop } from '../fight/hurt.js';
import { endTurn, switchTo } from '../fight/turn.js';
import { all, foes, pals } from '../fight/units.js';
import { CLS } from '../heroes/heroes.js';
import { rooms } from '../rooms/list.js';
import { free } from '../rooms/load.js';
import { ignite, spill } from '../world/stuff.js';

export const Watch = (() => {
  const FIGHTS = [
    [
      'Bar brawl',
      'Rook and Bram vs a full house',
      'rook',
      'warrior',
      0,
      ['bandit', 'bandit', 'bandit', 'shield', 'hound', 'hound'],
      'kegs',
    ],
    [
      'Burn the library',
      'Ember and Wren, and a lot of dry paper',
      'mage',
      'thief',
      8,
      ['bandit', 'caller', 'archer', 'lamp', 'leech', 'bandit'],
      'fire',
    ],
    [
      'Off the roof',
      'Vesper and Rook. It’s a long way down',
      'executioner',
      'rook',
      5,
      ['captain', 'bandit', 'hound', 'bandit', 'hound'],
    ],
    [
      'Arrow storm',
      'Fenn and Pim vs archers on the bridge',
      'archer',
      'painter',
      3,
      ['archer', 'archer', 'archer', 'shield', 'lamp', 'bandit'],
    ],
    [
      'Lightning on ice',
      'Ember and Juno on the frozen pond',
      'mage',
      'magnet',
      4,
      ['hound', 'hound', 'leech', 'bandit', 'bandit', 'shield'],
    ],
    [
      'Lava pit',
      'Bram and Juno vs the captain’s crew',
      'warrior',
      'magnet',
      6,
      ['captain', 'shield', 'bandit', 'bandit', 'archer'],
      'kegs',
    ],
    [
      'Grave robbers',
      'Odd and Pim, breaking up the crypt',
      'mimic',
      'painter',
      7,
      ['bandit', 'bandit', 'leech', 'caller', 'hound'],
    ],
    [
      'The ringleader',
      'Vesper and Fenn vs the boss',
      'executioner',
      'archer',
      9,
      ['boss', 'runt', 'runt', 'runt', 'runt', 'runt', 'runt'],
    ],
  ];
  const WHERE = [
    [0, 'Inn'],
    [3, 'Bridge'],
    [4, 'Pond'],
    [5, 'Roof'],
    [6, 'Forge'],
    [7, 'Crypt'],
    [8, 'Library'],
    [9, 'The Throat'],
  ];
  const VS = {
    few: ['A few', ['bandit', 'archer', 'hound']],
    gang: ['A gang', ['captain', 'bandit', 'archer', 'caller']],
    crowd: ['A crowd', ['bandit', 'bandit', 'bandit', 'shield', 'hound', 'hound', 'leech']],
    archers: ['Archers', ['archer', 'archer', 'archer', 'archer', 'shield']],
    boss: ['The boss', ['boss', 'runt', 'runt', 'runt', 'runt', 'runt', 'runt']],
  };
  const XTRA = { none: 'Tidy', kegs: 'Barrels', fire: 'On fire' };
  const NAMES = {
    climb: 'Climbs back up',
    help: 'Helps them up',
    strike: 'Strike',
    shove: 'Shove',
    walk: '',
    barrel: 'Kicks a barrel',
    brazier: 'Kicks the fire over',
    'ice armor': 'Ice Armor',
    fire: 'Fireball',
    shock: 'Shock',
    water: 'Water',
    light: 'Flash',
    frost: 'Frost',
    raise: 'Raise the dead',
    riptide: 'Riptide',
    shadow: 'Shadow',
    gust: 'Gust',
    flare: 'Flare',
    hook: 'Hook',
    throw: 'Throw',
    wallchain: 'Chain to the wall',
    link: 'Chain together',
    yank: 'Yank',
    sweep: 'Sweep',
    guard: 'Guard',
    steal: 'Steal',
    plant: 'Plants a bomb',
    swap: 'Swap places',
    payback: 'Payback',
    shield: 'Shield',
    charge: 'Charge',
    taunt: 'Taunt',
    cover: 'Cover',
    pin: 'Pin',
    recall: 'Recall arrows',
    watch: 'Keeps watch',
    hop: 'Hop',
    slam: 'Slam the doors',
    paint1: 'Paints a door',
    drop: 'Trapdoor',
    shovein: 'Through the door',
    strikethru: 'Hits through a door',
    smear: 'Smear',
    snap: 'Snap',
    mark: 'Mark',
    repel: 'Repel',
    nick: 'Nick',
    'strike!': 'Execute',
    cleave: 'Cleave',
    hatchet: 'Hatchet',
    swallow: 'Swallow',
    chair: 'Becomes a chair',
    tongue: 'Tongue',
    roll: 'Roll',
  };
  const nameMove = k =>
    NAMES[k] ??
    (k.startsWith('shoot')
      ? 'Shoots'
      : k.startsWith('use ')
        ? 'Uses the stolen ' + k.slice(4)
        : k[0].toUpperCase() + k.slice(1));
  let id = 0;
  let cfg = null;
  let done = '';
  let last = '';
  let used = {};
  let own = { a: 'rook', b: 'mage', ri: 0, vs: 'gang', x: 'none' };
  const st = { paused: 0, sp: 1, cam: 0, plans: 0, view: 'pick', chain: 0, n: 0 };
  const nap = ms => new Promise(r => setTimeout(r, ms));
  const beatFor = async (s, me1) => {
    let t = 0;
    while (id == me1 && (t < s || st.paused)) {
      await nap(50);
      if (!st.paused) t += 0.05 * st.sp;
    }
  };
  const free1 = async me1 => {
    const t0 = performance.now();
    let busy = 0;
    while (id == me1 && (game.lock || game.intro) && !game.over) {
      await nap(40);
      if (!st.paused) busy += 0.04;
      if (busy > 45) return false;
    }
    return id == me1;
  };
  const pick2 = () => {
    const l = shuf(Object.keys(CLS));
    return [l[0], l[1]];
  };
  function surprise() {
    const [a, b] = pick2();
    const w = any(WHERE);
    const v = w[0] == 9 ? 'boss' : any(['gang', 'crowd', 'archers', 'gang', 'crowd']);
    return [
      'Surprise',
      CLS[a].n + ' and ' + CLS[b].n + ' vs ' + VS[v][0].toLowerCase(),
      a,
      b,
      w[0],
      VS[v][1],
      any(['none', 'kegs', 'kegs', 'fire']),
    ];
  }
  function stop() {
    id++;
    st.paused = 0;
    game.rate = 1;
    game.eyesOnly = 0;
    document.body.classList.remove('plans');
    if (game.fight) endFight();
    $('hud').hidden = true;
    $('fight').hidden = true;
    $('ex').hidden = true;
  }
  async function go(c) {
    stop();
    cfg = c;
    const my = ++id;
    st.view = 'run';
    done = '';
    last = '';
    used = {};
    st.n = 0;
    game.rate = st.sp;
    game.eyesOnly = st.plans ? 2 : 1;
    document.body.classList.toggle('plans', !!st.plans);
    game.run = null;
    game.mine = c[2];
    game.who2 = c[3];
    game.ri = c[4];
    game.room = rooms[game.ri];
    game.stageG = c[5];
    game.moreKegs = c[6] == 'kegs' ? 5 : 0;
    try {
      startFight(1);
    } finally {
      game.stageG = null;
      game.moreKegs = 0;
    }
    for (const u of game.team) {
      u.hp = u.max = Math.round(u.max * 1.5);
      u.n = CLS[u.cls].n;
    }
    for (const e of game.mob) {
      game.foe = e;
      plan();
    }
    game.foe = game.mob[0];
    if (c[6] == 'fire') {
      const l = game.lights.filter(l => l.kick && l.on)[0];
      for (let i = 0, n = 0; i < 60 && n < 2; i++) {
        const x = rnd(40, game.RW - 40);
        const y = rnd(170, game.RH - 40);
        if (free(x, y) && !all().some(u => Math.hypot(u.x - x, u.y - y) < 44)) {
          n++;
          ignite(x, y, 0.9, 0, true);
          ignite(x + 8, y, 0.9, 0, true);
          spill(x, y, 0, 8, 14);
        }
      }
    }
    Demo.redraw();
    fitCam();
    play(my).catch(e => {
      console.error(e);
      if (id == my) done = 'That one got tangled up. Try another.';
    });
  }
  async function play(my) {
    if (!(await free1(my))) return;
    await beatFor(0.5, my);
    for (let t = 0; t < 30 && !game.over && id == my; t++) {
      st.n = t + 1;
      for (const u of game.team) {
        u.sk = 0;
        u.stuck = 0;
      }
      for (let i = 0; i < 16 && !game.over && id == my; i++) {
        const h = game.hero;
        const next = () => game.team.find(u => u != h && u.hp > 0 && u.ap > 0 && !u.sk);
        if (h.ap <= 0 || h.hp <= 0 || h.sk) {
          const q = next();
          if (!q) break;
          switchTo(q);
          await beatFor(0.25, my);
          continue;
        }
        const o = Bot.moves(h);
        // Show off: a move nobody's seen yet in this fight is worth a bit more
        for (const m of o)
          if (m[2] != 'walk' && m[0] > 0.8)
            m[0] += used[h.cls + m[2]] ? -0.12 * Math.min(4, used[h.cls + m[2]]) : 1.4;
        o.sort((a, b) => b[0] - a[0]);
        if (!o.length || o[0][0] < 0.3) {
          h.sk = 1;
          continue;
        }
        const [, f, k] = o[0];
        const ap = h.ap;
        const nm = nameMove(k);
        used[h.cls + k] = (used[h.cls + k] || 0) + 1;
        $('tip').textContent = '';
        if (nm) {
          last = CLS[h.cls].n + ': ' + nm;
          pop(h.x, h.y - 6, nm, CLS[h.cls].c || '#ffe08a', 1);
        }
        await beatFor(nm ? 0.42 : 0.12, my);
        if (id != my || game.over) return finish1(my);
        f();
        if (!(await free1(my))) {
          if (id == my) {
            st.stuck = (st.stuck || 0) + 1;
            st.why = last + ' ' + game.mob.filter(u => u.act).map(u => u.kind);
            go(cfg);
          }
          return;
        }
        await beatFor(nm ? 0.38 : 0.1, my);
        if (h.ap == ap && !game.over && game.hero == h && ++h.stuck > 3) h.sk = 1;
      }
      if (game.over || id != my) break;
      last = 'Their turn';
      $('tip').textContent = '';
      endTurn();
      if (!(await free1(my))) {
        if (id == my) {
          st.stuck = (st.stuck || 0) + 1;
          st.why = last + ' ' + game.mob.filter(u => u.act).map(u => u.kind);
          go(cfg);
        }
        return;
      }
      await beatFor(0.35, my);
    }
    finish1(my);
  }
  async function finish1(my) {
    if (id != my) return;
    done = pals().length
      ? foes().length
        ? 'Nobody won. They ran out of time.'
        : pals()
            .map(u => CLS[u.cls].n)
            .join(' and ') + (pals().length > 1 ? ' win!' : ' wins, alone.')
      : 'They lost this one.';
    last = done;
    if (st.chain) {
      await beatFor(4, my);
      if (id == my) go(surprise());
    }
  }
  // ---- Camera ----
  const whole = () => st.cam == 1;
  const fitCam = () => {
    size();
    setS();
  };
  const setS = () => {
    game.baseS = whole()
      ? Math.min(cv.width / (game.RW + 8), cv.height / (game.RH - 28))
      : Math.min(
          cv.width / (cv.width < cv.height * 1.05 ? 190 : 250),
          cv.height / (cv.width < cv.height * 1.05 ? 190 : 150),
        );
    game.scale = game.baseS * (1 + game.zoom);
  };
  function tick() {
    if (st.view != 'run') return;
    setS();
    if (st.paused) game.hold = 0.05;
    if (!game.fight) return;
    for (const g of [$('bk')]) g.hidden = true;
    if (game.intro) {
      game.pan = null;
      return;
    }
    if (whole()) {
      game.pan = [game.RW / 2, game.RH / 2 + 14];
      return;
    }
    const a = all().filter(u => u.x > 0);
    const act = game.mob.find(e => e.act && e.hp > 0);
    const h = act || (game.hero && game.hero.hp > 0 ? game.hero : pals()[0]);
    if (!h) {
      return;
    }
    const near = a
      .filter(u => u != h)
      .sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))
      .slice(0, 3);
    let x = h.x * 2.2;
    let y = (h.y - 9) * 2.2;
    let n = 2.2;
    for (const u of near)
      if (Math.hypot(u.x - h.x, u.y - h.y) < 130) {
        x += u.x * 0.5;
        y += (u.y - 9) * 0.5;
        n += 0.5;
      }
    game.pan = [x / n, y / n];
  }
  // ---- What's on the panel ----
  const chip = (k, v, n, on) =>
    `<button data-k="${k}" data-v="${v}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${n}</button>`;
  const bar = (n, h, m, c) =>
    `<i class="hb"><b style="width:${Math.max(0, (h / m) * 100)}%;background:${c}"></b><em>${n}</em></i>`;
  const status = () => {
    if (!game.fight && !done) return '';
    let say1 = $('tip').textContent;
    if (/\b(you|your|you’re)\b/i.test(say1)) say1 = '';
    return `<p class="now"><b>${last || 'Here they come'}</b><span>${say1 && say1 != last ? say1 : ''}</span></p><div class="bars">${game.team.map(u => bar(CLS[u.cls].n + ' ' + Math.max(0, u.hp), u.hp, u.max, '#c8503a')).join('')}</div><div class="bars foes">${game.mob
      .filter(u => !u.weak || u.kind == 'runt')
      .map(u => bar('', u.hp, u.max, '#b8862c'))
      .join('')}</div>`;
  };
  setInterval(() => {
    const e = document.querySelector('#wst');
    if (e) {
      const h = status();
      if (e.innerHTML != h) e.innerHTML = h;
    }
  }, 200);
  function html() {
    if (st.view == 'run')
      return `<header><button data-k="wv" data-v="pick">‹ Fights</button><h2>${cfg[0]}</h2></header><div id="wst">${status()}</div><div class="g g3">${chip('wp', 1, st.paused ? 'Play' : 'Pause', st.paused) + chip('ws', 1, 'Speed ' + st.sp + 'x') + chip('wc', 1, whole() ? 'Whole room' : 'Follow') + chip('wh', 1, 'Show plans', st.plans) + chip('wa', 1, 'Fight again') + chip('wr', 1, 'Surprise me')}</div><div class="g g2">${chip('art', game.mode ? 0 : 1, game.mode ? 'Pixels' : 'Letters') + chip('wn', 1, 'Keep them coming', st.chain)}</div>`;
    if (st.view == 'own')
      return `<header><button data-k="wv" data-v="pick">‹ Fights</button><h2>Make your own</h2></header><div class="own"><section><h3>Pick two</h3><div class="g g3">${Object.keys(
        CLS,
      )
        .map(c => chip('wo', c, CLS[c].n + '<small>' + CLS[c].role + '</small>', own.a == c || own.b == c))
        .join(
          '',
        )}</div></section><section><h3>Where</h3><div class="g g4">${WHERE.map(([i, n]) => chip('wi', i, n, own.ri == i)).join('')}</div><h3>The room is</h3><div class="g g3">${Object.entries(
        XTRA,
      )
        .map(([k, n]) => chip('wz', k, n, own.x == k))
        .join('')}</div><h3>Against</h3><div class="g g3">${Object.entries(VS)
        .map(([k, [n]]) => chip('wx', k, n, own.vs == k))
        .join('')}<button data-k="wg" data-v="own" class="start">Fight!</button></div></section></div>`;
    return `<header><button data-k="tab" data-v="home">‹ Back</button><h2>Watch a fight</h2></header><nav class="fights">${FIGHTS.map((f, i) => `<button data-k="wg" data-v="${i}"><b>${f[0]}</b><span>${f[1]}</span></button>`).join('')}<button data-k="wg" data-v="any"><b>Surprise me</b><span>Anyone, anywhere</span></button><button data-k="wv" data-v="own"><b>Make your own</b><span>Pick two, a room and the enemy</span></button></nav>`;
  }
  function tap(k, v) {
    if (k == 'wv') {
      stop();
      st.view = v;
      Demo.stage();
    } else if (k == 'wg') {
      go(
        v == 'any'
          ? surprise()
          : v == 'own'
            ? ['Your fight', '', own.a, own.b, +own.ri, VS[own.vs][1], own.x]
            : FIGHTS[v],
      );
      return;
    } else if (k == 'wo') {
      if (own.a == v || own.b == v) return;
      own.a = own.b;
      own.b = v;
    } else if (k == 'wi') own.ri = +v;
    else if (k == 'wx') own.vs = v;
    else if (k == 'wz') own.x = v;
    else if (k == 'wp') st.paused = st.paused ? 0 : 1;
    else if (k == 'ws') {
      st.sp = st.sp == 1 ? 2 : st.sp == 2 ? 3 : 1;
      game.rate = st.sp;
    } else if (k == 'wc') {
      st.cam = st.cam ? 0 : 1;
      fitCam();
    } else if (k == 'wh') {
      st.plans = st.plans ? 0 : 1;
      game.eyesOnly = st.plans ? 2 : 1;
      document.body.classList.toggle('plans', !!st.plans);
    } else if (k == 'wa') {
      go(cfg);
      return;
    } else if (k == 'wr') {
      go(surprise());
      return;
    } else if (k == 'wn') {
      st.chain = st.chain ? 0 : 1;
      if (st.chain && done) {
        go(surprise());
        return;
      }
    }
    Demo.redraw();
  }
  const CSS = `.demo:not(.plans) .int{display:none!important}#dm small{display:block;font-size:11px;opacity:.75;line-height:1.1}
#dm.pick{position:fixed;inset:0;height:auto!important;max-height:none!important;width:auto!important;border:0!important;background:rgba(12,8,10,.8);padding:calc(10px + env(safe-area-inset-top,0px)) calc(12px + var(--r)) calc(10px + env(safe-area-inset-bottom,0px)) calc(12px + var(--l))!important;z-index:9;display:flex;flex-direction:column;align-items:center}
#dm.pick>*{width:min(100%,760px)}#dm nav.fights{gap:7px;margin:auto 0;grid-template-columns:repeat(auto-fit,minmax(min(44%,220px),1fr))}#dm nav.fights button{padding:7px 10px}#dm nav.fights b{font-size:16px}#dm nav.fights span{font-size:12px;margin-top:2px}
#dm .own{margin:auto 0;display:grid;gap:4px 18px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}#dm h3{margin:6px 0 5px;font-size:14px;font-weight:400;color:#ffb27a}#dm .start{background:#8a2f18;border-color:#ff8a4a;color:#fff2d8;font-weight:600}
#wst{min-height:104px}#dm .now{display:block;min-height:52px;margin:7px 0 5px;color:var(--ink)}#dm .now b{display:block;color:#ffd27a;font-weight:600;font-size:15px}#dm .now span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px;line-height:1.25;color:var(--dim)}
.bars{display:flex;gap:4px;margin-bottom:4px}.hb{position:relative;flex:1;height:18px;background:#2a1c1c;border:1px solid #000;font-style:normal;overflow:hidden}.hb b{display:block;height:100%;transition:width .25s}.hb em{position:absolute;inset:0;padding-left:5px;font:12px/18px ui-monospace,Menlo,Consolas,monospace;color:#fff;text-shadow:0 1px 1px #000}.foes .hb{height:7px}`;
  return {
    boss() {
      go(FIGHTS[7]);
    },
    html,
    tap,
    tick,
    stop,
    fitCam,
    go,
    st,
    CSS,
    FIGHTS,
    used: () => used,
    get done() {
      return done;
    },
    get last() {
      return last;
    },
    open() {
      st.view = 'pick';
    },
    surprise,
  };
})();
