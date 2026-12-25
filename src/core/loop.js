// One frame after another

import { Blaze } from '../art/blaze.js';
import { bodyPass } from '../art/bodies.js';
import { hand, overlay } from '../art/flames.js';
import { CW, GC, GR, H, LAN, W } from '../art/paint.js';
import { SHH, spr } from '../art/sprites.js';
import { SHOW } from './flags.js';
import { game } from './game.js';
import { A1, A2, B1, B2, CE, FL, FSc, GB, RD, T, U, VO, bind, cv, draw, gl, use } from './gpu.js';
import { moment } from './hooks.js';
import { drag, keys } from './input.js';
import { read1 } from './keep.js';
import { ambience, beatAt } from './sound.js';
import { calm, ct, me } from './state.js';
import { $, N, rnd } from './util.js';
import { aimZoom, farthest, fitTo, plain, setZoom, size } from './view.js';
import { Enter } from '../enemies/entrance.js';
import { aimSlide } from '../fight/aim.js';
import { fightStep } from '../fight/clock.js';
import { seenAt, who } from '../fight/units.js';
import { rooms } from '../rooms/list.js';
import { free, load, ui } from '../rooms/load.js';
import { cursed } from '../run/loot.js';
import { foeLights, row } from '../ui/board.js';
import { Desk } from '../ui/desktop.js';
import { fadeCorners, place, seeBodies } from '../ui/labels.js';
import { Title } from '../ui/menu.js';
import { shaky } from '../ui/options.js';
import { sweepAt } from '../ui/sweep.js';
import { marks } from '../ui/tags.js';
import { flash, fx, fxLights, say } from '../world/stuff.js';
import { face } from '../world/walk.js';

// Flames, sparks and dust, drawn small then lit by the GPU
// Sized for a small room. A big map only gets a sheet that covers the screen, and it moves along with you
export const oc = document.createElement('canvas');
oc.width = 480;
oc.height = 320;
export const ox = oc.getContext('2d', { willReadFrequently: true });
const mask = document.createElement('canvas');
mask.width = 64;
mask.height = SHH;
export const reskin = () => {
  const x = mask.getContext('2d');
  const d = x.createImageData(64, SHH);
  d.data.set(spr);
  x.putImageData(d, 0, 0);
};

