// Everything the screen shows, and nothing else: it paints, and notes what can be clicked.
import { VIEW, HAND, PLAYER_POS, ENEMY_SLOTS, PALETTE, FONT } from './config.js';
import { CARDS, cardCost, cardName } from './cards.js';
import { ENEMIES } from './enemies.js';
import { STATUS_INFO, currentMove } from './combat.js';
import { RELICS } from './relics.js';
import { ROOMS, nodeAt, reachable } from './map.js';
import { drawSea, drawCreature, drawIcon, drawCardFace, drawScene } from './art.js';

const regions = [];
const hit = (id, x, y, w, h) => regions.push({ id, x, y, w, h });

/** The damage a creature's blow would do right now, as the intent above it shows. */
function incoming(combat, enemy, base) {
  let damage = base + enemy.statuses.strength;
  if (enemy.statuses.weak > 0) damage = Math.floor(damage * 0.75);
  if (combat.player.statuses.vulnerable > 0) damage = Math.floor(damage * 1.5);
  return Math.max(0, damage);
}

/** How each kind of intent is drawn above a creature, and the figure it carries. */
const INTENT_LOOK = {
  attack: { icon: 'slash', color: PALETTE.attack, figure: (part, combat, enemy) => String(incoming(combat, enemy, part.n)) },
  multi: { icon: 'slash', color: PALETTE.attack, figure: (part, combat, enemy) => `${incoming(combat, enemy, part.n)}×${part.times}` },
  block: { icon: 'shield', color: PALETTE.block, figure: (part) => String(part.n) },
  buff: { icon: 'strong', color: PALETTE.buff, figure: (part) => `+${part.n}` },
  debuff: { icon: 'weak', color: PALETTE.debuff, figure: (part) => String(part.n) },
  heal: { icon: 'heal', color: PALETTE.heal, figure: (part) => `+${part.n}` },
  curse: { icon: 'silt', color: PALETTE.dim, figure: () => '' },
};

/** The Tidebinder's powers, in play for the rest of a battle. */
const POWER_LOOK = {
  energy: { icon: 'heart', label: 'Energy' },
  strength: { icon: 'strong', label: 'Strength' },
  weakAll: { icon: 'note', label: 'Song' },
  draw: { icon: 'pearl', label: 'Insight' },
  endBlock: { icon: 'coat', label: 'Coat' },
  nextBlock: { icon: 'veil', label: 'Veil' },
};


function label(ctx, str, x, y, size, color, { weight = 700, align = 'left', baseline = 'alphabetic', maxWidth, family = FONT.ui } = {}) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y, maxWidth);
}

