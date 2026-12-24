// Hand-drawn sprites and their colors

// Sprites
const head = ['...kkkkkk...', '..khhhhhhk..', '.khhHHhhhhk.', '.khhhhhhhhk.'];
export const legs = [
  ['..kllkkllk..', '..kllkkllk..', '..kookkook..'],
  ['..kllkkook..', '..kllk.kk...', '..kook......'],
  ['..kookkllk..', '...kk.kllk..', '......kook..'],
];
export const dn = [
  ...head,
  '.khsssssshk.',
  '.khsesseshk.',
  '.kksssssskk.',
  '..krrrrrrk..',
  '.kcrrRrrrck.',
  'kcccCrRCccck',
  'kccCCCCCCcck',
  'kscCCCCCCcsk',
  '.kcbbggbbck.',
  '.kcCCCCCCck.',
  '.kcCCCCCCck.',
];
export const up = [
  ...head,
  '.khhhhhhhhk.',
  '.khhhhhhhhk.',
  '.kkhhhhhhkk.',
  '..krrrrrrk..',
  '.kccrrRrcck.',
  'kcccCrrCccck',
  'kccCCrRCCcck',
  'kscCCrCCCcsk',
  '.kcCCCCCCck.',
  '.kcCCCCCCck.',
  '.kcCCCCCCck.',
];
export const sd = [
  '...kkkkkk...',
  '..khhhhhhk..',
  '.khhhHHhhhk.',
  '.khhhhhhhhk.',
  '.khhhhssssk.',
  '.khhhsssesk.',
  '..khhssssk..',
  '..krrrrrrk..',
  'rrkrrRcck...',
  'r.kccCCCck..',
  '..kccCCCck..',
  '..kccCssck..',
  '..kcbbbbgk..',
  '..kccCCCck..',
  '..kccCCCck..',
];
export const sl = [
  ['...kllllk...', '...kllllk...', '...kooook...'],
  ['..kllkkllk..', '.kllk..kllk.', '.kook..kook.'],
  ['...kllllk...', '....kllook..', '....kook....'],
];
export const dd = [
  ...head,
  '.khhssssssk.',
  '.khhsesssek.',
  '.kkhssssskk.',
  '..krrrrrrk..',
  '.rkcrrRrck..',
  'rkccCrRCCck.',
  '.kccCCCCCck.',
  '.kscCCCCCsk.',
  '.kcbbbggbck.',
  '.kccCCCCCck.',
  '.kccCCCCCck.',
];
export const ud = [
  ...head,
  '.khhhhhhhsk.',
  '.khhhhhhhsk.',
  '.kkhhhhhskk.',
  '..krrrrrrk..',
  '.rkcrRrcck..',
  'rrkcCrrCCck.',
  '.kccCrCCCck.',
  '.kscCCCCCsk.',
  '.kccCCCCCck.',
  '.kccCCCCCck.',
  '.kccCCCCCck.',
];
export const dl = [
  ['..kllkllk...', '..kllkllk...', '..kookook...'],
  ['..kllkkllk..', '.kllk..kook.', '.kook.......'],
  ['...kllllk...', '..kookllk...', '......kook..'],
];
const cat = [
  [
    'f.......f.f.',
    'f.......fff.',
    '.f.....ffgff',
    '..FffFffffw.',
    '..fFffFfffw.',
    '..ffffffff..',
    '..f.f..f.f..',
  ],
  [
    '........f.f.',
    'ff......fff.',
    '..f....ffgff',
    '..FffFffffw.',
    '..fFffFfffw.',
    '..ffffffff..',
    '.f...ff...f.',
  ],
  [
    '.......f.f..',
    '.......fff..',
    '......ffgff.',
    '......ffffw.',
    '.....Ffffw..',
    '....fFffff..',
    'f...ffFfff..',
    '.fffffffff..',
  ],
  [
    '.......f.f..',
    '.......fff..',
    '......ffgff.',
    '......ffffw.',
    '.....Ffffw..',
    'f...fFffff..',
    'f...ffFfff..',
    '.fffffffff..',
  ],
];
export const SP = {
  k: [30, 20, 30],
  h: [122, 66, 38],
  H: [188, 112, 60],
  s: [238, 184, 142],
  e: [34, 22, 34],
  r: [206, 52, 46],
  R: [255, 120, 84],
  c: [48, 92, 104],
  C: [78, 140, 148],
  b: [110, 66, 36],
  g: [255, 206, 96],
  l: [72, 60, 82],
  o: [112, 68, 42],
  f: [222, 132, 62],
  F: [160, 80, 38],
  w: [246, 226, 196],
};

