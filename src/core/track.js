// Fights get written down and sent off, so playtests can be read later

import { game } from './game.js';
import { around } from './hooks.js';
import { keep1, read1 } from './keep.js';
import { $ } from './util.js';
import { pals } from '../fight/units.js';
import { CLS } from '../heroes/heroes.js';
import { known } from '../run/known.js';

// Fights get written down and sent off, so playtests can be read later. Just a random code per device, and a nickname if they gave one. Players can turn it off in Options
export const Track = (() => {
  const HERE =
    location.hostname == 'firelight-rooms.pages.dev'
      ? 'main'
      : location.hostname == 'next.firelight-rooms.pages.dev'
        ? 'next'
        : /^night\.firelight-rooms\.pages\.dev$/.test(location.hostname)
          ? 'dev'
          : location.protocol == 'file:'
            ? 'file'
            : '';
  let rec = null;
  let btn = '';
  let tag = null;
  const who1 = u => (u.cls ? CLS[u.cls].n : u.n || u.kind);
  const sec = () => Math.round((Date.now() - rec.t0) / 100) / 10;
  const on = () => !!HERE && (read1('share') ?? 1) != 0;
  const code = () => {
    let c = read1('pcode');
    if (!c) {
      c = Math.random().toString(36).slice(2, 8);
      keep1('pcode', c);
    }
    return c;
  };
  const hps = () => [...game.team, ...game.mob].map(u => [who1(u), Math.max(0, u.hp), u.max]);
  const log = (k, t) => {
    if (rec && rec.log.length < 420)
      rec.log.push([sec(), game.round, k, typeof t == 'string' ? t.slice(0, 110) : t]);
  };
  function begin() {
    if (!on()) return;
    const t = tag && tag();
    rec = {
      v: 1,
      from: HERE,
      player: code(),
      name: read1('nick') || '',
      id: t ? t.id : game.run && game.run.seed ? 'run' + game.run.seed : '',
      kind: t ? 'test' : game.run ? 'run' : 'practice',
      n: t ? t.n : game.run ? game.run.n : 0,
      t0: Date.now(),
      at: new Date().toISOString(),
      who: game.team.map(u => u.cls),
      room: game.room.name,
      foes: game.mob.map(u => u.kind),
      start: hps(),
      known: known().length,
      solo: game.run && game.run.solo ? 1 : 0,
      screen: innerWidth + 'x' + innerHeight,
      used: {},
      log: [],
    };
    btn = '';
  }
  function finish(r) {
    if (!rec) return;
    const d = rec;
    d.result = r;
    d.secs = Math.round(sec());
    d.turns = game.round;
    d.end = hps();
    rec = null;
    delete d.t0;
    if (r == 'closed' && navigator.sendBeacon && navigator.sendBeacon('play', JSON.stringify(d))) return;
    const q = read1('tq') || [];
    q.push(d);
    keep1('tq', q.slice(-12));
    send();
  }
  let busy = false;
  let told = () => {};
  async function send() {
    if (busy || !HERE) return;
    busy = true;
    try {
      let q;
      while ((q = read1('tq') || []).length) {
        const r = await fetch('play', { method: 'POST', body: JSON.stringify(q[0]) });
        if (!r.ok && r.status != 413) break;
        keep1('tq', (read1('tq') || []).slice(1));
      }
    } catch {}
    busy = false;
    told(1);
  }
  if (HERE) {
    game.tlog = log;
    around('startFight', next => (...a) => {
      if (rec) finish('left');
      next(...a);
      if (game.fight) begin();
    });
    around('endFight', next => () => {
      if (rec && game.fight) finish('left');
      next();
    });
    around('doAct', next => async (f, n = 1) => {
      const h = game.hero;
      const b4 = !(game.lock || game.over || h.ap < n) && rec ? hps() : null;
      const w = btn;
      const r = await next(f, n);
      if (b4 && rec) {
        btn = '';
        const k = w || 'tap';
        const o = (rec.used[who1(h)] = rec.used[who1(h)] || {});
        o[k] = (o[k] || 0) + 1;
        const now = hps();
        const d = [];
        b4.forEach(([n1, v], i) => {
          const q = now[i];
          if (q && q[1] != v) d.push(n1 + ' ' + (q[1] - v));
        });
        log('do', who1(h) + ': ' + k + (d.length ? ' (' + d.join(', ') + ')' : ''));
      }
      return r;
    });
    around('endTurn', next => async () => {
      if (rec && !game.lock && !game.over) {
        log(
          'end',
          'left ' +
            pals()
              .map(u => who1(u) + ' ' + u.ap)
              .join(', '),
        );
        log(
          'hp',
          hps()
            .filter(q => q[1] > 0)
            .map(q => q[0] + ' ' + q[1])
            .join(', '),
        );
      }
      const r = await next();
      if (rec && !game.over)
        log(
          'turn',
          'yours again: ' +
            pals()
              .map(u => who1(u) + ' ' + u.hp)
              .join(', '),
        );
      return r;
    });
    $('fight').addEventListener(
      'click',
      e => {
        const b = e.target.closest('button');
        if (!b || !rec || b.id == 'end' || b.id == 'quit') return;
        btn = ((b.firstChild && b.firstChild.textContent) || b.textContent).trim().slice(0, 24);
        log('press', btn);
      },
      true,
    );
    addEventListener('pagehide', () => {
      if (rec && !game.over) finish('closed');
    });
    addEventListener('online', send);
    setTimeout(send, 3000);
  }
  const p = document.createElement('p');
  p.id = 'tnote';
  p.style.cssText =
    'margin:2px 0 0;font-size:12px;line-height:1.25;max-width:250px;color:#e6d8c2;background:#130e1ec8;padding:5px 8px;box-sizing:border-box';
  p.textContent =
    'Fights are saved to help improve the game, with your nickname if you give one. You can turn it off in Options.';
  p.hidden = !on();
  if (HERE) $('tmain').append(p);
  return {
    over() {
      if (rec) finish(pals().length ? 'won' : 'lost');
    },
    finish,
    on,
    flip() {
      const v = on() ? 0 : 1;
      keep1('share', v);
      if (!v) {
        rec = null;
        keep1('tq', []);
      }
      p.hidden = !v;
    },
    set tag(f) {
      tag = f;
    },
    set told(f) {
      told = f;
    },
    as(t) {
      btn = t;
    },
    get waiting() {
      return (read1('tq') || []).length;
    },
    get rec() {
      return rec;
    },
    HERE,
  };
})();
