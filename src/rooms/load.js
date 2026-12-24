// Loading a room and getting it to the screen

import { CH, CW, GC, GR, H, W, WB } from '../art/paint.js';
import { game } from '../core/game.js';
import { T, gl, put, putPart } from '../core/gpu.js';
import { ct, me } from '../core/state.js';
import { $ } from '../core/util.js';
import { size } from '../core/view.js';
import { addKegs, endFight } from '../fight/deal.js';
import { base } from './kit.js';
import { rooms } from './list.js';
import { farShot } from './tilemap.js';
import { seatGuests } from '../run/guests.js';
import { Title } from '../ui/menu.js';
import { Alive } from '../world/alive.js';
import { marksReset } from '../world/marks.js';
import { gap0, hide, resetFx } from '../world/stuff.js';

export const free = (x, y) => {
  for (const [a, b] of [
    [-4, -2],
    [4, -2],
    [-4, 1],
    [4, 1],
    [0, 1],
  ]) {
    const X = (x + a) | 0;
    const Y = (y + b) | 0;
    if (
      X < 0 ||
      Y < WB + 2 ||
      X >= game.RW ||
      Y >= game.RH - (game.room.w ? 4 : 13) ||
      game.occ[Y * W + X] > 2 ||
      gap0(Y * W + X)
    )
      return false;
  }
  return true;
};
export const upload = () => {
  if (game.win) {
    putPart(T.uCol, W, 1, game.col);
    putPart(T.uNrm, W, 1, game.nrm);
    putPart(T.uOcc, W, 1, game.occ, gl.RED);
    return;
  }
  put(T.uCol, W, H, game.col);
  put(T.uNrm, W, H, game.nrm);
  put(T.uOcc, W, H, game.occ, gl.R8, gl.RED);
  // A big map's moving pictures are sent a piece at a time, so there has to be somewhere for them to land
  if (W > 480) put(T.uOv, W, H, null);
};
const tally = new Uint8Array(1024);
const cells = new Uint8Array(GC * GR * 4);
export function glyphs() {
  const [x0, y0, x1, y1] = game.win || [0, 0, W, H];
  for (let y = (y0 / CH) | 0; y < Math.min(GR, y1 / CH); y++)
    for (let x = (x0 / CW) | 0; x < Math.min(GC, x1 / CW); x++) {
      let b = 0;
      let bi = 0;
      const q0 = y * CH * W + x * CW;
      for (let v = 0; v < CH; v++)
        for (let u = 0; u < CW; u++) {
          const q = q0 + v * W + u;
          const k = game.gly[q] + game.glf[q] * 256;
          const n = ++tally[k];
          if (n > b) {
            b = n;
            bi = k;
          }
        }
      for (let v = 0; v < CH; v++)
        for (let u = 0; u < CW; u++) {
          const q = q0 + v * W + u;
          tally[game.gly[q] + game.glf[q] * 256] = 0;
        }
      const c = (y * GC + x) * 4;
      cells[c] = bi & 255;
      cells[c + 1] = bi >> 8;
    }
  put(T.uGly, GC, GR, cells);
}
export function load(i, pos, mx) {
  if (Title.on) Title.close();
  game.win = game.arena = game.look = null;
  game.mix = !!mx;
  game.taken = [];
  game.wxKind = 'storm';
  game.fresh = 1;
  game.sky = 0;
  game.ri = i;
  game.room = rooms[i];
  game.RW = game.room.w || 336;
  game.RH = game.room.h || 304;
  game.props = [];
  game.rolling = null;
  game.wx = null;
  game.pan = null;
  game.bellRest = 0;
  base();
  game.farC = null;
  game.room.make();
  Alive.dress(i);
  if (game.moreKegs) addKegs();
  if (!game.farC) farShot();
  put(T.uFar, W, H, game.farC);
  game.under = [game.col.slice(), game.nrm.slice(), game.gly.slice(), game.glf.slice()];
  resetFx();
  marksReset();
  upload();
  glyphs();
  [me.x, me.y] = pos || game.room.start;
  while (!free(me.x, me.y) && me.y < game.RH - 20) me.y++;
  ct.x = me.x - 14;
  ct.y = me.y + 2;
  if (!free(ct.x, ct.y)) {
    ct.x = me.x;
    ct.y = me.y;
  }
  game.trail = [];
  game.parts = [];
  game.art = [];
  game.path = null;
  game.cam = game.fc = null;
  game.act = null;
  game.arm = -1;
  hide();
  endFight();
  $('ttl').textContent = game.ri ? game.room.name : 'Firelight';
  game.guests = game.ri ? [] : seatGuests();
  $('go').disabled = $('go1').disabled = !game.room.fight;
  size();
  ui();
}
export const ui = () => {
  [0, 1, 2, 3].forEach(i => $('r' + i).setAttribute('aria-pressed', i == game.ri));
  [0, 1].forEach(i => $('s' + i).setAttribute('aria-pressed', i == game.mode));
  [0, 1].forEach(i => $('t' + i).setAttribute('aria-pressed', i == game.arm));
  $('lan').setAttribute('aria-pressed', !!game.lamp);
  $('rch').setAttribute('aria-pressed', !!game.rich);
  $('all').setAttribute(
    'aria-pressed',
    game.lights.some(l => l.on && l.type != 'steady'),
  );
};
