// The big surfaces: the sea behind the fight, the small scene a room shows, and a card's face.
import { PALETTE, FONT } from '../config.js';
import { CARDS, KEYWORDS, cardCost, cardName, cardText } from '../cards.js';
import { drawIcon } from './drawing.js';

/** The sea: a gradient, shafts of light from the surface and drifting plankton; with `ledge`, the reef the fighters stand on and its kelp. */
export function drawSea(ctx, width, height, clock, ledge) {
  const water = ctx.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, PALETTE.seaTop);
  water.addColorStop(0.55, PALETTE.seaMid);
  water.addColorStop(1, PALETTE.seaBottom);
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let shaft = 0; shaft < 6; shaft += 1) {
    const x = 90 + shaft * 230 + Math.sin(clock * 0.25 + shaft * 1.3) * 40;
    const beam = ctx.createLinearGradient(0, 0, 0, 600);
    beam.addColorStop(0, 'rgba(130, 225, 255, 0.17)');
    beam.addColorStop(1, 'rgba(130, 225, 255, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 30, 0);
    ctx.lineTo(x + 30, 0);
    ctx.lineTo(x + 170, 600);
    ctx.lineTo(x - 30, 600);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(200, 242, 255, 0.5)';
  for (let mote = 0; mote < 64; mote += 1) {
    const speed = 7 + (mote % 5) * 4;
    const x = ((mote * 127.3) % width) + Math.sin(clock * 0.5 + mote) * 10;
    const y = height - ((mote * 53.7 + clock * speed) % height);
    ctx.beginPath();
    ctx.arc(x, y, 0.9 + (mote % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!ledge) return;

  const rock = ctx.createLinearGradient(0, 344, 0, 452);
  rock.addColorStop(0, '#16506b');
  rock.addColorStop(0.35, '#0d3249');
  rock.addColorStop(1, '#061622');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.bezierCurveTo(300, 340, 900, 346, width, 356);
  ctx.lineTo(width, 452);
  ctx.lineTo(0, 452);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(150, 230, 255, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.bezierCurveTo(300, 340, 900, 346, width, 356);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 190, 220, 0.18)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(1090, 360);
  ctx.lineTo(1010, 170);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(1042, 258);
  ctx.lineTo(1130, 220);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (let stalk = 0; stalk < 6; stalk += 1) {
    const x = [60, 150, 430, 520, 1256, 1214][stalk];
    const tall = 120 + (stalk % 3) * 46;
    const sway = Math.sin(clock * 0.9 + stalk * 1.7) * 15;
    ctx.strokeStyle = stalk % 2 ? 'rgba(46, 160, 128, 0.55)' : 'rgba(38, 132, 118, 0.5)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 366);
    ctx.quadraticCurveTo(x + sway * 0.3, 366 - tall * 0.5, x + sway, 366 - tall);
    ctx.stroke();
  }
}

/** The vignette of a room that is not a battle: one glowing emblem on dark water, standing for what is found there. */
export function drawScene(ctx, scene, x, y, w, h, clock) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.clip();
  const water = ctx.createLinearGradient(0, y, 0, y + h);
  water.addColorStop(0, '#0f4a66');
  water.addColorStop(1, '#061826');
  ctx.fillStyle = water;
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pulse = 0.7 + Math.sin(clock * 2) * 0.15;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.62);
  glow.addColorStop(0, `rgba(140, 240, 255, ${0.38 * pulse})`);
  glow.addColorStop(1, 'rgba(140, 240, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  const emblem = { shrine: 'pearl', merchant: 'coin', conch: 'conch', library: 'chest', whale: 'wave', campfire: 'campfire', vault: 'chest', market: 'coin' }[scene] ?? 'question';
  drawIcon(ctx, emblem, cx, cy, h * 0.46, '#ffe9a6');
  ctx.restore();
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
}


const FRAME = {
  attack: ['#6b2a22', '#26100d'],
  skill: ['#144a5a', '#0a2029'],
  power: ['#3a2460', '#170f28'],
  status: ['#2c333c', '#15181d'],
};

function wrapCached(ctx, str, maxWidth) {
  const space = ctx.measureText(' ').width;
  const lines = [[]];
  for (const word of str.split(' ')) {
    const width = ctx.measureText(word).width;
    const current = lines[lines.length - 1];
    if (current.length && current.reduce((sum, entry) => sum + entry.width, 0) + space * current.length + width > maxWidth) lines.push([]);
    lines[lines.length - 1].push({ word, width });
  }
  return lines.map((words) => ({ words, space }));
}

function richTextLines(ctx, lines, cx, top, lineHeight, colors) {
  lines.forEach((line, index) => {
    const total = line.words.reduce((sum, entry) => sum + entry.width, 0) + line.space * (line.words.length - 1);
    let x = cx - total / 2;
    ctx.textAlign = 'left';
    for (const entry of line.words) {
      ctx.fillStyle = /^\d+$/.test(entry.word) ? colors.number : KEYWORDS[entry.word] ? colors.word : '#e9f3fa';
      ctx.fillText(entry.word, x, top + index * lineHeight);
      x += entry.width + line.space;
    }
  });
}

function text(ctx, str, x, y, size, color, { weight = 700, align = 'left', baseline = 'alphabetic', maxWidth, family = FONT.ui } = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y, maxWidth);
}

/** A card as it lies on the table: its frame by type, cost, name, emblem, type line and what it does. */
export function drawCardFace(ctx, inst, x, y, w, h, state = {}) {
  const def = CARDS[inst.id];
  const k = w / 176;
  const tint = PALETTE[def.type] ?? PALETTE.status;
  const cost = cardCost(inst);
  const playable = state.playable !== false;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 16 * k;
  ctx.shadowOffsetY = 6 * k;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 12 * k);
  ctx.fillStyle = '#0b1622';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.roundRect(4 * k, 4 * k, w - 8 * k, h - 8 * k, 9 * k);
  const frame = ctx.createLinearGradient(0, 0, 0, h);
  frame.addColorStop(0, FRAME[def.type][0]);
  frame.addColorStop(1, FRAME[def.type][1]);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.lineWidth = 2 * k;
  ctx.strokeStyle = inst.up ? PALETTE.gold : tint;
  ctx.stroke();
  if (inst.up) {
    ctx.beginPath();
    ctx.roundRect(8 * k, 8 * k, w - 16 * k, h - 16 * k, 6 * k);
    ctx.strokeStyle = 'rgba(255, 211, 107, 0.4)';
    ctx.lineWidth = k;
    ctx.stroke();
  }

  if (cost !== null) {
    ctx.beginPath();
    ctx.arc(21 * k, 21 * k, 18 * k, 0, Math.PI * 2);
    const gem = ctx.createRadialGradient(16 * k, 15 * k, 0, 21 * k, 21 * k, 18 * k);
    gem.addColorStop(0, '#a8e9ff');
    gem.addColorStop(1, '#155a86');
    ctx.fillStyle = gem;
    ctx.fill();
    ctx.lineWidth = 2 * k;
    ctx.strokeStyle = '#e6f9ff';
    ctx.stroke();
    text(ctx, String(cost), 21 * k, 22 * k, 22 * k, '#062033', { weight: 900, align: 'center', baseline: 'middle' });
  }
  const name = cardName(inst);
  text(ctx, name, w / 2 + 7 * k, 53 * k, (name.length > 12 ? 15.5 : 18) * k, inst.up ? PALETTE.gold : '#f4fbff', { weight: 800, align: 'center', maxWidth: w - 22 * k });

  const top = 62 * k;
  const artHeight = 70 * k;
  ctx.beginPath();
  ctx.roundRect(14 * k, top, w - 28 * k, artHeight, 7 * k);
  const well = ctx.createRadialGradient(w / 2, top + artHeight / 2, 0, w / 2, top + artHeight / 2, artHeight * 0.85);
  well.addColorStop(0, `${tint}66`);
  well.addColorStop(1, '#050b12');
  ctx.fillStyle = well;
  ctx.fill();
  ctx.strokeStyle = `${tint}77`;
  ctx.lineWidth = k;
  ctx.stroke();
  drawIcon(ctx, def.icon, w / 2, top + artHeight / 2, 46 * k, tint);

  text(ctx, `${def.type.toUpperCase()}${def.exhaust ? ' · EXHAUST' : ''}`, w / 2, 150 * k, 10.5 * k, tint, { weight: 700, align: 'center' });
  const words = cardText(inst);
  let size = 15 * k;
  let lines = [];
  for (; size >= 10.5 * k; size -= 0.5 * k) {
    ctx.font = `600 ${size}px ${FONT.ui}`;
    lines = wrapCached(ctx, words, w - 28 * k);
    if (lines.length * (size * 1.3) <= h - 170 * k) break;
  }
  richTextLines(ctx, lines, w / 2, 167 * k, size * 1.3, { number: PALETTE.gold, word: tint });

  if (!playable) {
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 12 * k);
    ctx.fillStyle = 'rgba(30, 38, 48, 0.55)';
    ctx.fill();
  }
  ctx.restore();
}