export const BW = 72;
export const BH = 88;
export const BX = 36;
export const BY = 58;
export const SHH = 4000;
export const spr = new Uint8Array(64 * SHH * 4);
export const SF = {
  ...SP,
  h: [74, 60, 66],
  H: [112, 92, 96],
  r: [196, 142, 54],
  R: [240, 190, 84],
  c: [116, 42, 40],
  C: [164, 66, 50],
  l: [58, 48, 46],
  g: [200, 200, 206],
};
export const stamp = (rows, cx, cy, pl = SP) =>
  rows.forEach((r, i) => {
    for (let k = 0; k < r.length; k++) {
      const c = pl[r[k]];
      if (c) {
        const j = ((cy * 20 + 20 - rows.length + i) * 64 + cx * 16 + 2 + k) * 4;
        spr[j] = c[0];
        spr[j + 1] = c[1];
        spr[j + 2] = c[2];
        spr[j + 3] = 255;
      }
    }
  });
[dn, up, sd].forEach((b, r) => [0, 1, 2].forEach(f => stamp([...b, ...(r == 2 ? sl : legs)[f]], f, r)));
cat.forEach((c, i) => stamp(c, i, 3));
[dd, ud].forEach((b, r) => [0, 1, 2].forEach(f => stamp([...b, ...dl[f]], f, 4 + r)));
[
  [dn, 0, legs],
  [up, 1, legs],
  [sd, 2, sl],
  [dd, 4, dl],
  [ud, 5, dl],
].forEach(([b, r, g]) =>
  [0, 1, 2].forEach(f =>
    stamp([...b.map((q, i) => (i == 6 ? q.replace(/s/g, 'r') : q)), ...g[f]], f, 6 + r, SF),
  ),
);
// Rook: broad, dark hair, green scarf, leather and iron. The summoner: a hood with two lights in it. Imps: mostly teeth.
export const SR = {
  ...SP,
  h: [38, 30, 38],
  H: [86, 70, 82],
  s: [176, 118, 82],
  r: [54, 132, 78],
  R: [116, 208, 126],
  c: [84, 62, 46],
  C: [134, 100, 66],
  b: [60, 48, 44],
  g: [190, 200, 212],
  l: [56, 54, 66],
  o: [70, 48, 36],
};
export const SC = {
  ...SP,
  h: [58, 38, 86],
  H: [104, 72, 146],
  s: [22, 14, 30],
  e: [120, 255, 176],
  r: [40, 120, 84],
  R: [90, 230, 150],
  c: [48, 30, 72],
  C: [84, 56, 120],
  b: [30, 22, 40],
  g: [120, 255, 176],
  l: [40, 28, 58],
  o: [26, 18, 36],
};
for (const [pl, r0] of [
  [SR, 12],
  [SC, 18],
])
  [
    [dn, 0, legs],
    [up, 1, legs],
    [sd, 2, sl],
    [dd, 4, dl],
    [ud, 5, dl],
  ].forEach(([b, r, g]) =>
    [0, 1, 2].forEach(f =>
      stamp(
        [
          ...b.map((q, i) =>
            pl == SR && (i == 8 || i == 9) ? q.replace(/^(\.*)kc/, '$1kg').replace(/ck(\.*)$/, 'gk$1') : q,
          ),
          ...g[f],
        ],
        f,
        r0 + r,
        pl,
      ),
    ),
  );
