// The small vocabulary the sea and the cards are drawn with: paths, discs, rings and the icons.
import { OUTLINE } from './shape.js';

const trace = (ctx, points, close = false) => {
  ctx.beginPath();
  points.forEach(([px, py], index) => (index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  if (close) ctx.closePath();
};
const poly = (ctx, points, fill, stroke, width = 0.06) => {
  trace(ctx, points, true);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
};
const disc = (ctx, x, y, r, fill, stroke, width = 0.06) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
};
const ring = (ctx, x, y, r, from, to) => { ctx.beginPath(); ctx.arc(x, y, r, from, to); ctx.stroke(); };
const line = (ctx, points) => { trace(ctx, points); ctx.stroke(); };

const ICONS = {
  slash: (c, k) => {
    poly(c, [[-0.1, -0.46], [0.02, -0.34], [0.22, 0.16], [0.04, 0.3]], k);
    c.lineWidth = 0.09;
    line(c, [[-0.16, 0.16], [0.24, 0.02]]);
    c.lineWidth = 0.1;
    line(c, [[-0.02, 0.3], [-0.16, 0.44]]);
    c.lineWidth = 0.06;
    c.beginPath();
    c.arc(0, 0.02, 0.44, -Math.PI * 0.15, Math.PI * 0.55);
    c.stroke();
  },
  shield: (c, k, o) => { poly(c, [[-0.36, -0.4], [0.36, -0.4], [0.36, 0.04], [0, 0.44], [-0.36, 0.04]], k, o, 0.05); c.lineWidth = 0.06; line(c, [[0, -0.32], [0, 0.32]]); },
  wave: (c) => { c.beginPath(); c.moveTo(-0.44, 0.06); c.bezierCurveTo(-0.26, -0.32, -0.1, -0.32, 0, 0.06); c.bezierCurveTo(0.1, 0.34, 0.3, 0.34, 0.44, 0); c.stroke(); },
  tide: (c) => {
    for (const row of [-0.24, 0, 0.24]) {
      c.beginPath();
      c.moveTo(-0.42, row + 0.07);
      c.bezierCurveTo(-0.24, row - 0.2, -0.08, row - 0.2, 0, row + 0.07);
      c.bezierCurveTo(0.1, row + 0.3, 0.28, row + 0.3, 0.42, row + 0.02);
      c.stroke();
    }
  },
  bolt: (c, k) => poly(c, [[0.08, -0.46], [-0.26, 0.06], [-0.02, 0.06], [-0.1, 0.46], [0.26, -0.1], [0.02, -0.1]], k),
  spear: (c, k) => { c.lineWidth = 0.1; line(c, [[-0.34, 0.42], [0.2, -0.14]]); poly(c, [[0.1, -0.3], [0.44, -0.44], [0.3, -0.1]], k); },
  whirl: (c) => {
    c.beginPath();
    for (let angle = 0; angle < Math.PI * 4.2; angle += 0.2) {
      const radius = 0.05 + angle * 0.033;
      if (angle === 0) c.moveTo(radius, 0);
      else c.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    c.stroke();
  },
  eye: (c, k, o) => { c.beginPath(); c.moveTo(-0.44, 0); c.quadraticCurveTo(0, -0.5, 0.44, 0); c.quadraticCurveTo(0, 0.5, -0.44, 0); c.closePath(); c.fillStyle = k; c.fill(); disc(c, 0, 0, 0.15, o); disc(c, 0, 0, 0.06, '#ffffff'); },
  net: (c) => {
    trace(c, [[0, -0.44], [0.44, 0], [0, 0.44], [-0.44, 0]], true);
    c.stroke();
    c.lineWidth = 0.06;
    for (const d of [-0.2, 0, 0.2]) {
      line(c, [[d, -0.44 + Math.abs(d)], [d, 0.44 - Math.abs(d)]]);
      line(c, [[-0.44 + Math.abs(d), d], [0.44 - Math.abs(d), d]]);
    }
  },
  drop: (c, k) => { c.beginPath(); c.moveTo(0, -0.46); c.bezierCurveTo(0.26, -0.1, 0.3, 0.14, 0, 0.42); c.bezierCurveTo(-0.3, 0.14, -0.26, -0.1, 0, -0.46); c.fillStyle = k; c.fill(); },
  snap: (c, k) => { ring(c, -0.06, 0, 0.3, -Math.PI * 0.85, Math.PI * 0.85); ring(c, 0.2, 0, 0.3, Math.PI * 0.75, Math.PI * 1.25); poly(c, [[0.3, -0.46], [0.47, -0.35], [0.38, -0.19]], k); },
  harpoon: (c, k) => { c.lineWidth = 0.09; line(c, [[-0.4, 0.4], [0.22, -0.22]]); poly(c, [[0.12, -0.42], [0.44, -0.44], [0.42, -0.12]], k); c.lineWidth = 0.07; line(c, [[-0.06, -0.12], [0.12, 0.06]]); line(c, [[-0.16, -0.02], [0.02, 0.16]]); },
  fang: (c, k) => { poly(c, [[-0.36, -0.3], [-0.06, -0.3], [-0.24, 0.42]], k); poly(c, [[0.06, -0.3], [0.36, -0.3], [0.2, 0.42]], k); },
  bomb: (c, k, o) => { disc(c, -0.04, 0.08, 0.3, k, o, 0.04); c.lineWidth = 0.07; line(c, [[0.14, -0.14], [0.3, -0.36]]); disc(c, 0.34, -0.4, 0.07, '#ffd35c'); },
  veil: (c, k) => { c.lineWidth = 0.09; ring(c, 0, 0, 0.4, 0, Math.PI * 2); c.lineWidth = 0.07; ring(c, -0.08, -0.08, 0.26, Math.PI * 1.05, Math.PI * 1.6); disc(c, 0.16, 0.14, 0.06, k); },
  pearl: (c, k, o) => { disc(c, 0, 0.04, 0.32, k, o, 0.04); disc(c, -0.1, -0.08, 0.09, 'rgba(255, 255, 255, 0.85)'); c.lineWidth = 0.06; for (let spoke = 0; spoke < 6; spoke += 1) { const angle = spoke * Math.PI / 3; line(c, [[Math.cos(angle) * 0.4, Math.sin(angle) * 0.4 + 0.04], [Math.cos(angle) * 0.47, Math.sin(angle) * 0.47 + 0.04]]); } },
  heart: (c, k) => { c.beginPath(); c.moveTo(0, 0.42); c.bezierCurveTo(-0.5, 0.06, -0.4, -0.42, 0, -0.16); c.bezierCurveTo(0.4, -0.42, 0.5, 0.06, 0, 0.42); c.fillStyle = k; c.fill(); },
  coat: (c, k, o) => { c.beginPath(); c.moveTo(0, 0.42); c.arc(0, 0.42, 0.76, -Math.PI * 0.82, -Math.PI * 0.18); c.closePath(); c.fillStyle = k; c.fill(); c.strokeStyle = o; c.lineWidth = 0.04; c.stroke(); for (const share of [-0.66, -0.5, -0.34]) { c.beginPath(); c.moveTo(0, 0.42); c.lineTo(Math.cos(Math.PI * share) * 0.74, 0.42 + Math.sin(Math.PI * share) * 0.74); c.stroke(); } },
  note: (c, k) => { disc(c, -0.18, 0.3, 0.13, k); disc(c, 0.26, 0.2, 0.13, k); c.lineWidth = 0.09; line(c, [[-0.06, 0.3], [-0.06, -0.36], [0.38, -0.46], [0.38, 0.2]]); },
  strong: (c, k) => poly(c, [[0, -0.44], [0.34, -0.06], [0.14, -0.06], [0.14, 0.44], [-0.14, 0.44], [-0.14, -0.06], [-0.34, -0.06]], k),
  weak: (c, k) => poly(c, [[0, 0.44], [0.34, 0.06], [0.14, 0.06], [0.14, -0.44], [-0.14, -0.44], [-0.14, 0.06], [-0.34, 0.06]], k),
  vulnerable: (c, k, o) => { poly(c, [[-0.34, -0.38], [0.34, -0.38], [0.34, 0.04], [0, 0.42], [-0.34, 0.04]], k); c.strokeStyle = o; c.lineWidth = 0.06; line(c, [[-0.04, -0.36], [0.1, -0.1], [-0.08, 0.1], [0.04, 0.34]]); },
  frail: (c) => { c.lineWidth = 0.11; line(c, [[-0.1, -0.44], [0.08, -0.16], [-0.12, 0.04], [0.12, 0.22], [-0.02, 0.44]]); c.lineWidth = 0.07; line(c, [[0.08, -0.16], [0.36, -0.22]]); line(c, [[-0.12, 0.04], [-0.38, 0]]); },
  thorns: (c, k) => { ring(c, 0, 0.12, 0.36, Math.PI * 1.05, Math.PI * 1.95); poly(c, [[-0.3, -0.2], [-0.2, -0.48], [-0.1, -0.2]], k); poly(c, [[-0.06, -0.26], [0.04, -0.58], [0.14, -0.26]], k); poly(c, [[0.2, -0.2], [0.3, -0.46], [0.38, -0.12]], k); },
  heal: (c, k) => { disc(c, 0, 0, 0.4, k); c.strokeStyle = '#062a1c'; c.lineWidth = 0.13; line(c, [[-0.2, 0], [0.2, 0]]); line(c, [[0, -0.2], [0, 0.2]]); },
  silt: (c, k) => { c.beginPath(); c.moveTo(-0.44, 0.34); c.quadraticCurveTo(-0.4, -0.06, -0.16, 0); c.quadraticCurveTo(-0.04, -0.36, 0.14, -0.14); c.quadraticCurveTo(0.42, -0.2, 0.42, 0.34); c.closePath(); c.fillStyle = k; c.fill(); disc(c, -0.12, 0.14, 0.05, OUTLINE); disc(c, 0.12, 0.16, 0.05, OUTLINE); },
  skull: (c, k, o) => { disc(c, 0, -0.08, 0.34, k, o, 0.04); poly(c, [[-0.2, 0.14], [0.2, 0.14], [0.16, 0.42], [-0.16, 0.42]], k); disc(c, -0.13, -0.1, 0.09, OUTLINE); disc(c, 0.13, -0.1, 0.09, OUTLINE); },
  question: (c) => { c.lineWidth = 0.13; ring(c, 0, -0.14, 0.22, Math.PI * 0.85, Math.PI * 0.15); line(c, [[0.14, 0.02], [0, 0.14]]); disc(c, 0, 0.38, 0.08, c.strokeStyle); },
  campfire: (c, k) => { c.beginPath(); c.moveTo(0, -0.46); c.bezierCurveTo(0.34, -0.1, 0.3, 0.2, 0, 0.26); c.bezierCurveTo(-0.3, 0.2, -0.34, -0.1, 0, -0.46); c.fillStyle = k; c.fill(); c.beginPath(); c.moveTo(0, -0.12); c.bezierCurveTo(0.16, 0.06, 0.14, 0.22, 0, 0.24); c.bezierCurveTo(-0.14, 0.22, -0.16, 0.06, 0, -0.12); c.fillStyle = '#fff3b0'; c.fill(); c.lineWidth = 0.1; line(c, [[-0.36, 0.44], [0.36, 0.3]]); line(c, [[0.36, 0.44], [-0.36, 0.3]]); },
  coin: (c, k, o) => { disc(c, 0, 0, 0.4, k, o, 0.04); c.lineWidth = 0.07; ring(c, 0, 0, 0.26, 0, Math.PI * 2); },
  chest: (c, k, o) => { poly(c, [[-0.4, -0.06], [0.4, -0.06], [0.4, 0.38], [-0.4, 0.38]], k, o, 0.04); c.beginPath(); c.moveTo(-0.4, -0.08); c.quadraticCurveTo(0, -0.5, 0.4, -0.08); c.closePath(); c.fillStyle = k; c.fill(); c.strokeStyle = o; c.lineWidth = 0.04; c.stroke(); disc(c, 0, 0.1, 0.09, o); },
  crown: (c, k) => poly(c, [[-0.42, 0.3], [-0.42, -0.2], [-0.2, 0.02], [0, -0.4], [0.2, 0.02], [0.42, -0.2], [0.42, 0.3]], k),
  swords: (c, k) => ICONS.slash(c, k),
  branch: (c) => { c.lineWidth = 0.11; line(c, [[0, 0.44], [0, -0.04], [-0.24, -0.4]]); line(c, [[0, -0.04], [0.3, -0.36]]); c.lineWidth = 0.08; line(c, [[0, 0.2], [0.26, 0.04]]); },
  stone: (c, k, o) => poly(c, [[-0.38, 0.1], [-0.24, -0.3], [0.14, -0.38], [0.4, -0.06], [0.3, 0.32], [-0.16, 0.38]], k, o, 0.04),
  scale: (c, k) => { c.beginPath(); c.moveTo(-0.42, -0.3); c.arc(0, -0.3, 0.42, Math.PI, 0); c.closePath(); c.fillStyle = k; c.fill(); c.lineWidth = 0.06; ring(c, -0.2, 0.02, 0.2, Math.PI, 0); ring(c, 0.2, 0.02, 0.2, Math.PI, 0); ring(c, 0, 0.3, 0.2, Math.PI, 0); },
  tooth: (c, k) => poly(c, [[-0.3, -0.3], [0.3, -0.3], [0.1, 0.44]], k),
  mirror: (c, k, o) => { c.beginPath(); c.ellipse(0, -0.12, 0.26, 0.32, 0, 0, Math.PI * 2); c.fillStyle = '#bfeaff'; c.fill(); c.strokeStyle = k; c.lineWidth = 0.09; c.stroke(); c.lineWidth = 0.11; line(c, [[0, 0.22], [0, 0.46]]); c.lineWidth = 0.05; c.strokeStyle = '#ffffff'; line(c, [[-0.1, -0.32], [0.06, -0.02]]); },
  urchin: (c, k) => { c.lineWidth = 0.08; for (let spike = 0; spike < 10; spike += 1) { const angle = spike * Math.PI / 5; line(c, [[Math.cos(angle) * 0.2, Math.sin(angle) * 0.2], [Math.cos(angle) * 0.46, Math.sin(angle) * 0.46]]); } disc(c, 0, 0, 0.22, k, OUTLINE, 0.03); },
  coral: (c) => { c.lineWidth = 0.13; line(c, [[0, 0.44], [0, -0.02], [-0.24, -0.4]]); line(c, [[0, 0.2], [0.3, 0.06], [0.38, -0.26]]); line(c, [[-0.12, -0.2], [-0.38, -0.3]]); },
  voice: (c, k) => ICONS.note(c, k),
  conch: (c) => ICONS.whirl(c),
  bell: (c, k) => { c.beginPath(); c.moveTo(-0.34, 0.2); c.quadraticCurveTo(-0.3, -0.12, -0.2, -0.26); c.quadraticCurveTo(0, -0.48, 0.2, -0.26); c.quadraticCurveTo(0.3, -0.12, 0.34, 0.2); c.closePath(); c.fillStyle = k; c.fill(); poly(c, [[-0.42, 0.2], [0.42, 0.2], [0.42, 0.3], [-0.42, 0.3]], k); disc(c, 0, 0.38, 0.08, k); },
  map: (c) => { poly(c, [[-0.4, -0.3], [-0.14, -0.4], [0.14, -0.3], [0.4, -0.4], [0.4, 0.3], [0.14, 0.4], [-0.14, 0.3], [-0.4, 0.4]], null, c.strokeStyle, 0.07); c.lineWidth = 0.05; line(c, [[-0.14, -0.4], [-0.14, 0.3]]); line(c, [[0.14, -0.3], [0.14, 0.4]]); },
};

/** Draws the icon `name`, `size` pixels wide, centred on (x, y), in `color`. */
export function drawIcon(ctx, name, x, y, size, color, accent = OUTLINE) {
  const icon = ICONS[name] ?? ICONS.question;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 0.11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  icon(ctx, color, accent);
  ctx.restore();
}



export { trace, poly, disc, ring, line };
