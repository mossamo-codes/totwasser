// Malhilfen: kantige Formen für den Spachtel-Look
export const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join()})`;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// Unregelmäßiges Vieleck: Grundform für fast alles
export function blob(g, x, y, rx, ry, n, r, rough = 0.25, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU, k = 1 - rough * r();
    g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
  }
  g.closePath();
}
// Rechteck mit leicht verzogenen Ecken
export function slab(g, x, y, w, h, r, j = 3) {
  const q = () => (r() - 0.5) * j;
  g.beginPath(); g.moveTo(x + q(), y + q()); g.lineTo(x + w + q(), y + q());
  g.lineTo(x + w + q(), y + h + q()); g.lineTo(x + q(), y + h + q()); g.closePath();
}
export const poly = (g, pts) => { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); };