function wrapLines(ctx, str, maxWidth, size, weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT.ui}`;
  const space = ctx.measureText(' ').width;
  const lines = [[]];
  for (const word of str.split(' ')) {
    const width = ctx.measureText(word).width;
    const current = lines[lines.length - 1];
    if (current.length && current.reduce((sum, entry) => sum + entry.width, 0) + space * current.length + width > maxWidth) lines.push([]);
    lines[lines.length - 1].push({ word, width });
  }
  return lines.map((words) => words.map((entry) => entry.word).join(' '));
}

function paragraph(ctx, str, x, y, maxWidth, size, color, lineHeight, weight = 600) {
  wrapLines(ctx, str, maxWidth, size, weight).forEach((line, index) => label(ctx, line, x, y + index * lineHeight, size, color, { weight }));
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel, edge = 'rgba(127, 216, 245, 0.45)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

function button(ctx, app, id, x, y, w, h, str, { size = 18, tint = '#1d6f93', enabled = true } = {}) {
  const hot = enabled && app.hover === id;
  ctx.save();
  if (hot) {
    ctx.shadowColor = 'rgba(110, 230, 255, 0.65)';
    ctx.shadowBlur = 18;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  const fill = ctx.createLinearGradient(0, y, 0, y + h);
  fill.addColorStop(0, hot ? '#46c0e2' : enabled ? tint : '#243746');
  fill.addColorStop(1, hot ? '#1a7fa6' : enabled ? '#0f4058' : '#152430');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = enabled ? (hot ? '#d6f6ff' : '#7fd8f5') : '#3b5062';
  ctx.stroke();
  label(ctx, str, x + w / 2, y + h / 2 + 1, size, enabled ? '#f2fbff' : '#7f93a3', { align: 'center', baseline: 'middle', weight: 800 });
  if (enabled) hit(id, x, y, w, h);
}

function heading(ctx, str, y = 108, color = PALETTE.ink, size = 44) {
  ctx.save();
  ctx.shadowColor = 'rgba(60, 200, 255, 0.7)';
  ctx.shadowBlur = 22;
  label(ctx, str, 640, y, size, color, { align: 'center', family: FONT.title, weight: 700 });
  ctx.restore();
}

function optionRow(ctx, app, id, x, y, w, title, hint, enabled = true) {
  const hot = enabled && app.hover === id;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 58, 14);
  ctx.fillStyle = hot ? 'rgba(40, 120, 160, 0.95)' : enabled ? 'rgba(12, 48, 70, 0.95)' : 'rgba(20, 34, 46, 0.9)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hot ? '#d6f6ff' : enabled ? 'rgba(127, 216, 245, 0.6)' : 'rgba(120, 140, 160, 0.35)';
  ctx.stroke();
  label(ctx, title, x + 22, y + 24, 18, enabled ? PALETTE.ink : '#7f93a3', { weight: 800 });
  label(ctx, hint, x + 22, y + 44, 14, enabled ? PALETTE.dim : '#5c6f80', { weight: 600 });
  if (enabled) hit(id, x, y, w, 58);
}

function badge(ctx, icon, color, value, cx, cy, radius) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0a2233';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawIcon(ctx, icon, cx, cy, radius * 1.1, color);
  label(ctx, value, cx, cy + 1, radius * 0.95, '#062033', { align: 'center', baseline: 'middle', weight: 900 });
}

function relicGem(ctx, relicId, x, y, radius) {
  const relic = RELICS[relicId];
  const tone = relic.rarity === 'rare' ? '#ffb3f0' : relic.rarity === 'uncommon' ? '#7fdcff' : '#6fa3bd';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0f334a';
  ctx.fill();
  ctx.lineWidth = Math.max(2, radius * 0.12);
  ctx.strokeStyle = tone;
  ctx.stroke();
  drawIcon(ctx, relic.icon, x, y, radius * 1.25, tone);
}

function relicOffer(ctx, app, relicId, x, y, w, h, { id = null, price = null, affordable = true, sold = false } = {}) {
  const relic = RELICS[relicId];
  const hot = id && !sold && app.hover === id;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = hot ? 'rgba(30, 96, 128, 0.95)' : 'rgba(10, 38, 56, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hot ? '#d6f6ff' : relic.rarity === 'rare' ? '#ffb3f0' : relic.rarity === 'uncommon' ? '#7fdcff' : 'rgba(127, 216, 245, 0.55)';
  ctx.stroke();
  relicGem(ctx, relicId, x + 44, y + h / 2, 30);
  label(ctx, relic.name, x + 88, y + 30, 18, PALETTE.ink, { weight: 800, maxWidth: w - 160 });
  if (price !== null) label(ctx, sold ? 'Sold' : `${price} Gold`, x + w - 14, y + 30, 15, sold ? '#7f93a3' : affordable ? PALETTE.gold : PALETTE.hp, { align: 'right', weight: 800 });
  paragraph(ctx, relic.text, x + 88, y + 56, w - 108, 13.5, PALETTE.dim, 18);
  if (id && !sold) hit(id, x, y, w, h);
}

function cardGrid(ctx, app, cards, { top, perRow, w = 124, h = 175, gap = 12, pick = null }) {
  const left = 640 - (perRow * w + (perRow - 1) * gap) / 2;
  const rows = Math.ceil(cards.length / perRow);
  const room = (698 - top) / Math.max(1, rows);
  const step = Math.min(h + gap, room);
  cards.forEach((card, index) => {
    const eligible = pick ? (pick === 'upgrade' ? !card.up && !CARDS[card.id].unplayable : true) : true;
    const x = left + (index % perRow) * (w + gap);
    const y = top + Math.floor(index / perRow) * step;
    drawCardFace(ctx, card, x, y, w, h, { playable: eligible });
    if (pick && eligible) hit(`pick:${card.uid}`, x, y, w, h);
  });
}

const byType = (a, b) => 'attack skill power status'.indexOf(CARDS[a.id].type) - 'attack skill power status'.indexOf(CARDS[b.id].type) || cardName(a).localeCompare(cardName(b));

/** A few cards that show what a deck is like: one attack, one skill, one power, and round again. */
function showcase(deck, count) {
  const groups = ['attack', 'skill', 'power', 'status'].map((type) => deck.filter((card) => CARDS[card.id].type === type));
  const shown = [];
  for (let round = 0; shown.length < Math.min(count, deck.length) && round < 40; round += 1) {
    for (const group of groups) if (group[round]) shown.push(group[round]);
  }
  return shown.slice(0, count);
}


const between = (app, effect) => app.clock >= effect.at && app.clock < effect.at + effect.dur;
const phase = (app, effect) => Math.min(1, Math.max(0, (app.clock - effect.at) / effect.dur));

function anchorOf(combat, side, index) {
  if (side === 'player') return { x: PLAYER_POS.x, y: PLAYER_POS.y, size: 196 };
  const slots = ENEMY_SLOTS[Math.min(3, combat.enemies.length)] ?? ENEMY_SLOTS[1];
  const slot = slots[index] ?? slots[slots.length - 1];
  return { x: slot.x, y: slot.y, size: ENEMIES[combat.enemies[index].id].size };
}

function flashOf(app, index) {
  return app.fx.reduce((top, effect) => (effect.kind === 'flash' && effect.index === index && between(app, effect) ? Math.max(top, 1 - phase(app, effect)) : top), 0);
}

function offsetOf(app, index) {
  return app.fx.reduce((top, effect) => (effect.kind === 'lunge' && effect.index === index && between(app, effect) ? Math.max(top, Math.sin(phase(app, effect) * Math.PI) * 64) : top), 0);
}

function shaking(app) {
  return app.fx.reduce((sum, effect) => (effect.kind === 'shake' && between(app, effect) ? sum + effect.power * (1 - phase(app, effect)) : sum), 0);
}

function drawEffects(ctx, app, combat) {
  for (const effect of app.fx) {
    if (!between(app, effect)) continue;
    const progress = phase(app, effect);
    const at = effect.side ? anchorOf(combat, effect.side, effect.index) : null;
    if (effect.kind === 'text') {
      const size = 32 * (progress < 0.12 ? 1.5 - (progress / 0.12) * 0.5 : 1);
      ctx.save();
      ctx.globalAlpha = progress < 0.6 ? 1 : 1 - (progress - 0.6) / 0.4;
      ctx.font = `900 ${size}px ${FONT.ui}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#04121d';
      ctx.lineJoin = 'round';
      const y = at.y - at.size * (effect.side === 'player' ? 1.2 : 0.62) - progress * 54;
      const x = at.x;
      ctx.strokeText(effect.text, x, y);
      ctx.fillStyle = effect.color;
      ctx.fillText(effect.text, x, y);
      ctx.restore();
    } else if (effect.kind === 'slash') {
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.translate(at.x, at.y - at.size * 0.5);
      ctx.rotate(-0.6 + effect.index * 0.9);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      for (const [offset, width] of [[-18, 5], [0, 9], [20, 4]]) {
        ctx.lineWidth = width * (1 - progress * 0.5);
        ctx.beginPath();
        ctx.moveTo(-at.size * 0.5, offset);
        ctx.lineTo(at.size * 0.5, offset - 30);
        ctx.stroke();
      }
      ctx.restore();
    } else if (effect.kind === 'burst') {
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6 * (1 - progress) + 1;
      const cy = at.y - at.size * 0.45;
      ctx.beginPath();
      ctx.arc(at.x, cy, 10 + progress * at.size * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#dff8ff';
      for (let spark = 0; spark < 10; spark += 1) {
        const angle = spark * Math.PI / 5 + effect.index;
        const reach = progress * at.size * 0.75;
        ctx.beginPath();
        ctx.arc(at.x + Math.cos(angle) * reach, cy + Math.sin(angle) * reach, 5 * (1 - progress), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (effect.kind === 'ring' || effect.kind === 'cast') {
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.85;
      ctx.strokeStyle = effect.color ?? PALETTE.player;
      ctx.lineWidth = 5 * (1 - progress) + 1;
      ctx.beginPath();
      ctx.arc(at.x, at.y - at.size * 0.5, 18 + progress * (effect.kind === 'cast' ? 120 : 80), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (effect.kind === 'banner') {
      ctx.save();
      ctx.globalAlpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
      label(ctx, effect.text, 640, 210, 54, '#ffffff', { align: 'center', baseline: 'middle', weight: 900 });
      ctx.restore();
    }
  }
}

/** Turns what just happened into effects, log lines and sounds. `combat` names the fighters for the log. */
export function announce(app, events, combat) {
  let at = app.clock + 0.02;
  const add = (effect) => app.fx.push({ at, ...effect });
  const say = (line) => {
    app.log.push(line);
    if (app.log.length > 6) app.log.shift();
  };
  const name = (index) => combat.enemies[index]?.name ?? 'It';
  for (const event of events) {
    switch (event.type) {
      case 'turn': add({ kind: 'banner', dur: 0.7, text: `TURN ${event.turn}` }); at += 0.1; break;
      case 'play': add({ kind: 'cast', side: 'player', index: -1, dur: 0.45 }); say(`You play ${cardName(event)}.`); at += 0.2; break;
      case 'damage':
        if (event.side === 'player') {
          app.fx.push({ kind: 'lunge', index: event.from, dur: 0.3, at: at - 0.12 });
          add({ kind: 'flash', side: 'player', index: -1, dur: 0.25 });
          add({ kind: 'shake', dur: 0.3, power: Math.min(14, 4 + event.lost * 0.5) });
          add({ kind: 'text', side: 'player', index: -1, dur: 0.9, text: event.lost > 0 ? `-${event.lost}` : 'Blocked', color: event.lost > 0 ? PALETTE.hp : PALETTE.block });
          say(`You take ${event.lost}${event.blocked ? ` (${event.blocked} blocked)` : ''}.`);
        } else {
          add({ kind: 'flash', side: 'enemy', index: event.index, dur: 0.25 });
          add({ kind: 'slash', side: 'enemy', index: event.index, dur: 0.26 });
          add({ kind: 'shake', dur: 0.25, power: Math.min(12, 2 + event.lost * 0.4) });
          add({ kind: 'text', side: 'enemy', index: event.index, dur: 0.95, text: event.lost > 0 ? `-${event.lost}` : 'Blocked', color: '#ffffff' });
          say(`${name(event.index)} takes ${event.lost}${event.blocked ? ` (${event.blocked} blocked)` : ''}.`);
        }
        at += 0.3;
        break;
      case 'block':
        add({ kind: 'ring', side: 'player', index: -1, dur: 0.5, color: PALETTE.block });
        at += 0.1;
        break;
      case 'heal':
        if (event.amount > 0) {
          add({ kind: 'text', side: 'player', index: -1, dur: 0.9, text: `+${event.amount} HP`, color: PALETTE.heal });
          add({ kind: 'ring', side: 'player', index: -1, dur: 0.5, color: PALETTE.heal });
        }
        at += 0.1;
        break;
      case 'energy': add({ kind: 'text', side: 'player', index: -1, dur: 1, text: `+${event.amount} Energy`, color: PALETTE.gold }); at += 0.1; break;
      case 'status': {
        const info = STATUS_INFO[event.key];
        const color = info.good ? PALETTE.buff : event.key === 'poison' ? PALETTE.poison : PALETTE.debuff;
        add({ kind: 'text', side: event.side, index: event.index, dur: 1, text: `${info.label} ${event.amount > 0 ? '+' : ''}${event.amount}`, color });
        at += 0.12;
        break;
      }
      case 'power': add({ kind: 'ring', side: 'player', index: -1, dur: 0.7, color: PALETTE.power }); at += 0.15; break;
      case 'kill': add({ kind: 'burst', side: 'enemy', index: event.index, dur: 0.7 }); say(`${name(event.index)} is defeated.`); at += 0.2; break;
      case 'move': say(`${name(event.index)} uses ${event.label}.`); at += 0.12; break;
      case 'curse': say('A Silt card drops into your discard pile.'); at += 0.05; break;
      case 'cleanse': say('Your debuffs wash away.'); at += 0.1; break;
      case 'win': say('Victory.'); at += 0.2; break;
      case 'lose': say('You fall to the deep.'); at += 0.2; break;
      default: at += 0.04;
    }
  }
}


function drawTitle(ctx, app) {
  const now = app.clock;
  ctx.save();
  ctx.globalAlpha = 0.16;
  drawCreature(ctx, 'leviathan', 1040, 420 + Math.sin(now * 0.5) * 12, 430, now, 0, false);
  ctx.restore();
  drawCreature(ctx, 'tidebinder', 250, 610, 250, now, 0, true);
  ctx.save();
  ctx.font = `700 116px ${FONT.title}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const tide = ctx.createLinearGradient(0, 200, 0, 310);
  tide.addColorStop(0, '#ffffff');
  tide.addColorStop(0.55, '#bff1ff');
  tide.addColorStop(1, '#3fbfe8');
  ctx.shadowColor = 'rgba(80, 220, 255, 0.8)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = tide;
  ctx.fillText('TIDEBINDER', 730, 296);
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(6, 18, 31, 0.9)';
  ctx.strokeText('TIDEBINDER', 730, 296);
  ctx.restore();
  label(ctx, 'A roguelike deckbuilder of the drowned isles', 730, 340, 22, PALETTE.ink, { align: 'center', weight: 600 });
  button(ctx, app, 'start', 610, 392, 240, 56, 'New Run', { size: 23 });
  if (app.hasSave) button(ctx, app, 'continue', 610, 464, 240, 50, 'Continue', { size: 19, tint: '#155a7a' });
  label(ctx, 'Click a card to play it, or press 1-9.  E ends your turn.  D shows your deck.  M mutes.', 730, 580, 15, PALETTE.dim, { align: 'center', weight: 600 });
}

function drawHud(ctx, app) {
  const run = app.run;
  ctx.fillStyle = 'rgba(3, 14, 26, 0.84)';
  ctx.fillRect(0, 0, VIEW.width, 54);
  ctx.fillStyle = 'rgba(120, 210, 255, 0.28)';
  ctx.fillRect(0, 54, VIEW.width, 1);
  drawIcon(ctx, 'heart', 32, 27, 26, PALETTE.hp);
  label(ctx, `${run.hp} / ${run.maxHp}`, 52, 35, 23, PALETTE.ink);
  drawIcon(ctx, 'coin', 200, 27, 24, PALETTE.gold);
  label(ctx, String(run.gold), 218, 35, 23, PALETTE.gold);
  run.relics.forEach((id, index) => {
    const x = 322 + index * 46;
    relicGem(ctx, id, x, 27, app.hover === `relic:${index}` ? 20 : 18);
    hit(`relic:${index}`, x - 21, 6, 42, 42);
  });
  const hoveredRelic = run.relics.findIndex((_, index) => app.hover === `relic:${index}`);
  if (hoveredRelic >= 0) {
    const relic = RELICS[run.relics[hoveredRelic]];
    const left = Math.max(12, Math.min(VIEW.width - 292, 322 + hoveredRelic * 46 - 130));
    panel(ctx, left, 62, 280, 70, 'rgba(4, 18, 32, 0.96)');
    label(ctx, relic.name, left + 16, 88, 16, PALETTE.ink, { weight: 800 });
    paragraph(ctx, relic.text, left + 16, 108, 248, 13.5, PALETTE.dim, 18);
  }
  const room = run.current >= 0 ? nodeAt(run.map, run.current) : null;
  label(ctx, `The Drowned Shoals  ·  Room ${room ? room.col : 0} of 8`, 1112, 24, 15, PALETTE.dim, { align: 'right', weight: 600 });
  label(ctx, room ? ROOMS[room.type].label : 'Choose your shore', 1112, 43, 13, 'rgba(159, 188, 212, 0.85)', { align: 'right', weight: 600 });
  button(ctx, app, 'deck', 1130, 11, 130, 32, `Deck ${run.deck.length}`, { size: 15 });
  const muted = app.muted;
  drawIcon(ctx, muted ? 'silt' : 'voice', 26, 694, 22, 'rgba(159, 188, 212, 0.8)');
  hit('mute', 10, 678, 32, 32);
}

function drawIntent(ctx, app, combat, enemy, x, top, wide) {
  const move = currentMove(enemy);
  const [first, ...rest] = move.parts;
  const look = INTENT_LOOK[first.kind];
  const figure = look.figure(first, combat, enemy);
  ctx.font = `800 22px ${FONT.ui}`;
  const figureWidth = figure ? ctx.measureText(figure).width : 0;
  const width = 62 + figureWidth + rest.length * 28;
  const left = x - width / 2;
  const hot = app.selected !== null && app.hover === `enemy:${enemy.index}`;
  label(ctx, move.label, x, top - 8, 13, PALETTE.dim, { align: 'center', weight: 700 });
  ctx.beginPath();
  ctx.roundRect(left, top, width, 40, 20);
  ctx.fillStyle = 'rgba(4, 16, 28, 0.92)';
  ctx.fill();
  ctx.lineWidth = hot ? 3 : 2;
  ctx.strokeStyle = hot ? '#ffffff' : look.color;
  ctx.stroke();
  drawIcon(ctx, look.icon, left + 30, top + 20, 26, look.color);
  if (figure) label(ctx, figure, left + 52, top + 21, 24, look.color, { weight: 800, baseline: 'middle' });
  rest.forEach((part, index) => {
    const extra = INTENT_LOOK[part.kind];
    drawIcon(ctx, extra.icon, left + 62 + figureWidth + index * 28, top + 20, 18, extra.color);
  });
}

function drawHealth(ctx, unit, x, y, w, tall) {
  const h = tall ? 18 : 15;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(2, 10, 18, 0.88)';
  ctx.fill();
  const share = Math.max(0, unit.hp / unit.maxHp);
  if (share > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(h - 4, (w - 4) * share), h - 4, (h - 4) / 2);
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, '#ff8492');
    fill.addColorStop(1, PALETTE.hp);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.stroke();
  label(ctx, `${unit.hp} / ${unit.maxHp}`, x + w / 2, y + h / 2 + 1, tall ? 15 : 13.5, '#ffffff', { align: 'center', baseline: 'middle', weight: 800 });
  if (unit.block > 0) badge(ctx, 'shield', PALETTE.block, String(unit.block), x + w + (tall ? 22 : 18), y + h / 2, tall ? 26 : 22);
}

/** The statuses on a fighter, as a row of chips: an emblem and a figure for each. `words` spells them out where there is room. */
function drawStatuses(ctx, unit, cx, y, words = false) {
  const active = Object.keys(STATUS_INFO).filter((key) => unit.statuses[key] > 0);
  if (!active.length) return;
  ctx.font = `800 ${words ? 13.5 : 13}px ${FONT.ui}`;
  const chips = active.map((key) => {
    const info = STATUS_INFO[key];
    const color = info.good ? PALETTE.buff : key === 'poison' ? PALETTE.poison : PALETTE.debuff;
    const text = words ? `${info.label} ${unit.statuses[key]}` : String(unit.statuses[key]);
    return { key, color, text, width: (words ? 30 : 26) + ctx.measureText(text).width };
  });
  const total = chips.reduce((sum, chip) => sum + chip.width, 0) + (chips.length - 1) * 6;
  let x = cx - total / 2;
  for (const chip of chips) {
    ctx.beginPath();
    ctx.roundRect(x, y, chip.width, 24, 12);
    ctx.fillStyle = 'rgba(4, 16, 28, 0.88)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = chip.color;
    ctx.stroke();
    drawIcon(ctx, STATUS_INFO[chip.key].icon, x + 13, y + 12, 15, chip.color);
    label(ctx, chip.text, x + (words ? 25 : 23), y + 13, 13, chip.color, { weight: 800, baseline: 'middle' });
    x += chip.width + 6;
  }
}

function drawPowers(ctx, combat, x0, y, left = false) {
  const powers = Object.keys(combat.player.powers).filter((key) => POWER_LOOK[key] && combat.player.powers[key] > 0);
  if (!powers.length) return;
  const chipW = 96;
  let x = x0;
  if (left) label(ctx, 'IN PLAY', x0, y - 8, 10.5, PALETTE.power, { weight: 800 });
  for (const key of powers) {
    ctx.beginPath();
    ctx.roundRect(x, y, chipW, 24, 12);
    ctx.fillStyle = 'rgba(52, 24, 90, 0.9)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = PALETTE.power;
    ctx.stroke();
    drawIcon(ctx, POWER_LOOK[key].icon, x + 14, y + 12, 15, PALETTE.power);
    label(ctx, `${POWER_LOOK[key].label} ${combat.player.powers[key]}`, x + 26, y + 13, 12.5, '#e3c8ff', { weight: 800, baseline: 'middle' });
    x += chipW + 6;
  }
}

/** What a creature's announced move will do, in words a player reads before it lands. */
function moveText(combat, enemy) {
  return currentMove(enemy).parts
    .map((part) => {
      if (part.kind === 'attack') return `attacks for ${incoming(combat, enemy, part.n)}`;
      if (part.kind === 'multi') return `attacks ${incoming(combat, enemy, part.n)}×${part.times}`;
      if (part.kind === 'block') return `gains ${part.n} Block`;
      if (part.kind === 'buff') return `gains ${part.n} ${STATUS_INFO[part.status].label}`;
      if (part.kind === 'debuff') return `applies ${part.n} ${STATUS_INFO[part.status].label}`;
      if (part.kind === 'heal') return `heals ${part.n} HP`;
      if (part.kind === 'curse') return `adds ${part.n} Silt to your discard pile`;
      return '';
    })
    .filter(Boolean)
    .join(', ');
}

/** An elite or a boss: one banner under the top bar with its name, its move in words, its health and its statuses. */
function drawBigBanner(ctx, app, combat, enemy, elite) {
  panel(ctx, 306, 58, 700, 110, '#061420', elite ? 'rgba(255, 120, 190, 0.55)' : 'rgba(255, 190, 110, 0.6)');
  label(ctx, enemy.name, 330, 90, 23, PALETTE.ink, { weight: 800, maxWidth: 330 });
  label(ctx, elite ? 'ELITE' : 'BOSS', 330, 110, 11, elite ? '#ff9ac2' : '#ffc247', { weight: 800 });
  label(ctx, moveText(combat, enemy), 330, 152, 15, PALETTE.dim, { weight: 600, maxWidth: 330 });
  drawHealth(ctx, enemy, 560, 92, 260, false);
  drawStatuses(ctx, enemy, 700, 130);
}

function handLayout(app) {
  const hand = app.run.room.combat.hand;
  const count = hand.length;
  const span = HAND.right - HAND.left - HAND.cardW;
  const gap = count > 1 ? Math.min(HAND.gap, span / (count - 1)) : 0;
  const start = HAND.centerX - HAND.cardW / 2 - (gap * (count - 1)) / 2;
  const top = VIEW.height - HAND.bottom - HAND.cardH;
  return hand.map((inst, index) => {
    const hovered = app.pointer.inside && app.hover === `card:${index}`;
    const lift = app.selected === index ? 46 : hovered ? 30 : 0;
    return { inst, x: start + index * gap, y: top - lift, hovered };
  });
}

function drawHand(ctx, app) {
  const combat = app.run.room.combat;
  const cards = handLayout(app);
  const order = cards.map((_, index) => index).sort((a, b) => Number(cards[a].hovered) - Number(cards[b].hovered));
  for (const index of order) {
    const { inst, x, y } = cards[index];
    const cost = cardCost(inst);
    drawCardFace(ctx, inst, x, y, HAND.cardW, HAND.cardH, { playable: !combat.over && cost !== null && cost <= combat.energy });
    if (app.selected === index) {
      ctx.beginPath();
      ctx.roundRect(x - 4, y - 4, HAND.cardW + 8, HAND.cardH + 8, 15);
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.gold;
      ctx.stroke();
    }
    hit(`card:${index}`, x, y, HAND.cardW, HAND.cardH);
  }
}

function drawEnergy(ctx, app) {
  const combat = app.run.room.combat;
  const cx = 98;
  const cy = 598;
  const radius = 50 * (1 + Math.sin(app.clock * 2.4) * 0.025);
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.5, cx, cy, radius * 1.7);
  halo.addColorStop(0, 'rgba(90, 220, 255, 0.45)');
  halo.addColorStop(1, 'rgba(90, 220, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  const orb = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
  orb.addColorStop(0, '#cdf5ff');
  orb.addColorStop(0.55, '#3fbfe8');
  orb.addColorStop(1, '#0f5c8a');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#e9fbff';
  ctx.stroke();
  label(ctx, `${combat.energy}/${combat.energyMax}`, cx, cy - 3, 27, '#05283d', { align: 'center', baseline: 'middle', weight: 900 });
  label(ctx, 'ENERGY', cx, cy + 23, 11.5, 'rgba(5, 40, 61, 0.9)', { align: 'center', baseline: 'middle', weight: 800 });
}

function pileButton(ctx, app, id, name, count, y) {
  const hovered = app.hover === id;
  const x = 1128;
  ctx.beginPath();
  ctx.roundRect(x, y, 132, 36, 18);
  ctx.fillStyle = hovered ? 'rgba(40, 110, 150, 0.92)' : 'rgba(9, 36, 56, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hovered ? '#bff1ff' : 'rgba(127, 216, 245, 0.6)';
  ctx.stroke();
  drawIcon(ctx, 'map', x + 22, y + 18, 18, hovered ? '#ffffff' : PALETTE.dim);
  label(ctx, `${name} ${count}`, x + 40, y + 19, 15, PALETTE.ink, { baseline: 'middle', weight: 700 });
  hit(id, x, y, 132, 36);
}

function drawCombat(ctx, app) {
  const run = app.run;
  const combat = run.room.combat;
  const now = app.clock;
  const slots = ENEMY_SLOTS[Math.min(3, combat.enemies.length)] ?? ENEMY_SLOTS[1];

  app.log.slice(-2).forEach((line, index, shown) => {
    label(ctx, line, 22, 80 + index * 19, 14.5, `rgba(233, 243, 250, ${0.55 + 0.45 * ((index + 1) / shown.length)})`, { weight: 600, maxWidth: 470 });
  });
  if (app.selected !== null && CARDS[combat.hand[app.selected].id].target) label(ctx, 'Choose a target', 640, 150, 17, PALETTE.gold, { align: 'center', weight: 800 });

  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    const def = ENEMIES[enemy.id];
    const slot = slots[enemy.index] ?? slots[slots.length - 1];
    const x = slot.x - offsetOf(app, enemy.index);
    const y = slot.y + (def.size >= 280 ? (def.size >= 300 ? 118 : 52) : 0);
    const size = def.size;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, size * 0.46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (size < 280) drawIntent(ctx, app, combat, enemy, x, y - size * 1.02 - 58);
    if (app.selected !== null && CARDS[combat.hand[app.selected].id].target) {
      ctx.beginPath();
      ctx.arc(x, y - size * 0.5, size * 0.52, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 211, 107, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -now * 40;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawCreature(ctx, def.art, x, y, size, now + enemy.index * 1.7, flashOf(app, enemy.index), false);
    if (size >= 280) drawBigBanner(ctx, app, combat, enemy, size < 300);
    else {
      drawHealth(ctx, enemy, x - 86, y + 14, 172, false);
      label(ctx, enemy.name, x, y + 47, 13, 'rgba(214, 226, 238, 0.92)', { align: 'center', weight: 700 });
      drawStatuses(ctx, enemy, x, y + 66);
    }
    hit(`enemy:${enemy.index}`, x - size * 0.52, y - size * 1.1, size * 1.04, size * 1.16);
  }

  const player = combat.player;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(PLAYER_POS.x, PLAYER_POS.y + 4, 112, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  drawCreature(ctx, 'tidebinder', PLAYER_POS.x, PLAYER_POS.y, 240, now, flashOf(app, -1), true);
  drawHealth(ctx, { hp: run.hp, maxHp: run.maxHp, block: 0 }, PLAYER_POS.x - 110, PLAYER_POS.y + 14, 220, true);
  if (player.block > 0) badge(ctx, 'shield', PALETTE.block, String(player.block), PLAYER_POS.x + 126, PLAYER_POS.y + 23, 24);
  drawStatuses(ctx, player, PLAYER_POS.x, PLAYER_POS.y + 40, true);
  drawPowers(ctx, combat, 24, 128, true);

  const shade = ctx.createLinearGradient(0, 410, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(3, 12, 20, 0)');
  shade.addColorStop(1, 'rgba(3, 12, 20, 0.6)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 410, VIEW.width, VIEW.height - 410);

  drawHand(ctx, app);
  drawEnergy(ctx, app);
  button(ctx, app, 'endTurn', 1128, 470, 132, 46, 'End Turn', { size: 19, enabled: !combat.over });
  pileButton(ctx, app, 'draw', 'Draw', combat.draw.length, 526);
  pileButton(ctx, app, 'discard', 'Discard', combat.discard.length, 568);
  if (combat.exhaust.length) pileButton(ctx, app, 'exhaust', 'Exhaust', combat.exhaust.length, 610);
  drawEffects(ctx, app, combat);
}

function drawMap(ctx, app) {
  const run = app.run;
  const map = run.map;
  const now = app.clock;
  heading(ctx, 'The Drowned Shoals', 100, PALETTE.ink, 42);
  label(ctx, run.current < 0 ? 'Eight rooms lie between you and the Leviathan. Choose where the descent begins.' : 'Choose the next room', 640, 128, 17, PALETTE.dim, { align: 'center', weight: 600 });

  const open = new Set(reachable(run.map, run.current).map((room) => room.id));
  const walked = new Set(run.path);
  for (const room of map.nodes) {
    for (const id of room.next) {
      const to = map.nodes[id];
      const done = walked.has(room.id) && walked.has(id);
      const next = (room.id === run.current || (run.current < 0 && room.col === 1)) && open.has(id);
      ctx.beginPath();
      ctx.moveTo(room.x, room.y);
      ctx.quadraticCurveTo((room.x + to.x) / 2, (room.y + to.y) / 2 - 16, to.x, to.y);
      ctx.setLineDash(done || next ? [] : [5, 9]);
      ctx.lineDashOffset = next ? -now * 26 : 0;
      ctx.lineWidth = done ? 5 : next ? 4 : 2.5;
      ctx.strokeStyle = done ? '#ffe7a8' : next ? 'rgba(140, 240, 255, 0.95)' : 'rgba(160, 210, 235, 0.32)';
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  for (const room of map.nodes) {
    const info = ROOMS[room.type];
    const isOpen = open.has(room.id);
    const here = room.id === run.current;
    const done = walked.has(room.id) && !here;
    const hovered = app.hover === `map:${room.id}`;
    const pulse = isOpen ? 1 + Math.sin(now * 4 + room.id) * 0.08 : 1;
    if (isOpen) {
      const halo = ctx.createRadialGradient(room.x, room.y - 6, 4, room.x, room.y - 6, 44);
      halo.addColorStop(0, 'rgba(140, 240, 255, 0.55)');
      halo.addColorStop(1, 'rgba(140, 240, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(room.x, room.y - 6, 44, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(room.x, room.y, 24 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#55636f' : '#d9b77a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#06121f';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(room.x, room.y - 8, 15 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#2a343d' : info.color;
    ctx.fill();
    ctx.strokeStyle = hovered || isOpen ? '#ffffff' : '#06121f';
    ctx.lineWidth = isOpen ? 3 : 2;
    ctx.stroke();
    drawIcon(ctx, info.icon, room.x, room.y - 8, 19, done ? '#7c8893' : '#06121f');
    if (here) {
      ctx.beginPath();
      ctx.arc(room.x, room.y - 8, 30, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe7a8';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -now * 20;
      ctx.stroke();
      ctx.setLineDash([]);
      drawCreature(ctx, 'tidebinder', room.x, room.y + 2, 62, now, 0, true);
    }
    if (isOpen || here || room.type === 'boss') label(ctx, info.label, room.x, room.y + 34, 12.5, isOpen ? '#eafcff' : PALETTE.dim, { align: 'center', weight: 800 });
    if (isOpen) hit(`map:${room.id}`, room.x - 28, room.y - 36, 56, 58);
  }

  let left = 236;
  for (const info of Object.values(ROOMS)) {
    drawIcon(ctx, info.icon, left, 676, 18, info.color);
    label(ctx, info.label, left + 14, 681, 13.5, PALETTE.dim, { weight: 700 });
    left += 120;
  }
}

function drawReward(ctx, app) {
  const run = app.run;
  const room = run.room;
  heading(ctx, room.kind === 'boss' ? 'The Leviathan Is Bound' : room.kind === 'elite' ? 'Elite Defeated' : 'Battle Won');
  drawIcon(ctx, 'coin', 566, 160, 26, PALETTE.gold);
  label(ctx, `+${room.gold} Gold`, 586, 168, 22, PALETTE.gold);
  label(ctx, 'Add a card to your deck', 700, 212, 18, PALETTE.ink, { align: 'center', weight: 700 });
  const gap = 206;
  const start = 700 - ((room.cards.length - 1) * gap) / 2 - HAND.cardW / 2;
  room.cards.forEach((inst, index) => {
    const x = start + index * gap;
    const y = 232 - (app.hover === `reward:${index}` ? 18 : 0);
    drawCardFace(ctx, inst, x, y, HAND.cardW, HAND.cardH, {});
    hit(`reward:${index}`, x, y, HAND.cardW, HAND.cardH);
  });
  button(ctx, app, 'skip', 626, 514, 148, 42, 'Skip', { size: 17 });
  if (room.relic) {
    label(ctx, 'Relic found', 150, 212, 18, PALETTE.ink, { align: 'center', weight: 700 });
    relicOffer(ctx, app, room.relic, 20, 232, 260, 96);
  }
}

function drawEvent(ctx, app) {
  const { event } = app.run.room;
  panel(ctx, 230, 84, 820, 500);
  drawScene(ctx, event.scene, 254, 108, 250, 190, app.clock);
  label(ctx, event.title, 536, 142, 34, PALETTE.ink, { family: FONT.title, weight: 700 });
  paragraph(ctx, event.text, 536, 182, 484, 17, PALETTE.ink, 26);
  event.options.forEach((option, index) => {
    const payable = (option.effect?.goldCost ?? 0) <= app.run.gold;
    optionRow(ctx, app, `event:${index}`, 254, 322 + index * 72, 772, option.label, option.hint, payable);
  });
}

function drawRest(ctx, app) {
  const run = app.run;
  panel(ctx, 230, 84, 820, 470);
  drawScene(ctx, 'campfire', 254, 108, 250, 190, app.clock);
  label(ctx, 'A Warm Vent', 536, 142, 34, PALETTE.ink, { family: FONT.title, weight: 700 });
  paragraph(ctx, 'Hot water rises from a crack in the rock. There is time to bind a card to the tide, or simply to rest.', 536, 182, 484, 17, PALETTE.ink, 26);
  const canBind = run.deck.some((card) => !card.up && !CARDS[card.id].unplayable);
  const rest = Math.round(run.maxHp * 0.3);
  optionRow(ctx, app, 'rest:heal', 254, 292, 772, 'Rest', `Heal ${rest} HP  (${run.hp} / ${run.maxHp} now)`, run.hp < run.maxHp);
  optionRow(ctx, app, 'rest:upgrade', 254, 364, 772, 'Bind a card', 'Upgrade one card in your deck', canBind);
  optionRow(ctx, app, 'rest:leave', 254, 436, 772, 'Move on', 'Nothing happens');
}

function drawShop(ctx, app) {
  const run = app.run;
  const shop = run.room;
  heading(ctx, 'The Shipwreck Market', 96, PALETTE.ink, 40);
  drawIcon(ctx, 'coin', 548, 132, 22, PALETTE.gold);
  label(ctx, `${run.gold} Gold`, 566, 139, 20, PALETTE.gold);
  shop.cards.forEach((item, index) => {
    const w = 154;
    const h = 217;
    const x = 34 + index * 182;
    const y = 158 - (app.hover === `shopcard:${index}` ? 12 : 0);
    drawCardFace(ctx, item.card, x, y, w, h, { playable: !item.sold });
    const affordable = !item.sold && run.gold >= item.price;
    label(ctx, item.sold ? 'Sold' : `${item.price} Gold`, x + w / 2, y + h + 30, 16, item.sold ? '#7f93a3' : affordable ? PALETTE.gold : PALETTE.hp, { align: 'center', weight: 800 });
    if (!item.sold) hit(`shopcard:${index}`, x, y, w, h);
  });
  shop.relics.forEach((item, index) => {
    relicOffer(ctx, app, item.id, 956, 150 + index * 122, 300, 108, { id: `shoprelic:${index}`, price: item.price, affordable: run.gold >= item.price, sold: item.sold });
  });
  const removal = shop.removal;
  button(ctx, app, 'shopremove', 956, 400, 300, 46, removal.used ? 'Card removal: sold' : `Remove a card  ·  ${removal.price} Gold`, { size: 16, enabled: !removal.used && run.gold >= removal.price });
  button(ctx, app, 'leave', 956, 470, 300, 46, 'Leave the market', { size: 17, tint: '#155a7a' });
}

function drawTreasure(ctx, app) {
  const room = app.run.room;
  heading(ctx, 'A Coral Vault', 108, PALETTE.ink, 44);
  label(ctx, 'Something is wedged in the coral. Take one relic.', 640, 144, 18, PALETTE.dim, { align: 'center', weight: 600 });
  room.relics.forEach((id, index) => {
    const x = 290 + index * 400;
    const y = 214 - (app.hover === `treasure:${index}` ? 10 : 0);
    relicOffer(ctx, app, id, x, y, 300, 150, { id: `treasure:${index}` });
  });
}

function drawOver(ctx, app) {
  const run = app.run;
  const won = run.over === 'victory';
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255, 211, 107, 0.8)' : 'rgba(255, 79, 102, 0.7)';
  ctx.shadowBlur = 30;
  label(ctx, won ? 'THE TIDE IS BOUND' : 'LOST TO THE DEEP', 640, 104, 62, won ? PALETTE.gold : PALETTE.hp, { align: 'center', family: FONT.title, weight: 700 });
  ctx.restore();
  label(ctx, won ? 'The Drowned Leviathan sinks, and the Shoals fall still.' : `The Shoals keep you, ${run.stats.rooms} rooms into the descent.`, 640, 140, 19, PALETTE.ink, { align: 'center', weight: 600 });
  const stats = [['Rooms', run.stats.rooms], ['Battles', run.stats.battles], ['Turns', run.stats.turns], ['Gold won', run.stats.goldEarned], ['Cards played', run.stats.cardsPlayed]];
  stats.forEach(([name, value], index) => {
    const x = 640 + (index - (stats.length - 1) / 2) * 190;
    label(ctx, String(value), x, 186, 28, PALETTE.ink, { align: 'center', weight: 800 });
    label(ctx, name, x, 208, 14, PALETTE.dim, { align: 'center', weight: 600 });
  });
  label(ctx, `Your final deck  ·  ${run.deck.length} cards`, 640, 232, 18, PALETTE.ink, { align: 'center', weight: 700 });
  cardGrid(ctx, app, showcase(run.deck, 12), { top: 244, perRow: 6, w: 140, h: 190, gap: 14 });
  if (run.deck.length > 12) label(ctx, `and ${run.deck.length - 12} more cards in the deck`, 470, 668, 15, PALETTE.dim, { align: 'center', weight: 600 });
  button(ctx, app, 'newRun', 790, 642, 180, 46, 'New Run', { size: 19 });
}

function drawOverlay(ctx, app) {
  const run = app.run;
  const name = run.overlay;
  const picking = name === 'upgrade' || name === 'remove';
  ctx.fillStyle = '#040e18';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cards = name === 'deck' || picking ? run.deck.slice().sort(byType) : run.room.combat[name];
  const titles = {
    deck: `Your Deck  ·  ${run.deck.length} cards`,
    draw: `Draw Pile  ·  ${cards.length} cards`,
    discard: `Discard Pile  ·  ${cards.length} cards`,
    exhaust: `Exhausted  ·  ${cards.length} cards`,
    upgrade: 'Choose a card to bind',
    remove: 'Choose a card to remove',
  };
  heading(ctx, titles[name], 74, PALETTE.ink, 34);
  const notes = {
    upgrade: 'A bound card is marked + and stronger for the rest of the run.',
    remove: 'The card is gone from your deck for the rest of the run.',
    draw: 'Shuffled when the pile runs out.',
    discard: 'Shuffled back when the draw pile runs out.',
    exhaust: 'Gone for the rest of this battle.',
  };
  if (notes[name]) label(ctx, notes[name], 640, 102, 15, PALETTE.dim, { align: 'center', weight: 600 });
  cardGrid(ctx, app, cards, { top: 118, perRow: 7, w: 142, h: 200, gap: 16, pick: picking ? name : null });
  button(ctx, app, 'close', 1112, 46, 144, 38, picking ? 'Cancel' : 'Close', { size: 15, tint: '#155a7a' });
}

function drawRun(ctx, app) {
  const run = app.run;
  if (run.screen === 'over') return drawOver(ctx, app);
  if (run.screen === 'combat') {
    drawCombat(ctx, app);
    drawHud(ctx, app);
    return;
  }
  drawHud(ctx, app);
  if (run.screen === 'map') drawMap(ctx, app);
  else if (run.screen === 'reward') drawReward(ctx, app);
  else if (run.screen === 'event') drawEvent(ctx, app);
  else if (run.screen === 'rest') drawRest(ctx, app);
  else if (run.screen === 'shop') drawShop(ctx, app);
  else if (run.screen === 'treasure') drawTreasure(ctx, app);
  if (run.overlay) drawOverlay(ctx, app);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const pixels = [Math.round(width * dpr), Math.round(height * dpr)];
    if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) [canvas.width, canvas.height] = pixels;
    view.dpr = dpr;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  /** A pointer position on the page, in playfield pixels. */
  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width / view.dpr;
    const py = ((clientY - rect.top) / rect.height) * canvas.height / view.dpr;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function draw(app) {
    fit();
    regions.length = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#02080f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.x, view.dpr * view.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();
    const run = app.run;
    const chart = app.screen === 'title' || !run || run.screen === 'map' || run.screen === 'over';
    const vignette = ctx.createRadialGradient(640, 360, 260, 640, 360, 780);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 4, 10, 0.55)');
    const shake = shaking(app);
    if (shake) ctx.translate(Math.sin(app.clock * 95) * shake, Math.cos(app.clock * 83) * shake * 0.6);
    drawSea(ctx, VIEW.width, VIEW.height, app.clock, !chart);
    if (app.screen === 'title' || !run) drawTitle(ctx, app);
    else drawRun(ctx, app);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }

  /** A playfield position in the page's own pixels: where a click has to land to hit it. */
  function toScreen(x, y) {
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + view.x + x * view.scale, y: rect.top + view.y + y * view.scale };
  }

  return { draw, toWorld, toScreen, hits: regions };
}
