// Remembering things on this device

const keep1 = (k, v) => {
  try {
    v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const read1 = k => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
