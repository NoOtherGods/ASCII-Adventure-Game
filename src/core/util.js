// Small helpers used everywhere

const $ = i => document.getElementById(i);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const R = (x, y = 0, s = 0) => {
  let h = (Math.imul((x | 0) + s * 131, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const N = (x, y, s = 0) => {
  const a = Math.floor(x);
  const b = Math.floor(y);
  let u = x - a;
  let v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    (R(a, b, s) * (1 - u) + R(a + 1, b, s) * u) * (1 - v) +
    (R(a, b + 1, s) * (1 - u) + R(a + 1, b + 1, s) * u) * v
  );
};
const sh = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3] || 0];

const shuf = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const rnd = (a, b) => a + Math.random() * (b - a);

const ease = k => k * k * (3 - 2 * k);

const any = l => l[(Math.random() * l.length) | 0];

// ---- what you wear shows on you ----
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixc = (a, b, k) => a.map((v, i) => (v * (1 - k) + b[i] * k) | 0);