const SB = {
  ...SP,
  k: [34, 26, 38],
  h: [150, 142, 124],
  H: [196, 188, 166],
  s: [178, 170, 148],
  e: [24, 14, 30],
  r: [44, 36, 46],
  R: [58, 48, 58],
  c: [112, 104, 92],
  C: [172, 164, 142],
  b: [52, 42, 46],
  g: [120, 112, 98],
  l: [142, 134, 116],
  o: [110, 102, 90],
};
[
  [dn, 0, legs],
  [up, 1, legs],
  [sd, 2, sl],
  [dd, 4, dl],
  [ud, 5, dl],
].forEach(([b, r, g]) =>
  [0, 1, 2].forEach(f =>
    stamp([...b.map((q, i) => (i > 7 && i % 2 ? q.replace(/C/g, 'k') : q)), ...g[f]], f, 25 + r, SB),
  ),
);
const IP = { k: [24, 12, 30], p: [92, 58, 132], P: [142, 96, 190], e: [130, 255, 170], w: [240, 236, 224] };
[
  [
    '.k......k.',
    '.kk.kk.kk.',
    '.kpPPPPpk.',
    'kpPePPePpk',
    'kpPPPPPPpk',
    'kpwkwkwkpk',
    '.kpPPPPpk.',
    '..kpkkpk..',
    '..kk..kk..',
  ],
  [
    '.k......k.',
    '.kk.kk.kk.',
    '.kpPPPPpk.',
    'kpPePPePpk',
    'kpPPPPPPpk',
    'kpwkwkwkpk',
    '.kpPPPPpk.',
    '.kpk..kpk.',
    '.kk....k..',
  ],
  [
    '.k......k.',
    '.kk.kk.kk.',
    '.kpPPPPpk.',
    'kpPePPePpk',
    'kpPPPPPPpk',
    'kpwkwkwkpk',
    '.kpPPPPpk.',
    '..kpkkpk..',
    '...k..kk..',
  ],
].forEach((c, i) => stamp(c, i, 24, IP));
// Shieldbearer in steel, archer in green, lamplighter in ochre, captain in black and gold
export const SS = {
  ...SP,
  h: [112, 122, 140],
  H: [186, 198, 214],
  r: [70, 84, 120],
  R: [112, 132, 176],
  c: [56, 64, 88],
  C: [92, 104, 136],
  b: [70, 52, 40],
  g: [210, 216, 226],
  l: [58, 60, 78],
  o: [44, 44, 58],
};
export const SA = {
  ...SP,
  h: [42, 74, 44],
  H: [78, 120, 66],
  r: [42, 74, 44],
  R: [86, 128, 70],
  c: [70, 56, 38],
  C: [108, 88, 56],
  b: [52, 38, 28],
  g: [190, 170, 110],
  l: [62, 54, 44],
  o: [48, 36, 28],
};
export const SL = {
  ...SP,
  h: [70, 52, 40],
  H: [112, 84, 58],
  r: [214, 160, 52],
  R: [255, 214, 110],
  c: [120, 82, 34],
  C: [182, 130, 56],
  b: [70, 46, 28],
  g: [255, 214, 110],
  l: [74, 60, 50],
  o: [52, 38, 30],
};
export const SK = {
  ...SP,
  h: [34, 26, 34],
  H: [214, 164, 60],
  r: [176, 26, 34],
  R: [236, 62, 54],
  c: [36, 30, 42],
  C: [66, 54, 72],
  b: [190, 140, 48],
  g: [255, 220, 120],
  l: [44, 36, 50],
  o: [28, 22, 30],
};
for (const [pl, r0] of [
  [SS, 31],
  [SA, 37],
  [SL, 43],
  [SK, 49],
])
  [
    [dn, 0, legs],
    [up, 1, legs],
    [sd, 2, sl],
    [dd, 4, dl],
    [ud, 5, dl],
  ].forEach(([b, r, g]) =>
    [0, 1, 2].forEach(f =>
      stamp(
        [...b.map((q, i) => ((pl == SA || pl == SS) && i == 6 ? q.replace(/s/g, 'r') : q)), ...g[f]],
        f,
        r0 + r,
        pl,
      ),
    ),
  );
