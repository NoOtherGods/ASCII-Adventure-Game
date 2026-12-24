// Who's who: sizes, clothes, weapons

import { Rig } from './rig.js';
import { me } from '../core/state.js';

// Looks: who's who. Sizes first, then what makes each of them themselves.
export const LOOK = {};
(() => {
  const {
    mat,
    skin,
    glow,
    cap,
    ball,
    egg,
    tri,
    quad,
    dot3,
    capC,
    ribbon,
    cloth,
    rope,
    onHead,
    legs,
    arms,
    face,
    hairCap,
    add,
    lerp,
    nrm3,
    cl,
    ACTS,
  } = Rig;
  const t = Rig.time;
  const SKIN = {
    pale: skin('#f0cfb8'),
    warm: skin('#eab48c'),
    tan: skin('#c78c62'),
    brown: skin('#a06a48'),
    ash: skin('#d6c2b2'),
  };
  const EYE = mat('#1c1420');
  const IRON = mat('#8d97a8', { hi: 0.6 });
  const STEEL = mat('#b9c4d4', { hi: 0.7 });
  const DARKIRON = mat('#4c505f');
  const GOLD = mat('#d9a441', { hi: 0.6 });
  const WOOD = mat('#7b5030');
  const LEATHER = mat('#6d4830');
  const BOOT = mat('#3f2c2a');
  const BLACK = mat('#2b2632');
  const ROPE = mat('#c9b48a');
  const at = (a, b, k) => lerp(a, b, k);
  const ext = (h, w, k) =>
    add(
      h,
      w.map(v => v * k),
    );
  // A round body: hips to chest
  const torso = (J, m, rt, rb, o = {}) => {
    const S = J.S;
    const c = Math.cos(J.q.tw);
    const s = Math.sin(J.q.tw);
    const w = S.sh * (o.w || 0.62);
    for (const k of [1, -1])
      cap(add(J.ch, [-s * w * k, c * w * k, -rt * 0.7]), add(J.pel, [0, S.hip * 0.5 * k, 0.4]), rt, rb, m);
  };
  // Skirt of a coat: panels from the belt to a hem that swings with the legs
  const skirt = (J, m, len, wide, o = {}) => {
    const n = o.n || 10;
    const r0 = o.r || J.S.hip + 1.7;
    const z = J.pel[2] + (o.up || 1);
    const h = z - len;
    const st = (J.fR[0] - J.fL[0]) * 0.28;
    const ring = (r, zz, k) =>
      Array.from({ length: n + 1 }, (q, i) => {
        const a = (i / n) * 6.283;
        const c = Math.cos(a);
        const s = Math.sin(a);
        return [
          J.pel[0] + c * r * 0.82 + k * (st * (s > 0 ? 1 : -1) * 0.8 - (o.back || 0) * Math.max(0, -c)),
          J.pel[1] + s * r,
          Math.max(0.5, zz + (o.rag ? ((i * 5) % 3) * o.rag * k : 0)),
        ];
      });
    const a = ring(r0, z, 0);
    const b = ring(r0 + wide, h, 1);
    for (let i = 0; i < n; i++) {
      const mid = ((i + 0.5) / n) * 6.283;
      if (o.open && Math.abs(Math.atan2(Math.sin(mid), Math.cos(mid))) < o.open) continue;
      quad(a[i], a[i + 1], b[i + 1], b[i], o.alt && i % 2 ? o.alt : m, i & 1 && !o.alt ? 1 : 0);
    }
  };
  const belt = (J, m, k) => {
    const S = J.S;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      ball(
        [J.pel[0] + Math.cos(a) * (S.hip + 0.9), J.pel[1] + Math.sin(a) * (S.hip + 1.7), J.pel[2] + 1.4],
        0.7,
        m,
      );
    }
    if (k) ball([J.pel[0] + S.hip + 1.5, J.pel[1], J.pel[2] + 1.4], 0.75, k);
  };
  const wrap = (J, m, r = 1.25, rr) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283;
      ball(
        add(J.ch, [
          Math.cos(a) * (rr || J.S.hr * 0.72),
          Math.sin(a) * (rr || J.S.hr * 0.8),
          0.75 + Math.sin(a * 2) * 0.25,
        ]),
        r,
        m,
      );
    }
  };
  const shoulders = (J, n, out = 1) =>
    Array.from({ length: n }, (q, i) => {
      const k = (i / (n - 1)) * 2 - 1;
      const s = Math.sin(J.q.tw);
      const c = Math.cos(J.q.tw);
      const w = J.S.sh * out * k;
      const b = -1.7 + 0.9 * Math.abs(k) * 1.2;
      return add(J.ch, [-s * w + b * c, c * w + b * s, 0.3]);
    });
  const blade = (h, w, l, m, r = 0.62, edge) => {
    cap(ext(h, w, 1.4), ext(h, w, l), r + 0.25, r * 0.8, m);
    if (edge) cap(ext(h, w, 2), ext(h, w, l), 0.4, 0.4, edge);
  };
  const spike = (J, f, s, z, df, ds, dz, r, m) =>
    cap(onHead(J, f, s, z), onHead(J, f + df, s + ds, z + dz), r, 0.45, m);
  const fist = (J, m, r = 1.1) => {
    ball(J.hR, r, m);
    ball(J.hL, r, m);
  };
  const HOT = {
    fire: '#ff8a3a',
    water: '#5cc0ff',
    frost: '#c8f2ff',
    bolt: '#a8b4ff',
    light: '#fff2b0',
    dark: '#a070ff',
    shock: '#a8b4ff',
  };
  const veins = {};

  // Ember: gaunt, good-looking and up to no good. Big coat off one shoulder, hair in the eyes, something glowing under the skin.
  {
    const COAT = mat('#33454c');
    const LIN = mat('#5e2a3a');
    const SHIRT = mat('#c9bfb4');
    const PANT = mat('#2c2834');
    const HAIR = mat('#2e1f26', { hi: 0.22 });
    const SK = skin('#f4d8c6');
    const SCARF = mat('#c23a34');
    const BAG = mat('#a77f86');
    LOOK.mage = {
      leg: 10.5,
      tor: 7.6,
      sh: 2.7,
      hip: 1.7,
      hr: 3,
      neck: 3.4,
      arm: 9.6,
      poke: 0.5,
      act: 'cast',
      st: {
        lean: 0.17,
        nod: 0.2,
        sway: 0.05,
        pose: b => ({
          rf: 2.6,
          rs: 4.6,
          rz: -4.6,
          lf: 1.6,
          ls: -3.4,
          lz: -7.4,
          wf: 0.12,
          ws: 0.1,
          wz: 1,
          af: 1.2,
          bf: -0.9,
        }),
      },
      draw(J, R, u) {
        const V = glow(R.col || HOT.fire);
        const lit = R.act ? 1 : 0.45 + 0.4 * Math.sin(t() * 2.3);
        legs(J, PANT, BOOT, 1.15, 0.9);
        torso(J, SHIRT, 2.05, 1.7, { w: 0.35 });
        cap(add(J.ch, [1.7, -0.2, -1]), add(J.ch, [1.9, 0.1, -3.4]), 0.7, 0.5, SK);
        // the coat: on properly on the right, slipped to the elbow on the left
        cap(add(J.ch, [-0.9, 1.2, -0.6]), add(J.pel, [-0.7, 1, 0]), 2.5, 2.3, COAT);
        cap(add(J.ch, [-1.5, -1.6, -2.6]), add(J.pel, [-0.7, -1, 0]), 2, 2.2, COAT);
        skirt(J, COAT, 8.2, 1.6, { r: 3.1, open: 0.75, rag: 0.5, back: 0.8 });
        cap(add(J.ch, [1.4, 1.5, -0.4]), add(J.pel, [1.9, 1.2, -1]), 0.75, 0.8, LIN);
        cap(J.R, J.eR, 1.7, 1.5, COAT);
        cap(J.eR, at(J.eR, J.hR, 0.7), 1.55, 1.75, COAT);
        cap(J.L, J.eL, 1.15, 1, SK);
        cap(at(J.L, J.eL, 0.62), at(J.eL, J.hL, 0.35), 1.75, 1.9, COAT);
        cap(J.eL, J.hL, 1, 0.8, SK);
        fist(J, SK, 0.95);
        if (lit > 0.35)
          for (const k of [0.45, 0.7, 0.95]) dot3(add(at(J.eL, J.hL, k), [0.4, 0, 0.3]), V, 2, 1.6);
        if (R.act) for (const h of [J.hL, J.hR]) dot3(add(h, [0.6, 0, 0.8]), V, 2, 3);
        cap(add(J.ch, [0.2, 0, 0.4]), J.hd, 1.05, 1, SK);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.283;
          ball(add(J.ch, [Math.cos(a) * 1.9, Math.sin(a) * 2, 0.5]), 0.85, SCARF);
        }
        ribbon(
          rope(R, 's', 6, 1.7, [add(J.ch, [-1.6, 0.8, 0.5])], { back: 0.8, wind: 9 }),
          0.95,
          0.65,
          SCARF,
        );
        face(J, SK, EYE, { bags: BAG, long: 1.12, ez: 0.15 });
        dot3(onHead(J, 2.9, 0, -1.7), BAG, 1, 1.2);
        hairCap(J, HAIR, { r: 1.12, back: 0.55 });
        const w = Math.sin(t() * 2 + R.id) * 0.3;
        for (const [f, s, z, a, b, c] of [
          [1.7, 1.3, 2.3, 1, 1.5, -1.5],
          [1.9, -0.6, 2.4, 1, -1.1, -0.9],
          [1.3, -1.8, 2, 0.9, -1, -2.6],
          [-1, 2.3, 1.4, -0.5, 1.3, -2.3],
          [-1, -2.3, 1.4, -0.5, -1.3, -2.3],
          [-2.2, 0, 1.6, -1.6, w, -2],
          [0, 0.8, 3, -0.5, 1, 1.3],
          [0.4, -0.9, 3, 0.7, -1, 1],
        ])
          spike(J, f, s, z, a, b, c, 1.05, HAIR);
        const h = J.hR;
        const w2 = J.w;
        const top = ext(h, w2, 9.5);
        const mid = ext(h, w2, 3.5);
        cap(ext(h, w2, -10.5), mid, 0.62, 0.66, WOOD);
        cap(mid, add(ext(h, w2, 7), [0.7, 0.5, 0]), 0.66, 0.6, WOOD);
        cap(add(ext(h, w2, 7), [0.7, 0.5, 0]), top, 0.6, 0.55, WOOD);
        cap(top, add(top, [1.6, 0, -0.7]), 0.55, 0.5, WOOD);
        ball(add(top, [1.6, 0, -2.3]), 0.95, V);
      },
    };
  }

  // Rook: enormous, and wearing more chain than shirt
  {
    const HAIR = mat('#2c2229');
    const VEST = mat('#5a4030');
    const SK = SKIN.tan;
    const PANT = mat('#3b3946');
    const SCARF = mat('#3b9a58');
    LOOK.rook = {
      leg: 9.6,
      tor: 9.6,
      sh: 5.7,
      hip: 2.9,
      hr: 3.2,
      neck: 3.4,
      arm: 11.5,
      poke: 1.1,
      act: 'toss',
      st: { lean: 0.15, wide: 1, pose: b => ({ rf: 2.2, rs: 7.8, rz: -8.8, lf: 2.4, ls: -7.6, lz: -8.6 }) },
      draw(J, R) {
        const S0 = J.S.tor;
        legs(J, PANT, BOOT, 2.1, 1.7);
        torso(J, VEST, 4.1, 3.1, { w: 0.5 });
        egg(add(J.ch, [1, 0, -2]), 4.9, 3.7, SK);
        cap(add(J.ch, [1.2, 2.9, -0.6]), add(J.pel, [1.7, 1.9, 0]), 1.7, 1.7, VEST);
        cap(add(J.ch, [1.2, -2.9, -0.6]), add(J.pel, [1.7, -1.9, 0]), 1.7, 1.7, VEST);
        for (const k of [1, -1]) ball(add(J.ch, [-0.1, k * 4.7, -0.6]), 2.7, SK);
        arms(J, SK, SK, SK, 2.05, 1.75, 1.75);
        belt(J, LEATHER, GOLD);
        const lk = (p, i) => ball(p, i & 1 ? 0.8 : 1.05, i & 1 ? DARKIRON : STEEL);
        for (const d of [1, -1])
          for (let i = 0; i < 20; i++) {
            const k = i / 20;
            const a = k * 6.283;
            const z = J.ch[2] - 3.4 + Math.sin(a) * d * 3.6;
            lk(
              [
                (J.ch[0] * (z - J.pel[2])) / S0 + 1 + Math.cos(a) * (5.1 - (J.ch[2] - z) * 0.12),
                Math.sin(a) * 5.9 * (1 - Math.max(0, J.ch[2] - 3 - z) * 0.05),
                z,
              ],
              i,
            );
          }
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * 6.283;
          lk([1 + Math.cos(a) * 4.5, Math.sin(a) * 4.9, J.pel[2] + 1.1], i);
        }
        for (let i = 0; i < 9; i++) {
          const k = i / 9;
          const p = at(J.eR, J.hR, k * 0.9);
          const a = i * 2.1;
          ball(add(p, [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0]), 0.8, i & 1 ? DARKIRON : STEEL);
        }
        wrap(J, SCARF, 1.35, 2.6);
        face(J, SK, EYE, { ez: 0.3 });
        hairCap(J, HAIR, { r: 1.05 });
        for (const s of [-1.9, -0.7, 0.7, 1.9])
          spike(J, 1.7, s, -2.1, 0.7, s * 0.1, -1.3 - (1.9 - Math.abs(s)) * 0.5, 1.05, HAIR);
        const l = rope(R, 'h', 6, 1.65, [add(J.pel, [-0.3, 4.3, 1.4])], { wind: 2, damp: 0.94 });
        for (let i = 1; i < l.length; i++) capC(l[i - 1], l[i], 0.62, 0.62, i & 1 ? STEEL : DARKIRON);
        const e = l[5];
        capC(e, [e[0], e[1] + 2, e[2] + 1], 0.7, 0.7, STEEL);
        capC([e[0], e[1] + 2, e[2] + 1], [e[0] + 2, e[1] + 2.6, e[2] + 1], 0.7, 0.6, STEEL);
        capC([e[0] + 2, e[1] + 2.6, e[2] + 1], [e[0] + 2.4, e[1] + 0.8, e[2] + 1], 0.6, 0.5, STEEL);
      },
    };
  }

  // Wren: small, low and fast, with a scarf that arrives a second later
  {
    const HAIR = mat('#ddd3bf');
    const SUIT = mat('#3d3b52');
    const SK = SKIN.warm;
    const PINK = mat('#e0408c', { hi: 0.45 });
    const DK = mat('#28253a');
    LOOK.thief = {
      leg: 8.4,
      tor: 6,
      sh: 2.5,
      hip: 1.6,
      hr: 2.95,
      neck: 3,
      arm: 7.8,
      poke: 0.9,
      dash: 1.6,
      act: 'stab',
      st: {
        lean: 0.34,
        crouch: 0.2,
        wide: 1.1,
        nod: -0.15,
        pose: b => ({ rf: 2.6, rs: 3.8, rz: -3.6, lf: 1.4, ls: -4, lz: -4.4, wf: 1, ws: 0.2, wz: -0.25 }),
      },
      draw(J, R) {
        legs(J, DK, DK, 1.3, 1.05);
        torso(J, SUIT, 2.15, 1.75, { w: 0.4 });
        belt(J, LEATHER, GOLD);
        arms(J, SUIT, DK, SK, 1.1, 0.95, 0.95);
        const n = [-1.5, 0, 0.7];
        ribbon(
          rope(R, 'a', 15, 2, [add(J.ch, [-1.6, 0.9, 0.6])], { back: 1.5, wind: 15, g: -150, damp: 0.93 }),
          1.5,
          0.8,
          PINK,
        );
        ribbon(
          rope(R, 'b', 10, 1.9, [add(J.ch, [-1.6, -0.9, 0.6])], { back: 1.5, wind: 13, g: -170, damp: 0.93 }),
          1.3,
          0.7,
          PINK,
        );
        face(J, SK, EYE, { ez: 0.35 });
        egg(add(J.hd, [J.hc * 0.35, J.hs * 0.35, -1.35]), 2.95, 1.75, PINK);
        wrap(J, PINK, 1.35, 2);
        hairCap(J, HAIR, { r: 1.12, back: 0.4 });
        for (const [f, s, z, a, b, c] of [
          [2, 1.2, 1.9, 1, 1, -1.1],
          [2.1, -0.7, 2.1, 1.1, -1.2, -1],
          [-1.8, 1.4, 1.8, -1.7, 0.8, 0.1],
          [-1.9, -1.2, 1.3, -1.8, -0.5, -0.6],
          [-0.4, 0.3, 2.9, -1.5, 0.2, 1.1],
        ])
          spike(J, f, s, z, a, b, c, 1, HAIR);
        blade(J.hR, J.w, 5.6, STEEL, 0.5);
        ball(ext(J.hR, J.w, 1.2), 0.8, GOLD);
        blade(J.hL, nrm3([0.9, -0.2, -0.3]), 4.4, STEEL, 0.5);
      },
    };
  }

  // Bram: used to be somebody. Gray beard, one eye, beautiful armor that's had a hard thirty years.
  {
    const ARM = mat('#96a0b2', { hi: 0.6 });
    const HAIR = mat('#a9a4a0');
    const CAPE = mat('#a32c30');
    const UN = mat('#4a3a44');
    const SK = SKIN.warm;
    const SCAR = mat('#b0686a');
    const RIM = mat('#c9973a', { hi: 0.55 });
    const SHF = mat('#7b8496', { hi: 0.45 });
    LOOK.warrior = {
      leg: 9.4,
      tor: 8.2,
      sh: 4.4,
      hip: 2.3,
      hr: 3,
      neck: 2.9,
      arm: 9.2,
      act: 'slash',
      keepL: 1,
      st: {
        lean: 0.06,
        wide: 0.8,
        pose: b => ({ rf: 2.6, rs: 6, rz: -6, lf: 4.4, ls: -4.2, lz: -4, wf: 0.75, ws: 0.15, wz: 0.8 }),
      },
      draw(J, R, u) {
        legs(J, UN, ARM, 1.7, 1.7);
        for (const [k, f] of [
          [J.kR, J.fR],
          [J.kL, J.fL],
        ]) {
          ball(k, 1.65, ARM);
          cap(at(k, f, 0.3), add(f, [0, 0, 1]), 1.55, 1.35, ARM);
        }
        torso(J, ARM, 3.2, 2.4, { w: 0.55 });
        egg(add(J.ch, [0.9, 0, -2]), 3.7, 3, ARM);
        skirt(J, ARM, 3.4, 0.7, { r: 3.6, alt: UN });
        belt(J, LEATHER, RIM);
        for (const z of [-0.4, -1.5, -2.7]) dot3(add(J.ch, [4.1, 0, z]), RIM, 2, 1.5);
        cloth(
          rope(R, 'c', 8, 2.05, shoulders(J, 5, 0.95), {
            clear: 3.4,
            top: 18,
            w: 1.9,
            flare: 0.7,
            back: 0.7,
            wind: 7,
          }),
          CAPE,
          3,
        );
        arms(J, ARM, ARM, LEATHER, 1.65, 1.45, 1.25);
        for (const k of [1, -1]) {
          const s = k > 0 ? J.R : J.L;
          ball(add(s, [0, k * 0.5, 0.4]), 2.45, ARM);
          cap(add(s, [1.4, k * 1.5, -0.9]), add(s, [-1.4, k * 1.5, -0.9]), 0.7, 0.7, RIM);
        }
        wrap(J, CAPE, 1.2, 2.4);
        face(J, SK, EYE, { wink: -1, ez: 0.35 });
        dot3(onHead(J, 2.65, -1.3, 0.4), SCAR, 2, 1.5);
        dot3(onHead(J, 2.55, -1.35, 1.3), SCAR, 2, 1.5);
        dot3(onHead(J, 2.6, -1.25, -0.5), SCAR, 2, 1.5);
        hairCap(J, HAIR, { r: 1.06, back: 0.5 });
        for (const s of [-1.7, -0.8, 0, 0.8, 1.7])
          spike(J, 1.7, s, -1.9, 0.7, s * 0.05, -2.1 - (1.7 - Math.abs(s)) * 0.75, 1.05, HAIR);
        // shield on the left arm: round, dented, still gold at the rim
        const h = J.hL;
        const c = add(h, [1.5, -0.3, 0.3]);
        const f = nrm3([1, -0.42, 0.05]);
        const s = nrm3([0.42, 1, 0]);
        const v = (a, r) => add(c, [s[0] * Math.cos(a) * r, s[1] * Math.cos(a) * r, Math.sin(a) * r * 1.12]);
        const n = 12;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283;
          const b = ((i + 1) / n) * 6.283;
          tri(
            add(
              c,
              f.map(q => q * 1.5),
            ),
            v(a, 4.7),
            v(b, 4.7),
            SHF,
          );
          cap(v(a, 4.8), v(b, 4.8), 0.75, 0.75, RIM);
        }
        ball(
          add(
            c,
            f.map(q => q * 1.4),
          ),
          1.3,
          RIM,
        );
        for (const [a, r] of [
          [1, 2.8],
          [2.6, 3.3],
          [4.4, 2.6],
        ])
          dot3(
            add(
              v(a, r),
              f.map(q => q * 0.6),
            ),
            u.bank || u.stored ? glow('#ffc25a') : DARKIRON,
            1,
            1.4,
          );
        blade(J.hR, J.w, 10.5, STEEL, 0.7, mat('#eef4ff'));
        const x = nrm3([-J.w[2], 0, J.w[0]]);
        const g = ext(J.hR, J.w, 1.3);
        cap(ext(g, x, -1.9), ext(g, x, 1.9), 0.7, 0.7, RIM);
        ball(ext(J.hR, J.w, -1.4), 0.8, RIM);
      },
    };
  }

  // Fenn: a hood, a lot of leaves, and a bow taller than the person holding it
  {
    const HOOD = mat('#2f5b3c');
    const LEAF = [mat('#3b7044'), mat('#2a5038'), mat('#5c7a38'), mat('#7d7434')];
    const UN = mat('#7a6a4c');
    const SK = SKIN.brown;
    const SHADE = mat('#1d2620');
    const EY = glow('#c8ffb0');
    const BOW = mat('#a8703c');
    const STR = mat('#e8e0cc');
    const FLE = mat('#5cce96');
    LOOK.archer = {
      leg: 10.4,
      tor: 7.4,
      sh: 2.9,
      hip: 1.7,
      hr: 2.8,
      neck: 3.2,
      arm: 9.4,
      poke: 0.4,
      act: 'shoot',
      keepL: 1,
      st: {
        lean: 0.12,
        nod: 0.12,
        pose: b => ({ rf: 0.6, rs: 3.9, rz: -7.4, lf: 3.6, ls: -4, lz: -3.4, af: -0.8, bf: 1.2 }),
      },
      draw(J, R, u) {
        legs(J, UN, BOOT, 1.2, 1);
        torso(J, UN, 2.3, 1.8, { w: 0.4 });
        belt(J, LEATHER);
        arms(J, LEAF[1], LEATHER, SK, 1.2, 1.05, 0.95);
        cap(add(J.ch, [-2.4, 1.6, 1.6]), add(J.pel, [-2.6, -0.8, 1.5]), 1.15, 1.1, LEATHER);
        for (let i = 0; i < Math.min(3, u.shafts ?? 3); i++)
          cap(add(J.ch, [-2.4, 1.9 - i * 0.8, 2]), add(J.ch, [-2.5, 2.5 - i * 0.9, 4.4]), 0.45, 0.6, FLE);
        const g = rope(R, 'c', 8, 2.15, shoulders(J, 6, 1.12), {
          clear: 2.7,
          top: 18,
          w: 1.45,
          flare: 0.8,
          back: 0.55,
          wind: 7,
        });
        cloth(g, HOOD, 2);
        for (let j = 0; j < 6; j++)
          for (let i = 1; i < 8; i++) {
            const p = g[j][i];
            const k = (j * 5 + i * 3) % 4;
            const d = Math.sin(t() * 3 + j + i) * 0.3;
            if ((j + i) % 2 || i > 5)
              capC(
                [p[0], p[1], p[2] + 0.8],
                [p[0] + (((i * 7 + j) % 3) - 1) * 0.9 + d, p[1] + 1.7, p[2] + 0.8],
                0.95,
                0.5,
                LEAF[k],
              );
          }
        for (const k of [1, -1])
          for (let i = 0; i < 3; i++) {
            const s = k > 0 ? J.R : J.L;
            cap(
              add(s, [1.1 - i, k * 0.4, 1]),
              add(s, [1.5 - i * 1.3, k * 1.9, -1.3]),
              1.2,
              0.5,
              LEAF[(i + (k > 0 ? 1 : 3)) % 4],
            );
          }
        egg(J.hd, 2.6, 2.8, SK);
        egg(add(J.hd, [J.hc * 0.55, J.hs * 0.55, 0.5]), 2.35, 2.1, SHADE);
        for (const s of [1, -1]) dot3(onHead(J, 2.6, s * 1.05, 0.1), EY, 2, 1.7);
        ball(onHead(J, -0.9, 0, 0.9), 3.35, HOOD);
        cap(onHead(J, -1.4, 0, 1.6), onHead(J, -4.4, 0, 1.2), 2.5, 0.6, HOOD);
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * 3.7 - 0.28;
          ball(onHead(J, 1.25, Math.cos(a) * 2.95, Math.sin(a) * 2.85 + 0.35), 0.95, HOOD);
        }
        wrap(J, LEAF[2], 1, 2.2);
        // the bow
        const h = J.hL;
        const dr = J.q.draw || 0;
        const o = dr > 0.1 ? nrm3([0.25, 0, 1]) : nrm3([0.35, -0.1, 1]);
        const bk = nrm3([-1, 0, 0.3]);
        const q = k =>
          add(
            ext(h, o, k * 12.5),
            bk.map(v => v * (k * k * 3.6 + dr * k * k * 1.4)),
          );
        for (let i = -5; i < 5; i++)
          cap(
            q(i / 5),
            q((i + 1) / 5),
            0.85 - (0.35 * Math.abs(i + 0.5)) / 5,
            0.85 - (0.35 * Math.abs(i + 0.5)) / 5,
            BOW,
          );
        const nk = dr > 0.1 ? J.hR : at(q(-1), q(1), 0.5);
        cap(q(-1), nk, 0.3, 0.3, STR);
        cap(nk, q(1), 0.3, 0.3, STR);
        if (dr > 0.1) {
          cap(nk, add(h, [1.6, 0, 0]), 0.4, 0.4, STR);
          dot3(add(h, [2.4, 0, 0]), STEEL, 3, 1);
        }
      },
    };
  }

  // Pim: an artist who's leaning on a door that isn't there. Parts of them are somewhere else.
  {
    const HAIR = mat('#e2703a', { hi: 0.45 });
    const SM = mat('#ece4d4');
    const PANT = mat('#3d3a62');
    const SK = SKIN.pale;
    const PK = mat('#ff5cb4');
    const TL = mat('#3fd8cc');
    const NAVY = mat('#4c4680');
    // Whatever shows through: a sky with stars drifting past, lit from inside
    const VOID = {
      g: 1,
      t: [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      fn: (x, y) => {
        const s = t();
        const a = Math.sin(x * 0.31 + s * 0.7) + Math.sin(y * 0.27 - s * 0.5 + x * 0.1);
        const h = Math.sin(x * 12.99 + ((y + s * 2) | 0) * 78.2) * 43758.5;
        return h - Math.floor(h) > 0.95
          ? [235, 255, 250]
          : a > 0.75
            ? [150, 60, 190]
            : a > -0.35
              ? [52, 34, 132]
              : [20, 58, 128];
      },
    };
    LOOK.painter = {
      leg: 9.8,
      tor: 7.4,
      sh: 2.9,
      hip: 1.8,
      hr: 3,
      neck: 3.1,
      arm: 9.2,
      act: 'slash',
      st: {
        lean: 0.03,
        nod: -0.08,
        sway: 0.06,
        pose: b => ({ rf: 3.2, rs: 4.2, rz: -3.6, lf: 0.4, ls: -4, lz: -7, wf: 0.5, ws: 0.5, wz: 0.8 }),
      },
      draw(J, R) {
        const b = Math.sin(t() * 1.9) * 0.35;
        legs(J, PANT, BOOT, 1.25, 1.05);
        torso(J, SM, 2.5, 2.2, { w: 0.42 });
        skirt(J, SM, 6, 2, { r: 2.9, open: 0.3, n: 12 });
        for (const [f, s, z, m] of [
          [2.6, 1.3, -3, PK],
          [2.8, -0.7, -5, TL],
          [2.4, 1.7, -6.4, TL],
          [2.9, 0.2, -7.6, PK],
          [-2.6, 1, -4, PK],
          [-2.4, -1.3, -6, TL],
        ])
          dot3(add(J.ch, [f, s, z]), m, 2, 1.6);
        cap(J.R, J.eR, 1.75, 1.65, SM);
        cap(J.eR, at(J.eR, J.hR, 0.55), 1.6, 1.8, SM);
        cap(J.eR, J.hR, 0.95, 0.85, SK);
        ball(J.hR, 1, SK);
        // left arm: gone from the shoulder to the wrist, except it isn't
        cap(J.L, J.eL, 1.5, 1.35, VOID);
        cap(J.eL, at(J.eL, J.hL, 0.8), 1.35, 1.2, VOID);
        ball(add(J.L, [0, 0.5, 0.2]), 1.5, SM);
        ball(J.hL, 1, SK);
        for (let i = 0; i < 3; i++) {
          const a = t() * 1.1 + i * 2.1;
          ball(
            add(J.eL, [Math.cos(a) * 2.6, -1.6 + Math.sin(a) * 1.2, b * 4 + i * 1.4 - 1]),
            0.62,
            i & 1 ? SM : PK,
          );
        }
        egg(add(J.pel, [1.7, 1.2, 3.2]), 1.3, 1.7, VOID);
        wrap(J, NAVY, 1.15, 2.1);
        face(J, SK, EYE, { ez: 0.1 });
        ball(onHead(J, -1.9, 1.9, 0.9), 2.1, VOID);
        hairCap(J, HAIR, { r: 1.08, back: 0.3 });
        for (const [f, s, z, a, b2, c] of [
          [1.7, -1.6, 1.9, 1.1, -1.3, 0.7],
          [2, 0.4, 2.3, 1.2, 0.5, 0.9],
          [0, -2.2, 1.8, -0.2, -2, 1.1],
          [-0.4, 0.3, 2.9, -0.3, 0.5, 2.1],
          [-1.9, -1.2, 1.7, -1.9, -0.9, 1],
          [-2, 0.8, 0.8, -2, 0.4, 0.3],
        ])
          spike(J, f, s, z, a, b2, c, 1.2, HAIR);
        spike(J, 0.2, 2.4, 1.5, 0.2, 1.7, 1.1, 1.25, VOID);
        const h = J.hR;
        const w = J.w;
        cap(ext(h, w, -5), ext(h, w, 6), 0.6, 0.6, WOOD);
        cap(ext(h, w, 6), ext(h, w, 7.4), 0.95, 0.95, GOLD);
        cap(
          ext(h, w, 7.6),
          ext(h, w, 9.6),
          1.35,
          0.95,
          Math.sin(t() * 0.8) > 0 ? glow('#ff6ec0') : glow('#4ae6da'),
        );
      },
    };
  }

  // Juno: nothing metal near them stays put, and neither does the hair
  {
    const HAIR = mat('#dfe6f2', { hi: 0.7 });
    const COAT = mat('#40548c');
    const LIN = mat('#28335c');
    const SK = SKIN.brown;
    const RED = mat('#d8403c');
    const BLU = mat('#3c86e0');
    const RG = glow('#ff6a58');
    const BG = glow('#5cb4ff');
    const PANT = mat('#343850');
    const COP = mat('#c47a4a', { hi: 0.6 });
    LOOK.magnet = {
      leg: 9.8,
      tor: 7.4,
      sh: 3,
      hip: 1.8,
      hr: 2.95,
      neck: 3.1,
      arm: 9.2,
      act: 'cast',
      st: {
        lean: 0,
        sway: 0.03,
        pose: b => ({
          rf: 2.6,
          rs: 5.6,
          rz: -3.4 + b * 0.6,
          lf: 2.6,
          ls: -5.6,
          lz: -3.4 - b * 0.6,
          hop: 0.5 + b * 0.4,
        }),
      },
      draw(J, R) {
        const s = t();
        const on = R.act ? 1 : 0;
        legs(J, PANT, BOOT, 1.25, 1.1);
        torso(J, COAT, 2.5, 2, { w: 0.45 });
        skirt(J, COAT, 7, 2.4 + 0.5 * Math.sin(s * 2), { r: 3, open: 0.5, alt: LIN });
        cap(add(J.ch, [2.3, 0.8, -0.5]), add(J.pel, [2.4, 0.8, 1]), 0.55, 0.55, COP);
        cap(add(J.ch, [2.3, -0.8, -0.5]), add(J.pel, [2.4, -0.8, 1]), 0.55, 0.55, COP);
        belt(J, LEATHER, STEEL);
        cap(J.R, J.eR, 1.45, 1.3, COAT);
        cap(J.L, J.eL, 1.45, 1.3, COAT);
        cap(J.eR, J.hR, 1.45, 1.25, RED);
        cap(J.eL, J.hL, 1.45, 1.25, BLU);
        ball(J.hR, 1.35, RED);
        ball(J.hL, 1.35, BLU);
        dot3(add(J.hR, [1, 0, 0.4]), RG, 2, 2);
        dot3(add(J.hL, [1, 0, 0.4]), BG, 2, 2);
        wrap(J, mat('#c23a40'), 1.15, 2.1);
        face(J, SK, EYE, { ez: 0.1 });
        hairCap(J, HAIR, { r: 1.04 });
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4;
          const r = (i / 13) * 2.7;
          const w = Math.sin(s * 2.4 + i * 1.7) * 0.5;
          const f = Math.cos(a) * r;
          const q = Math.sin(a) * r;
          spike(
            J,
            f - 0.4,
            q,
            2.2 - r * 0.4,
            f * 0.5 + w * 0.4,
            q * 0.6 + w,
            3.9 - r * 0.7 + on * 1.2 + Math.sin(s * 3 + i) * 0.4,
            1.05,
            HAIR,
          );
        }
        // what circles: nails, coins, a spoon, a key
        const n = 7;
        const sp = on ? 5 : 1.15;
        for (let i = 0; i < n; i++) {
          const a = s * sp + (i / n) * 6.283;
          const r = 7.2 + Math.sin(s * 1.3 + i * 2) * 0.8;
          const z = J.pel[2] + 4 + Math.sin(s * 1.7 + i * 1.9) * 3.6;
          const p = [Math.cos(a) * r, Math.sin(a) * r, z];
          const b = s * 2.2 + i;
          const d = nrm3([Math.cos(b), Math.sin(b), 0.7]);
          if (i % 3 == 0) cap(p, ext(p, d, 2.4), 0.5, 0.5, STEEL);
          else if (i % 3 == 1) ball(p, 1, GOLD);
          else {
            cap(p, ext(p, d, 2.2), 0.45, 0.45, IRON);
            ball(ext(p, d, 2.6), 0.85, STEEL);
          }
        }
      },
    };
  }

  // Vesper: the headsman, off shift. Enormous, tired, terribly polite.
  {
    const HOOD = mat('#2a2530');
    const SK = SKIN.ash;
    const AP = mat('#b39a78');
    const ST = mat('#6b2a2c');
    const UN = mat('#4f4660');
    const PANT = mat('#37323f');
    const EY = mat('#f0eee6');
    const HAFT = mat('#6a4a34');
    const APR = {
      ...AP,
      fn: (x, y, k, m, c) => {
        const h = Math.sin((x + 3) * 1.7) * Math.sin((y + 1) * 1.3) + Math.sin(x * 0.9 + y * 0.6);
        return h > 1.1 ? ST.t[k] : c;
      },
    };
    LOOK.executioner = {
      leg: 9.8,
      tor: 9.6,
      sh: 4.9,
      hip: 2.8,
      hr: 3.1,
      neck: 2.8,
      arm: 11,
      poke: 1.5,
      act: 'chop',
      st: {
        lean: 0.2,
        nod: 0.24,
        wide: 0.9,
        sway: 0.03,
        pose: b => ({ rf: 4.6, rs: 4.4, rz: -7.6, lf: 3.4, ls: -5.6, lz: -9.2, wf: -0.28, ws: 0.42, wz: 1 }),
      },
      draw(J, R) {
        legs(J, PANT, BOOT, 2, 1.7);
        torso(J, UN, 3.9, 3.5, { w: 0.52 });
        egg(add(J.pel, [1.4, 0, 2.6]), 4.4, 3.9, UN);
        const e = r => add(J.pel, r);
        const a = add(J.ch, [3.9, 2.2, -1.6]);
        const b = add(J.ch, [3.9, -2.2, -1.6]);
        const c = e([5.7, -3.6, 2]);
        const d = e([5.7, 3.6, 2]);
        const sw = (J.fR[0] + J.fL[0]) * 0.2;
        quad(a, b, c, d, APR);
        quad(d, c, e([4.6 + sw, -3.5, -6.4]), e([4.6 + sw, 3.5, -6.4]), APR);
        cap(a, add(J.ch, [0.6, 1.9, 1]), 0.6, 0.6, AP);
        cap(b, add(J.ch, [0.6, -1.9, 1]), 0.6, 0.6, AP);
        belt(J, LEATHER);
        for (const k of [1, -1]) ball(add(J.ch, [0, k * 3.9, -0.7]), 2.6, UN);
        arms(J, SK, SK, SK, 1.95, 1.65, 1.6);
        for (const [q, h] of [
          [J.eR, J.hR],
          [J.eL, J.hL],
        ])
          cap(at(q, h, 0.45), at(q, h, 0.8), 1.9, 1.8, LEATHER);
        egg(J.hd, 3.1, 3.4, HOOD);
        cap(add(J.hd, [-0.3, 0, 1.6]), add(J.hd, [-1.5, 0, 3.7]), 2.2, 0.9, HOOD);
        for (let i = 0; i < 10; i++) {
          const q = (i / 10) * 6.283;
          cap(
            add(J.hd, [Math.cos(q) * 2.2, Math.sin(q) * 2.4, -1.8]),
            add(J.ch, [Math.cos(q) * 3.2 + 0.5, Math.sin(q) * 4, -0.3 - (i % 3) * 0.4]),
            1.3,
            1,
            HOOD,
          );
        }
        const bl = Math.sin(t() * 0.7 + R.id) > 0.985;
        if (!bl)
          for (const s of [1, -1]) {
            dot3(onHead(J, 2.9, s * 1.3, -0.1), EY, 2, 1.7);
            dot3(onHead(J, 2.8, s * 2.1, -0.35), EY, 1, 1.6);
          }
        const h = J.hR;
        const w = J.w;
        const tp = ext(h, w, 11);
        cap(ext(h, w, -7.5), tp, 0.8, 0.8, HAFT);
        const x = nrm3([w[2], -0.15, -w[0]]);
        const g = k => ext(ext(h, w, 10 - k * 2.6), x, 0);
        for (const sd of [1]) {
          const p = (k, o) => ext(ext(h, w, 9.4 + k), x, o * sd);
          tri(p(1.4, 0.4), p(-1.6, 0.4), p(-4.4, 5.6), IRON);
          tri(p(1.4, 0.4), p(-4.4, 5.6), p(3.8, 5.6), IRON);
          tri(p(1.4, 0.4), p(3.8, 5.6), p(2.6, 3), IRON);
          const E = mat('#f2f6ff');
          for (let i = 0; i < 6; i++)
            cap(
              p(-4.4 + i * 1.37, 5.6 + Math.sin((i / 6) * 3.14) * 0.9),
              p(-4.4 + (i + 1) * 1.37, 5.6 + Math.sin(((i + 1) / 6) * 3.14) * 0.9),
              0.6,
              0.6,
              E,
            );
        }
        cap(tp, ext(tp, w, 1.4), 0.7, 0.45, IRON);
      },
    };
  }

  // Odd: has studied people closely and got most of it
  {
    const grain = c =>
      mat(c, {
        fn: (x, y, k, m, q) =>
          Math.sin(y * 2.1 + Math.sin(x * 0.8) * 1.3) > 0.72 ? m.t[Math.max(0, k - 1)] : q,
      });
    const SK = grain('#c79a68');
    const COAT = mat('#6d3f34');
    const LIN = mat('#3c2a34');
    const SH = mat('#ddd0b4');
    const HAIR = mat('#5c3a26');
    const TEE = mat('#fff8e4', { hi: 0 });
    const HAT = mat('#5a4238');
    const BUT = GOLD;
    LOOK.mimic = {
      leg: 10.4,
      tor: 7.8,
      sh: 3.2,
      hip: 1.9,
      hr: 3.2,
      neck: 3.7,
      arm: 14.5,
      poke: 0.3,
      act: 'toss',
      st: {
        lean: -0.03,
        nod: 0,
        sway: 0.09,
        tw: 0.12,
        pose: (b, S, R) => ({
          rf: 1.6,
          rs: 5,
          rz: -12.6,
          lf: 1.2,
          ls: -4.8,
          lz: -12.9,
          hy: 0.3 * Math.sign(Math.sin(t() * 0.55 + R.id)),
          as: 3.2,
          bs: -1.2,
          rl: 0.07,
        }),
      },
      draw(J, R) {
        legs(J, LIN, BOOT, 1.2, 1.05);
        torso(J, COAT, 2.6, 2.2, { w: 0.45 });
        skirt(J, COAT, 6, 1.2, { r: 3, open: 0.35 });
        cap(add(J.ch, [2.1, 0.2, -0.4]), add(J.pel, [2.2, 0.6, 3]), 0.85, 0.6, SH);
        for (const [s, z] of [
          [0.9, -2.2],
          [-0.5, -4],
          [1.1, -5.6],
        ])
          dot3(add(J.ch, [3.1, s, z]), BUT, 2, 1.6);
        cap(add(J.ch, [2.4, 1.7, -0.6]), add(J.pel, [2.8, -1, 2]), 0.5, 0.5, LIN);
        cap(J.R, J.eR, 1.45, 1.25, COAT);
        cap(J.L, J.eL, 1.45, 1.25, COAT);
        cap(J.eR, at(J.eR, J.hR, 0.35), 1.3, 1.4, COAT);
        cap(J.eL, at(J.eL, J.hL, 0.35), 1.3, 1.4, COAT);
        cap(J.eR, J.hR, 0.85, 0.75, SK);
        cap(J.eL, J.hL, 0.85, 0.75, SK);
        for (const h of [J.hR, J.hL])
          for (const s of [-0.8, 0, 0.8]) cap(h, add(h, [0.6, s, -2.3]), 0.6, 0.42, SK);
        cap(J.ch, J.hd, 1.05, 1.05, SK);
        const tl = 0.16 * Math.sin(t() * 0.55 + R.id);
        J.hd = add(J.hd, [0, tl * 3, 0]);
        face(J, SK, EYE, { ez: 0.7, gap: 0.5, tall: 1 });
        for (const k of [-1.9, -1.1, -0.4, 0.4, 1.1, 1.9])
          dot3(onHead(J, Math.sqrt(Math.max(1, 10 - k * k)), k, -2.1 + Math.abs(k) * 0.45), TEE, 2, 1.8);
        for (const s of [-2, -0.8, 0.8, 2]) spike(J, -0.8, s, 1.8, -0.8, s * 0.35, -1.8, 1.1, HAIR);
        const b = onHead(J, -0.7, 0.3, 3.1);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * 6.283;
          ball(add(b, [Math.cos(a) * 3.3, Math.sin(a) * 4, Math.sin(a) * 0.6]), 0.62, HAT);
        }
        cap(b, add(b, [-0.3, 0.7, 3.4]), 2.3, 2.1, HAT);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283;
          ball(add(b, [Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0.8 + Math.sin(a) * 0.4]), 0.6, mat('#c04a44'));
        }
      },
    };
  }

  // ---- The other side ----
  const goon = (o, ex) => ({
    leg: 9,
    tor: 7,
    sh: 3.1,
    hip: 1.8,
    hr: 3,
    neck: 3,
    arm: 8.8,
    act: 'slash',
    st: { lean: 0.14, wide: 0.5, pose: b => ({ rf: 2.8, rs: 4.8, rz: -4.8, wf: 0.6, ws: 0.1, wz: 0.8 }) },
    ...o,
    draw: ex,
  });
  {
    const SK = SKIN.warm;
    const C = mat('#74323a');
    const H = mat('#4a3f4a');
    const P = mat('#3f3844');
    const Y = mat('#c08a3c');
    LOOK.bandit = goon({}, (J, R) => {
      legs(J, P, BOOT, 1.35, 1.1);
      torso(J, C, 2.6, 2, { w: 0.5 });
      skirt(J, C, 3.6, 0.9, { r: 3, rag: 0.5 });
      belt(J, LEATHER, Y);
      cap(add(J.ch, [1.9, 2.2, 0]), add(J.pel, [2.2, -1.6, 1]), 0.7, 0.7, LEATHER);
      arms(J, C, LEATHER, SK, 1.4, 1.15, 1.1);
      ball(add(J.R, [0, 0.3, 0.3]), 1.9, LEATHER);
      face(J, SK, EYE, { ez: 0.5 });
      egg(add(J.hd, [J.hc * 0.4, J.hs * 0.4, -1.3]), 2.85, 1.7, Y);
      ribbon(rope(R, 's', 4, 1.4, [add(J.hd, [-2, 0, -1.2])], { back: 0.6 }), 0.8, 0.5, Y);
      ball(onHead(J, -0.7, 0, 0.9), 3.35, H);
      cap(onHead(J, -1.4, 0, 1.5), onHead(J, -3.6, 0, -0.2), 2, 0.8, H);
      blade(J.hR, J.w, 7.6, STEEL, 0.68);
      cap(ext(J.hR, J.w, 1.2), ext(J.hR, [J.w[2], 0, -J.w[0]], 1.4), 0.65, 0.6, Y);
    });
    const RC = mat('#5c4a3a');
    LOOK.runt = goon(
      {
        leg: 7,
        tor: 5.4,
        sh: 2.5,
        hr: 2.8,
        arm: 7,
        st: { lean: 0.24, wide: 0.6, pose: b => ({ rf: 2.6, rs: 4, rz: -1.8, wf: 0.5, wz: 0.9 }) },
      },
      (J, R) => {
        legs(J, P, BOOT, 1.2, 1);
        torso(J, RC, 2.2, 1.8);
        skirt(J, RC, 3, 0.8, { r: 2.7, rag: 0.6 });
        belt(J, ROPE);
        arms(J, SK, SK, SK, 1.05, 0.95, 1);
        face(J, SK, EYE, { ez: 0.2 });
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.283;
          ball(add(J.hd, [Math.cos(a) * 2.4, Math.sin(a) * 2.6, 1.1]), 0.85, mat('#a8343a'));
        }
        hairCap(J, mat('#5a3a2c'), { r: 0.98 });
        cap(ext(J.hR, J.w, -0.6), ext(J.hR, J.w, 5.6), 0.7, 1.1, WOOD);
      },
    );
    const CC = mat('#2d2833');
    const CR = mat('#c02a34');
    const CS = SKIN.warm;
    const cap1 = big => (J, R) => {
      legs(J, CC, BOOT, 1.7, 1.5);
      torso(J, CC, 3.3, 2.5, { w: 0.55 });
      skirt(J, CC, 6, 1.8, { r: 3.7, open: 0.4 });
      cap(add(J.ch, [2.7, 2.6, -0.2]), add(J.pel, [3, -1.8, 1.4]), 0.85, 0.85, CR);
      belt(J, LEATHER, GOLD);
      for (const z of [-1, -2.6, -4.2])
        for (const s of [-1, 1]) dot3(add(J.ch, [3.7, s * 1.4, z]), GOLD, 2, 1.5);
      cloth(
        rope(R, 'c', 8, 2, shoulders(J, 5, 0.95), { clear: 3.4, top: 18, w: 1.9, flare: 0.6, back: 0.6 }),
        CR,
        big ? 2 : 0,
      );
      arms(J, CC, CC, BLACK, 1.6, 1.4, 1.25);
      for (const k of [1, -1]) {
        const s = k > 0 ? J.R : J.L;
        ball(add(s, [0, k * 0.5, 0.5]), 2.1, GOLD);
        for (let i = 0; i < 4; i++)
          cap(add(s, [1.2 - i * 0.8, k * 1.5, 0.2]), add(s, [1.2 - i * 0.8, k * 2.1, -1.6]), 0.5, 0.4, GOLD);
      }
      face(J, CS, EYE, { ez: 0 });
      cap(onHead(J, 2.4, 1.4, -1.7), onHead(J, 2.4, -1.4, -1.7), 0.7, 0.7, mat('#3a2620'));
      hairCap(J, mat('#3a2620'), { r: 1, back: 0.5 });
      const b = onHead(J, -1.2, 0, 2.5);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283;
        ball(add(b, [Math.cos(a) * 2.5, Math.sin(a) * 4.6, Math.abs(Math.sin(a)) * 1.3]), 0.9, CC);
      }
      cap(b, add(b, [-0.2, 0, 1.8]), 2.8, 2.1, CC);
      ribbon(rope(R, 'p', 5, 1.5, [add(b, [-1.2, 2.4, 1.6])], { back: 0.8, g: -90 }), 1.1, 0.6, CR);
      blade(J.hR, J.w, 11, STEEL, 0.62, mat('#f4f8ff'));
      ball(ext(J.hR, J.w, 1), 1.25, GOLD);
    };
    LOOK.captain = goon({ leg: 9.8, tor: 8.4, sh: 4, hip: 2.2, arm: 9.8 }, cap1(0));
    LOOK.boss = goon({ leg: 10.6, tor: 9.4, sh: 4.9, hip: 2.7, hr: 3.2, arm: 11 }, cap1(1));
  }
  {
    const R1 = mat('#4a2c6e');
    const R2 = mat('#2c1c46');
    const IN = mat('#120c1c');
    const EY = glow('#78ffb0');
    const TR = mat('#2f9a68');
    LOOK.caller = goon(
      {
        leg: 9.6,
        tor: 7.6,
        sh: 2.8,
        hr: 2.9,
        arm: 9.6,
        act: 'cast',
        st: {
          lean: 0.1,
          sway: 0.05,
          pose: b => ({
            rf: 3.4,
            rs: 4.6,
            rz: -3.4,
            lf: 3,
            ls: -3.4,
            lz: -3.8,
            wf: 0.05,
            ws: 0,
            wz: 1,
            hop: 0.9 + b * 0.6,
          }),
        },
      },
      (J, R) => {
        torso(J, R1, 2.7, 2.5, { w: 0.45 });
        skirt(J, R1, 9.6, 2.6, { r: 3, rag: 0.7, n: 12, alt: R2 });
        cap(add(J.ch, [2.6, 0, 0]), add(J.pel, [2.9, 0, -4]), 0.7, 0.7, TR);
        cap(J.R, J.eR, 1.6, 1.7, R1);
        cap(J.eR, J.hR, 1.7, 2.1, R1);
        cap(J.L, J.eL, 1.6, 1.7, R1);
        cap(J.eL, J.hL, 1.7, 2.1, R1);
        fist(J, mat('#8a9a88'), 0.9);
        egg(J.hd, 2.8, 2.9, IN);
        for (const s of [1, -1]) dot3(onHead(J, 2.6, s * 1.2, 0), EY, 2, 1.8);
        ball(onHead(J, -0.9, 0, 0.7), 3.45, R1);
        cap(onHead(J, -1.3, 0, 1.7), onHead(J, -3.6, 0, 4.2), 2.4, 0.6, R1);
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * 3.9 - 0.38;
          ball(onHead(J, 1.4, Math.cos(a) * 3, Math.sin(a) * 3), 0.85, R2);
        }
        const h = J.hR;
        const w = J.w;
        cap(ext(h, w, -9), ext(h, w, 7), 0.6, 0.6, WOOD);
        ball(ext(h, w, 8.6), 1.4, EY);
        for (const k of [1, -1]) cap(ext(h, w, 7), add(ext(h, w, 10), [0, k * 1.8, 0]), 0.5, 0.45, WOOD);
      },
    );
  }
  {
    const ST = mat('#66758f', { hi: 0.5 });
    const UN = mat('#465784');
    const D = mat('#3a4256');
    LOOK.shield = goon(
      {
        leg: 9,
        tor: 7.6,
        sh: 3.7,
        hip: 2,
        arm: 9,
        keepL: 1,
        act: 'stab',
        st: {
          lean: 0.12,
          wide: 0.8,
          crouch: 0.08,
          pose: (b, S, R) => ({
            rf: 1,
            rs: 5.2,
            rz: -3.4,
            lf: R.open ? 0 : 5.2,
            ls: R.open ? -7 : -0.6,
            lz: -3.6,
            wf: 1,
            ws: 0,
            wz: 0.15,
          }),
        },
      },
      (J, R, u) => {
        R.open = u.open;
        legs(J, UN, ST, 1.5, 1.5);
        torso(J, ST, 3, 2.3, { w: 0.52 });
        skirt(J, UN, 4, 0.9, { r: 3.3 });
        belt(J, LEATHER);
        arms(J, UN, ST, LEATHER, 1.45, 1.35, 1.2);
        for (const k of [1, -1]) ball(add(k > 0 ? J.R : J.L, [0, k * 0.3, 0.3]), 2.1, ST);
        egg(J.hd, 3.2, 3.5, ST);
        cap(onHead(J, 2.9, 1.6, 0.1), onHead(J, 2.9, -1.6, 0.1), 0.55, 0.55, IN0);
        cap(onHead(J, 0.5, 0, 3.3), onHead(J, -2.6, 0, 2), 0.7, 0.9, mat('#a8343a'));
        cap(ext(J.hR, J.w, -3), ext(J.hR, J.w, 7), 0.55, 0.55, WOOD);
        cap(ext(J.hR, J.w, 7), ext(J.hR, J.w, 9.6), 1, 0.4, STEEL);
        const c = add(J.hL, [1.3, 0, -0.6]);
        const a = [c[0], c[1] + 4.1, c[2] + 6];
        const b = [c[0], c[1] - 4.1, c[2] + 6];
        const e = [c[0], c[1] - 4.1, c[2] - 3.6];
        const f = [c[0], c[1] + 4.1, c[2] - 3.6];
        const m = add(c, [1.4, 0, 7]);
        const n = add(c, [1.4, 0, -6]);
        quad(a, m, n, f, ST);
        quad(m, b, e, n, ST, 1);
        for (const [p, q] of [
          [a, m],
          [m, b],
          [b, e],
          [e, n],
          [n, f],
          [f, a],
        ])
          cap(p, q, 0.65, 0.65, GOLD);
        ball(add(c, [1.7, 0, 1.4]), 1.3, GOLD);
      },
    );
    const IN0 = mat('#14121c');
  }
  {
    const G = mat('#4a7a4a');
    const G2 = mat('#345a3a');
    const UN = mat('#6a5842');
    const SK = SKIN.warm;
    LOOK.shooter = goon(
      {
        leg: 9.4,
        tor: 7,
        sh: 2.8,
        arm: 9,
        keepL: 1,
        act: 'shoot',
        st: { lean: 0.08, pose: b => ({ rf: 0.6, rs: 4, rz: -6.6, lf: 3.8, ls: -4, lz: -3.4 }) },
      },
      (J, R) => {
        legs(J, UN, BOOT, 1.2, 1);
        torso(J, G, 2.4, 1.9, { w: 0.45 });
        skirt(J, G2, 3.6, 0.9, { r: 2.9 });
        belt(J, LEATHER);
        arms(J, G2, LEATHER, SK, 1.2, 1.05, 1);
        cap(add(J.ch, [-2.3, 1.5, 1]), add(J.pel, [-2.4, -0.6, 2]), 1.1, 1, LEATHER);
        for (const i of [0, 1, 2])
          cap(
            add(J.ch, [-2.3, 1.8 - i * 0.7, 1.4]),
            add(J.ch, [-2.3, 2.2 - i * 0.8, 3.4]),
            0.45,
            0.5,
            mat('#d8d0c0'),
          );
        face(J, SK, EYE, { ez: 0.1 });
        hairCap(J, mat('#5a4030'), { r: 1, back: 0.4 });
        const b = onHead(J, -0.8, 0, 2.2);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283;
          ball(add(b, [Math.cos(a) * 4, Math.sin(a) * 3.4, Math.cos(a) < 0 ? 0.7 : 0]), 0.8, G2);
        }
        cap(b, add(b, [-0.6, 0, 1.8]), 2.7, 1.7, G);
        cap(add(b, [-0.5, 2.3, 0.6]), add(b, [-3.2, 3.2, 2.8]), 0.6, 0.45, mat('#d8504a'));
        const h = J.hL;
        const dr = J.q.draw || 0;
        const q = k => add(h, [-(k * k * 2.6 + dr * k * k), 0, k * 8.4]);
        for (let i = -4; i < 4; i++) cap(q(i / 4), q((i + 1) / 4), 0.7, 0.7, WOOD);
        const nk = dr > 0.1 ? J.hR : lerp(q(-1), q(1), 0.5);
        cap(q(-1), nk, 0.3, 0.3, ROPE);
        cap(nk, q(1), 0.3, 0.3, ROPE);
        if (dr > 0.1) cap(nk, add(h, [1.6, 0, 0]), 0.4, 0.4, STEEL);
      },
    );
  }
  {
    const O = mat('#a8762e');
    const O2 = mat('#6e4a24');
    const SK = SKIN.warm;
    const L = glow('#ffc456');
    LOOK.lamp = goon(
      {
        leg: 9,
        tor: 7,
        sh: 3,
        arm: 9.6,
        act: 'slash',
        st: { lean: 0.1, pose: b => ({ rf: 4, rs: 4.4, rz: -2.6, wf: 0.25, ws: 0, wz: 1 }) },
      },
      (J, R) => {
        legs(J, O2, BOOT, 1.3, 1.1);
        torso(J, O, 2.7, 2.2, { w: 0.48 });
        skirt(J, O, 7, 1.6, { r: 3.1, open: 0.4, alt: O2 });
        belt(J, LEATHER);
        arms(J, O, O2, SK, 1.45, 1.2, 1.05);
        wrap(J, mat('#e0b458'), 1.1, 2.1);
        face(J, SK, EYE, { ez: 0.1 });
        hairCap(J, mat('#4a3428'), { r: 1 });
        const b = onHead(J, -0.8, 0, 2.2);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283;
          ball(add(b, [Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0]), 0.7, O2);
        }
        cap(b, add(b, [0, 0, 4.2]), 2.5, 2.5, O2);
        const h = J.hR;
        const w = J.w;
        const tp = ext(h, w, 11);
        cap(ext(h, w, -7.5), tp, 0.6, 0.6, WOOD);
        cap(tp, add(tp, [3, 0, 0.3]), 0.55, 0.5, DARKIRON);
        const l = rope(R, 'l', 3, 1.2, [add(tp, [3, 0, 0.3])], { wind: 3 });
        const e = l[2];
        capC(e, [e[0], e[1] + 3, e[2]], 1.45, 1.45, L);
        capC([e[0] - 1.4, e[1] - 0.7, e[2] + 2], [e[0] + 1.4, e[1] - 0.7, e[2] + 2], 0.6, 0.6, DARKIRON);
        capC([e[0] - 1.4, e[1] + 4, e[2] + 2], [e[0] + 1.4, e[1] + 4, e[2] + 2], 0.6, 0.6, DARKIRON);
      },
    );
  }
  {
    const B = mat('#d8ceb4');
    const D = mat('#7c7462');
    const EY = glow('#7affb0');
    const RG = mat('#4a3c4a');
    LOOK.bones = goon(
      {
        leg: 9,
        tor: 6.8,
        sh: 3,
        arm: 9,
        st: {
          lean: 0.2,
          sway: 0.1,
          pose: b => ({ rf: 3, rs: 4.6, rz: -3, lf: 3, ls: -4.4, lz: -4, wf: 0.7, wz: 0.7 }),
        },
      },
      (J, R) => {
        legs(J, B, B, 0.75, 0.65);
        cap(J.pel, J.ch, 0.75, 0.75, B);
        egg(J.pel, 2, 1.2, B);
        for (let i = 0; i < 4; i++)
          for (const s of [1, -1])
            cap(
              add(J.ch, [-1, 0, -1 - i * 1.3]),
              add(J.ch, [1.4, s * (2.5 - i * 0.3), -1.4 - i * 1.3]),
              0.55,
              0.55,
              i & 1 ? D : B,
            );
        arms(J, B, B, B, 0.7, 0.6, 0.9);
        cap(J.R, J.L, 0.75, 0.75, B);
        skirt(J, RG, 3.4, 0.6, { r: 2.4, rag: 1 });
        egg(J.hd, 2.9, 2.8, B);
        egg(onHead(J, 0.9, 0, -2), 1.7, 1.2, B);
        for (const s of [1, -1]) {
          ball(onHead(J, 2.2, s * 1.15, 0.1), 0.95, D);
          dot3(onHead(J, 2.8, s * 1.15, 0.1), EY, 2, 2);
        }
        blade(J.hR, J.w, 7, mat('#8a7a68'), 0.65);
      },
    );
  }
  LOOK.lost = LOOK.rook;
})();
// Which drawing someone uses. Animals and small things keep their sprite, but bounce and tumble like everyone else.
export const lookOf = u =>
  u.chair || u.pet
    ? null
    : u.cls
      ? LOOK[u.cls]
      : u.kind == 'archer'
        ? LOOK.shooter
        : u.kind
          ? LOOK[u.kind]
          : u == me
            ? LOOK[me.cls || 'mage']
            : null;
export const FLAT = { leg: 7, tor: 6, sh: 3, hip: 2, hr: 3, neck: 2, arm: 7 };