// Loop
let step = 0;
function move(dt) {
  if (game.fight) return;
  let x = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
  let y = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
  if (x || y) {
    game.path = null;
    game.pan = null;
  }
  let far = 1e9;
  while (game.path) {
    const [a, b] = game.path[0];
    x = a - me.x;
    y = b - me.y;
    far = Math.hypot(x, y);
    if (far > 0.5) break;
    game.path.shift();
    x = y = 0;
    far = 1e9;
    if (!game.path.length) game.path = null;
  }
  const l = Math.hypot(x, y);
  if (l < 0.1) {
    me.f = 0;
    me.w = 0;
    game.diag = '';
    return;
  }
  x /= l;
  y /= l;
  const v = Math.min(far, (game.roam ? 96 : 64) * dt);
  const dg =
    !game.path && Math.abs(Math.abs(x) - Math.abs(y)) < 0.02 ? Math.sign(x) + ',' + Math.sign(y) : '';
  if (dg && dg != game.diag) {
    const X = Math.floor(me.x) + 0.5;
    const Y = Math.floor(me.y) + 0.5;
    if (free(X, Y)) {
      me.x = X;
      me.y = Y;
    }
  }
  game.diag = dg;
  face(x, y);
  let mv = false;
  if (game.path || free(me.x + x * v, me.y + y * v)) {
    me.x += x * v;
    me.y += y * v;
    mv = true;
  } else {
    if (free(me.x + x * v, me.y)) {
      me.x += x * v;
      mv = Math.abs(x) > 0.05;
    }
    if (free(me.x, me.y + y * v)) {
      me.y += y * v;
      mv = mv || Math.abs(y) > 0.05;
    }
  }
  if (!mv) {
    game.path = null;
    me.f = 0;
    return;
  }
  me.w += dt * 8;
  me.f = [0, 1, 0, 2][(me.w | 0) % 4];
  if (game.tipOn && me.w > 14) {
    game.tipOn = false;
    $('tip').textContent = '';
  }
  const q = game.trail[game.trail.length - 1];
  if (!q || Math.hypot(q[0] - me.x, q[1] - me.y) > 3) game.trail.push([me.x, me.y]);
  step += dt;
  if (step > 0.28) {
    step = 0;
    if (game.nrm[((me.y | 0) * W + (me.x | 0)) * 4 + 3] > 150)
      game.parts.push({ x: me.x, y: me.y, vx: 0, vy: 0, a: 0, l: 0.9, r: 1 });
  }
}
function follow(dt, t) {
  const d = Math.hypot(me.x - ct.x, me.y - ct.y);
  ct.mv = game.trail.length && (d > 24 || (ct.mv && d > 17));
  if (!ct.mv) {
    ct.f = 2 + (Math.sin(t * 1.3) > 0.4 ? 1 : 0);
    return;
  }
  const [a, b] = game.trail[0];
  const x = a - ct.x;
  const y = b - ct.y;
  const l = Math.hypot(x, y);
  if (l < 2) {
    game.trail.shift();
    return;
  }
  const v = Math.min(l, (d > 50 ? 92 : 62) * (game.roam ? 1.6 : 1) * dt);
  ct.x += (x / l) * v;
  ct.y += (y / l) * v;
  if (Math.abs(x) > l * 0.35) ct.flip = x < 0 ? 1 : 0;
  ct.w += dt * 9;
  ct.f = (ct.w | 0) % 2;
}
const reaches = l => {
  const q = game.win;
  return (
    !q ||
    Math.hypot(l.x - Math.max(q[0], Math.min(q[2], l.x)), l.y - Math.max(q[1], Math.min(q[3], l.y))) < l.r
  );
};
// Only so many lights fit at once. On a big map the ones by the screen count
const nearLights = () => {
  const [x, y] = [(game.win[0] + game.win[2]) / 2, (game.win[1] + game.win[3]) / 2];
  const d = l => Math.max(0, Math.hypot(l.x - x, l.y - y) - l.r * 0.6);
  game.lights.sort((a, b) => d(a) - d(b));
};
function frameWin() {
  const vw = cv.width / game.scale;
  const vh = cv.height / game.scale;
  // The moving sheet is as big as the view needs, with room to spare so it isn't remade all the time
  const need = [Math.min(W, vw + 60), Math.min(H, vh + 60)];
  if (oc.width < need[0] || oc.height < need[1] || (oc.width > need[0] * 2.2 && oc.height > need[1] * 2.2)) {
    oc.width = Math.min(W, Math.ceil(need[0] * 1.5)) & ~1;
    oc.height = Math.min(H, Math.ceil(need[1] * 1.5)) & ~1;
  }
  const [x, y] = game.cam || [me.x - vw / 2, me.y - vh / 2];
  const fit = (v, n, o, all1) => {
    const a = Math.max(0, Math.min(all1 - o, (v + n / 2 - o / 2) | 0)) & ~1;
    return [a, Math.max(a, (v - 26) & ~1), Math.min(a + o, Math.ceil(v + n + 26))];
  };
  const X = fit(x, vw, oc.width, W);
  const Y = fit(y, vh, oc.height, H);
  game.win = [X[1], Y[1], X[2], Y[2], X[0], Y[0]];
}
const lp = new Float32Array(96);
const lc = new Float32Array(96);
let last = 0;
const eachFrame = moment('eachFrame', () => {}); // the demo page hangs its own work here
function frame(now) {
  const t = now / 1000;
  let dt = Math.min(0.05, t - last || 0.016) * game.rate;
  last = t;
  eachFrame();
  if (game.hold > 0) {
    game.hold -= dt;
    requestAnimationFrame(frame);
    return;
  }
  if (Title.on) {
    ambience(dt, t);
    Title.frame(t, dt);
    requestAnimationFrame(frame);
    return;
  }
  // a wide look round costs more to draw, and that's no reason to turn the lights down for good
  if (game.scale > plain() * 0.8) game.slow = game.slow * 0.97 + dt * 0.03;
  if (game.slow > 0.03 && t > 6) {
    if (game.cap > 1.5) {
      game.cap = Math.max(1.5, game.cap - 0.5);
      game.slow = 0;
      size();
    } else if (game.rich && game.qual > 0) {
      game.qual--;
      game.slow = 0;
    } else if (game.rich && game.slow > 0.042) {
      game.rich = 0;
      game.slow = 0;
      ui();
      say('Lighting switched to simple to keep things smooth.');
    }
  }
  ambience(dt, t);
  {
    const on = game.beatT > 0;
    // your own zoom: glide to where the button sent it, and never further out than there is to see
    if (game.zoomTo) {
      const z = game.zoomW + (game.zoomTo - game.zoomW) * (1 - Math.exp(-dt * 7));
      const near1 = Math.abs(z - game.zoomTo) < 0.004;
      setZoom(near1 ? game.zoomTo : z);
      if (near1) game.zoomTo = 0;
    } else if (game.zoomW < 1 && game.zoomW < farthest()) setZoom(farthest());
    game.zoom +=
      ((Enter.on ? Enter.z : on && calm == 1 ? 0.32 : aimZoom() || (game.look ? game.look.z : 0)) -
        game.zoom) *
      (1 - Math.exp(-dt * (on ? 16 : game.kickO ? 10 : 5)));
    if (Math.abs(game.zoom) < 0.002 && !on) game.zoom = 0;
    game.scale = game.baseS * (1 + game.zoom);
    if (on) {
      game.beatT -= dt;
      dt *= game.beatT > 0.2 ? 0.14 : 0.14 + 0.86 * (1 - Math.max(0, game.beatT) / 0.2);
    }
  }
  aimSlide(dt);
  move(dt);
  fightStep(dt);
  if (!fx(dt)) follow(dt, t);
  game.lampK += ((game.lamp ? 1 : 0) - game.lampK) * Math.min(1, dt * 7);
  const h = hand();
  let n = 0;
  const add = (x, y, z, r, c, i, s) => {
    if (n >= 24) return;
    lp.set([x, y, z, r], n * 4);
    lc.set([c[0] * i, c[1] * i, c[2] * i, s], n * 4);
    n++;
  };
  add(
    me.x + h[0],
    me.y + 1,
    9,
    game.run && cursed(me, 'dim').length ? 62 : 118,
    LAN,
    game.lampK * (0.95 + 0.06 * calm * Math.sin(t * 9)) * (Enter.on ? 0.3 + 0.7 * (1 - Enter.dark) : 1),
    3,
  );
  if (game.win) nearLights();
  for (const l of game.lights) {
    l.k += ((l.on ? (l.low ? 0.3 : 1) * Enter.dim(l) : 0) - l.k) * Math.min(1, dt * (l.on ? 4 : 8));
    if (!l.fall) {
      l.px = l.x;
      l.py = l.y;
    }
    let f = 1;
    let jx = 0;
    let jy = 0;
    const q = l.s;
    if (l.type == 'fire') {
      f = 1 + calm * (0.36 * (N(t * 7, q) - 0.5) + 0.3 * (N(t * 15, q + 5) - 0.5));
      jx = (N(t * 6, q + 9) - 0.5) * 5 * calm;
      jy = (N(t * 6, q + 3) - 0.5) * 3 * calm;
    } else if (l.type == 'candle')
      f = 1 + calm * (0.3 * (N(t * 8, q) - 0.5) + (N(t * 1.3, q + 4) > 0.82 ? -0.22 * N(t * 22, q) : 0));
    else if (l.fall) {
    } else if (l.type == 'swing') {
      l.px = l.x + Math.sin(t * 1.25 + q) * l.amp * calm;
      l.py = l.y + Math.cos(t * 0.9 + q) * l.amp * 0.35 * calm;
      jx = l.px - l.x;
      jy = l.py - l.y;
      f = 1 + 0.1 * calm * (N(t * 6, q) - 0.5);
    } else if (l.type == 'steady') {
      f = 0.85 + 0.18 * Math.sin(t * 1.1 + q);
      if (l.near) f *= 1 + 1.3 * Math.max(0, 1 - Math.hypot(me.x - l.x, me.y - l.y) / 46);
    }
    if (l.k > 0.01 && reaches(l))
      add(l.x + jx, l.y + jy, l.z, l.r, l.c, l.i * f * l.k, l.type == 'fire' ? 6 : 3);
  }
  if (game.fight) foeLights(add, t);
  fxLights(add, t);
  seeBodies();
  if (game.fight) {
    place();
    fadeCorners();
  }
  const es = [
    me,
    ct,
    ...(game.fight ? [] : game.guests),
    ...(game.mate ? [game.mate] : []),
    ...game.dying,
    ...game.bones,
    ...game.mob,
  ].slice(0, 16);
  const boxes = bodyPass(es, dt, t);
  if (W > 480) frameWin();
  overlay(t, dt);
  Blaze.step(dt, t, es);
  const vw = cv.width / game.scale;
  const vh = cv.height / game.scale;
  const sw = game.intro && sweepAt(dt);
  let to =
    sw ||
    (game.look && game.look.at) ||
    game.pan ||
    (game.beatT > 0 && beatAt && calm == 1 ? beatAt : Desk.view(seenAt(), vw, vh));
  if (!sw && !(game.look && game.look.at) && game.scale < plain() * 0.97)
    to = [fitTo(to[0], vw, game.RW), fitTo(to[1], vh, game.RH)];
  const held = drag && drag.m;
  if (!game.cam || held || !game.fc || sw) game.glide = [0, 0];
  else {
    if (Math.hypot(to[0] - game.fc[0], to[1] - game.fc[1]) > 9)
      game.glide = [game.glide[0] + game.fc[0] - to[0], game.glide[1] + game.fc[1] - to[1]];
    const k = Math.exp(-dt * 8);
    game.glide = [game.glide[0] * k, game.glide[1] * k];
  }
  game.fc = [...to];
  $('bk').hidden = !game.pan || held;
  if (game.pan) $('bk').textContent = 'Back to ' + (who() == me ? 'you' : who().n);
  const ax = to[0] + game.glide[0] - vw / 2;
  const ay = to[1] + game.glide[1] - vh / 2;
  game.cam = [ax, ay];
  const sx = Math.round(rnd(-1, 1) * game.shake * calm * shaky * 0.6);
  const sy = Math.round(rnd(-1, 1) * game.shake * calm * shaky * 0.6);
  const com = () => {
    gl.uniform1i(U('uEn'), es.length);
    gl.uniform4fv(
      U('uEnt'),
      es.flatMap(u => [Math.floor(u.x), Math.floor(u.y), u.f, u == ct ? 3 : row(u)]),
    );
    gl.uniform4fv(U('uBox'), boxes);
    gl.uniform1f(U('uRound'), SHOW.round ? 1 : 0);
    gl.uniform1f(U('uFill'), SHOW.fill ? (game.fight ? 0.42 : 0.34) : 0);
    gl.uniform1f(U('uT'), t % 1000);
    gl.uniform1i(U('uMode'), game.mode);
    gl.uniform1fv(
      U('uDrop'),
      es.map(u => u.drop || 0),
    );
    gl.uniform1f(U('uSky'), game.sky);
    gl.uniform4f(U('uFs'), SHOW.fire, SHOW.smoke, SHOW.shim, Blaze.on);
    gl.uniform2f(U('uCam2'), game.cam[0], game.cam[1]);
    gl.uniform2f(U('uR'), game.RW, game.RH);
    gl.uniform1f(U('uRich'), game.rich);
    gl.uniform1f(U('uFx'), game.room.fx || 1);
    gl.uniform1f(U('uFr'), game.fr % 61);
    gl.uniform1f(U('uRain'), game.room.out && !game.room.small ? 1 : 0);
    gl.uniform2f(U('uBeam'), Math.cos(game.beam), Math.sin(game.beam));
  };
  const ls = () => {
    gl.uniform4fv(U('uLp'), lp);
    gl.uniform4fv(U('uLc'), lc);
    gl.uniform1i(U('uN'), n);
    gl.uniform3fv(
      U('uMoon'),
      game.room.moon.map(v => v * (1 + game.sky * 5)),
    );
    gl.uniform2fv(U('uMd'), game.room.md);
  };
  {
    let d = (game.sec * Math.PI) / 4 - game.beam;
    d -= Math.round(d / 6.2832) * 6.2832;
    game.beam += d * Math.min(1, dt * 9);
  }
  game.fr++;
  const a = game.fr & 1;
  const b = 1 - a;
  const jolt = game.fresh ? 1 : game.sky > 0.15 || flash.length ? 0.45 : 0;
  if (game.rich) {
    use('rad');
    bind({ ...T, uLight: FL.t });
    com();
    draw(RD.b, game.RW >> 1, game.RH >> 1, 2);
    use('gi');
    bind({ ...T, uRad: RD.t, uGi: GB[b].t });
    com();
    gl.uniform1i(U('uRays'), [4, 6, 9][game.qual]);
    gl.uniform1f(U('uMix'), Math.max(jolt, [0.09, 0.1, 0.12][game.qual]));
    draw(GB[a].b, game.RW >> 1, game.RH >> 1, 2);
  }
  use('light');
  bind({ ...T, uGi: GB[a].t });
  com();
  ls();
  gl.uniform3fv(U('uAmb'), Enter.on ? game.room.amb.map(v => v * (1 - 0.6 * Enter.dark)) : game.room.amb);
  draw(FL.b, game.RW, game.RH, 1);
  if (game.rich) {
    use('vol');
    bind({ ...T, uVol: VO[b].t });
    com();
    ls();
    const fg = new Float32Array(24);
    let k = 0;
    for (const f of game.fogs) if (k < 3) fg.set([f.x, f.y, 3.2, f.r], k++ * 4);
    for (const l of game.lights)
      if (l.type == 'fire' && l.k > 0.3 && k < 6) fg.set([l.x, l.y - 10, 0.7, 20], k++ * 4);
    gl.uniform4fv(U('uFg'), fg);
    gl.uniform3fv(U('uFog'), game.room.fog);
    gl.uniform1i(U('uZ'), [2, 2, 3][game.qual]);
    gl.uniform1f(U('uMix'), Math.max(jolt, 0.24));
    draw(VO[a].b, game.RW >> 1, game.RH >> 1, 2);
  }
  game.fresh = 0;
  use('scene');
  bind({ ...T, uLight: FL.t, uVol: VO[a].t });
  com();
  ls();
  gl.uniform3fv(U('uFog'), game.room.fog);
  draw(FSc.b, game.RW, game.RH, 1);
  use('blur');
  const bl = (s, d, x, y, th) => {
    bind({ uSrc: s.t });
    gl.uniform2f(U('uOut'), d.w, d.h);
    gl.uniform2f(U('uDir'), x, y);
    gl.uniform1f(U('uTh'), th);
    draw(d.b, d.w, d.h, W / d.w);
  };
  bl(FSc, A1, 1.5, 0, 0.45);
  bl(A1, B1, 0, 1, 0);
  bl(B1, A2, 2, 0, 0);
  bl(A2, B2, 0, 1.6, 0);
  if (game.rich && game.mode) {
    use('cell');
    bind({ ...T, uScene: FSc.t, uCell: CE[b].t });
    com();
    draw(CE[a].b, GC, GR, CW);
  }
  use('final');
  bind({ ...T, uCell: CE[a].t, uScene: FSc.t, uB1: B1.t, uB2: B2.t });
  com();
  gl.uniform2f(
    U('uCam'),
    Math.round((game.cam[0] + sx) * game.scale) / game.scale,
    Math.round((game.cam[1] + sy) * game.scale) / game.scale,
  );
  gl.uniform1f(U('uS'), game.scale);
  gl.uniform1f(U('uVw'), cv.width);
  gl.uniform3fv(U('uTone'), game.room.amb);
  marks(t);
  gl.uniform1fv(
    U('uMk'),
    es.map(u =>
      !game.fight || u == ct || u.x < 0 || u.dying
        ? 0
        : u.bad
          ? (u == game.foe && !game.duo) || u.act
            ? 0.95 + 0.3 * Math.sin(t * 6)
            : 0.9
          : u == game.hero && !game.lock && !game.over
            ? 7.05 + 0.2 * Math.sin(t * 4)
            : 6.75,
    ),
  );
  gl.uniform1f(U('uVh'), cv.height);
  draw(null, cv.width, cv.height);
  requestAnimationFrame(frame);
}
export const boot = d => {
  game.mode = d && d.mode ? 1 : 0;
  game.rich = d && d.rich === 0 ? 0 : 1;
  game.lamp = d && d.lamp === 0 ? 0 : 1;
  load(d && rooms[d.ri] ? d.ri : 0, d && d.pos);
  if (!d) {
    const o = read1('opts');
    if (o) {
      game.mode = o.mode ? 1 : 0;
      game.rich = o.rich ? 1 : 0;
      if (!o.snd) $('snd').click();
      ui();
    }
    Title.open();
  }
  requestAnimationFrame(frame);
};