export const HP = {
  k: [22, 16, 24],
  d: [66, 56, 66],
  D: [112, 98, 104],
  e: [255, 96, 60],
  w: [240, 232, 220],
};
const LP = { k: [16, 14, 40], b: [34, 58, 124], B: [62, 112, 196], e: [190, 250, 255], w: [210, 236, 255] };
const hb = ['.........k.k', 'k.......kdkd', 'dk..kkkkkdDe', '.kdddDDdddDk', '..kddddddkww', '..kddddddk..'];
[
  ['..kdk..kdk..', '..kd....kd..'],
  ['.kdk....kdk.', '.dk......kd.'],
  ['...kdkkdk...', '...kd..dk...'],
].forEach((g, f) => stamp([...hb, ...g], f, 55, HP));
[0, 1, 2].forEach(f =>
  stamp(
    [
      ...(f == 2 ? [] : ['....kkkkk...']),
      ...(f == 2 ? ['....kkkkk...'] : []),
      '...kbBBBBk..',
      '..kbBeBBek..',
      '..kbBBwwBk..',
      '.kbbBwkkwk..',
      '.kbbbBwwBk..',
      'kbbbbbbbbk..',
      f == 1 ? 'kbbbbkbbbbk.' : 'kbbbkbbbbk..',
      f == 1 ? '.kkkk.kkkk..' : '.kkk.kkkk...',
    ],
    f,
    56,
    LP,
  ),
);
[
  [SP, 0],
  [SR, 12],
].forEach(([pl, r]) => stamp(['...kkkkkk...', '.kccccrrsskk', 'kccCCcrsshhk', '.kllkkkkkkk.'], 3, r, pl));
// Wren, the Thief: pale hair, masked, charcoal clothes and one loud scarf
const ST = {
  ...SP,
  h: [214, 204, 188],
  H: [250, 244, 230],
  s: [222, 172, 136],
  r: [206, 48, 122],
  R: [255, 120, 178],
  c: [46, 44, 62],
  C: [78, 76, 102],
  b: [34, 30, 42],
  g: [230, 210, 120],
  l: [40, 38, 54],
  o: [28, 24, 34],
};
[
  [dn, 0, legs],
  [up, 1, legs],
  [sd, 2, sl],
  [dd, 4, dl],
  [ud, 5, dl],
].forEach(([b, r, g]) =>
  [0, 1, 2].forEach(f =>
    stamp([...b.map((q, i) => (i == 6 ? q.replace(/s/g, 'r') : q)), ...g[f]], f, 57 + r, ST),
  ),
);
stamp(['...kkkkkk...', '.kccccrrsskk', 'kccCCcrsshhk', '.kllkkkkkkk.'], 3, 57, ST);

// Bram, the Warrior (Guardian): every hit the shield stops makes the next swing bigger
// Colour a whole set of walking poses. fix(row,i) can change single rows of the body.
export function skin(r0, pl, fix = q => q) {
  [
    [dn, 0, legs],
    [up, 1, legs],
    [sd, 2, sl],
    [dd, 4, dl],
    [ud, 5, dl],
  ].forEach(([b, r, g]) =>
    [0, 1, 2].forEach(f => stamp([...b.map((q, i) => fix(q, i, r)), ...g[f]], f, r0 + r, pl)),
  );
  stamp(['...kkkkkk...', '.kccccrrsskk', 'kccCCcrsshhk', '.kllkkkkkkk.'], 3, r0, pl);
}
