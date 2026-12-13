// Boot and the one loop: reads the input, applies it to the game, lets the effects play out and
// paints. The rules live in run.js and combat.js; this file only moves between screens, keeps the
// save and the clock, and turns what happened into effects, log lines and sounds.
//
// ?seed=N fixes the run's draws. ?shot=cover|map|deck|victory&seed=N stages that scene instead of
// running the loop, paints it and sets window.__shotReady for a screenshot. ?selftest=1 plays a
// batch of headless runs on start and shows their report.

import { SAVE_KEY } from './config.js';
import { CARDS, cardCost } from './cards.js';
import { playCard, endTurn } from './combat.js';
import { createRun, reachable, enterNode, settleCombat, takeReward, restAction, eventChoose, shopBuy, treasureTake, pickCard, leaveRoom, openOverlay, closeOverlay } from './run.js';
import { createRenderer, announce } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { runSelfTest } from './sim.js';

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.toWorld);
const audio = createAudio();

const app = {
  screen: 'title', run: null,
  clock: 0, frozen: null, fx: [], log: [],
  hover: null, selected: null, settleAt: null,
  pointer: { x: -1, y: -1, inside: false },
  muted: false, hasSave: false,
};

function readSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

/** Keeps a run that stands on the map, to be continued later. A finished one is forgotten. */
function save() {
  const run = app.run;
  try {
    if (!run || run.over || run.screen !== 'map') localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify(run));
  } catch {
    // Storage can be off: the run then lasts this visit only.
  }
  app.hasSave = Boolean(readSave());
}

function newRun() {
  const seed = params.get('seed') ? Number(params.get('seed')) : Math.floor(Math.random() * 2 ** 31);
  app.run = createRun(seed);
  app.screen = 'game';
  app.fx.length = 0;
  app.log.length = 0;
  app.selected = null;
  app.settleAt = null;
}

/** Plays the card at `index` of the hand on the enemy at `target`. */
function play(index, target) {
  const events = playCard(app.run.room.combat, app.run, index, target);
  if (events) {
    app.selected = null;
    after(events);
  }
}

function spend(kind, index) {
  if (shopBuy(app.run, kind, index)) audio.play('relic');
  else audio.play('block');
}

/** What to do with everything an action caused: show it, log it, sound it, and settle the battle when it is over. */
function after(events) {
  announce(app, events, app.run.room.combat);
  for (const event of events) {
    if (event.type === 'play') audio.play('play');
    else if (event.type === 'damage') audio.play(event.side === 'player' ? 'hit' : 'block');
    else if (event.type === 'heal') audio.play('heal');
    else if (event.type === 'kill' || event.type === 'win') audio.play('win');
    else if (event.type === 'lose') audio.play('lose');
    else if (event.type === 'draw') audio.play('draw');
  }
  if (events.some((event) => event.type === 'win' || event.type === 'lose')) app.settleAt = app.clock + 1.4;
}

function handleClick(id) {
  const run = app.run;
  const [what, arg] = id.split(':');
  if (what === 'mute') {
    app.muted = audio.toggleMute();
    return;
  }
  if (app.screen === 'title' || !run) {
    if (what === 'start') newRun();
    else if (what === 'continue') {
      const saved = readSave();
      if (saved) {
        app.run = saved;
        app.screen = 'game';
        app.fx.length = 0;
        app.log.length = 0;
      } else app.hasSave = false;
    }
    return;
  }
  if (what === 'newRun') return newRun();
  if (run.overlay) {
    if (what === 'pick') {
      if (pickCard(run, Number(arg))) {
        audio.play('relic');
        save();
      }
    } else if (what === 'close') closeOverlay(run);
    return;
  }
  if (run.screen === 'over' || what === 'deck') {
    if (what === 'deck') openOverlay(run, 'deck');
    return;
  }
  if (what === 'draw' || what === 'discard' || what === 'exhaust') return openOverlay(run, what);

  if (run.screen === 'combat') {
    const combat = run.room.combat;
    if (combat.over) return;
    if (what === 'card') {
      const inst = combat.hand[Number(arg)];
      if (!inst || CARDS[inst.id].unplayable) return;
      if ((cardCost(inst) ?? 0) > combat.energy) {
        app.selected = null;
        audio.play('block');
        return;
      }
      if (CARDS[inst.id].target) {
        app.selected = app.selected === Number(arg) ? null : Number(arg);
        audio.play('click');
      } else play(Number(arg));
    } else if (what === 'enemy') {
      if (app.selected !== null) play(app.selected, Number(arg));
    } else if (what === 'endTurn') {
      if (app.selected !== null) app.selected = null;
      else {
        audio.play('endTurn');
        after(endTurn(combat, run));
      }
    } else app.selected = null;
    return;
  }
  if (run.screen === 'map') {
    if (what === 'map' && reachable(run).some((room) => room.id === Number(arg))) {
      audio.play('click');
      enterNode(run, Number(arg));
      app.selected = null;
      app.fx.length = 0;
      if (run.room?.type === 'combat') announce(app, [{ type: 'turn', turn: 1 }], run.room.combat);
    }
    return;
  }
  if (run.screen === 'reward') {
    if (what === 'reward') {
      takeReward(run, Number(arg));
      audio.play('relic');
    } else if (what === 'skip') takeReward(run, null);
    save();
    return;
  }
  if (run.screen === 'event') {
    if (what === 'event') {
      if (eventChoose(run, Number(arg))) audio.play('click');
      else audio.play('block');
      save();
    }
    return;
  }
  if (run.screen === 'rest') {
    if (what === 'rest') {
      restAction(run, arg);
      audio.play(arg === 'heal' ? 'heal' : 'click');
      save();
    }
    return;
  }
  if (run.screen === 'shop') {
    if (what === 'shopcard') spend('card', Number(arg));
    else if (what === 'shoprelic') spend('relic', Number(arg));
    else if (what === 'shopremove') spend('remove', 0);
    else if (what === 'leave') leaveRoom(run);
    save();
    return;
  }
  if (run.screen === 'treasure' && what === 'treasure') {
    treasureTake(run, Number(arg));
    audio.play('relic');
    save();
  }
}

function handleKey(code) {
  const run = app.run;
  if (code === 'KeyM') {
    app.muted = audio.toggleMute();
    return;
  }
  if (app.screen === 'title' || !run) {
    if (code === 'Enter' || code === 'Space') newRun();
    return;
  }
  if (run.overlay) {
    if (code === 'Escape' || code === 'KeyD') closeOverlay(run);
    return;
  }
  if (run.screen === 'over') {
    if (code === 'Enter' || code === 'Space') newRun();
    return;
  }
  if (code === 'Escape') {
    app.selected = null;
    return;
  }
  if (code === 'KeyD') return openOverlay(run, 'deck');
  if (run.screen === 'combat') {
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
      app.selected = null;
      if (!run.room.combat.over) {
        audio.play('endTurn');
        after(endTurn(run.room.combat, run));
      }
      return;
    }
    const digit = Number(code.replace('Digit', ''));
    if (code.startsWith('Digit') && digit >= 1 && digit <= run.room.combat.hand.length) handleClick(`card:${digit - 1}`);
  } else if (run.screen === 'reward' && code === 'Enter') takeReward(run, null);
  else if (run.screen === 'map' && code === 'Enter' && reachable(run).length === 1) handleClick(`map:${reachable(run)[0].id}`);
}

/** One step of input and time: hover, clicks, keys, a battle settling, effects fading. */
function step() {
  app.pointer.x = input.state.x;
  app.pointer.y = input.state.y;
  app.pointer.inside = input.state.inside;
  const under = (x, y) => {
    for (let index = renderer.hits.length - 1; index >= 0; index -= 1) {
      const region = renderer.hits[index];
      if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) return region;
    }
    return null;
  };
  const hovered = input.state.inside ? under(input.state.x, input.state.y) : null;
  app.hover = hovered ? hovered.id : null;
  canvas.style.cursor = hovered ? 'pointer' : 'default';
  for (const event of input.take()) {
    audio.unlock();
    if (event.kind === 'key') handleKey(event.code);
    else {
      const region = under(event.x, event.y);
      handleClick(region ? region.id : 'miss');
    }
  }
  if (app.settleAt !== null && app.clock >= app.settleAt) {
    app.settleAt = null;
    settleCombat(app.run);
    save();
  }
  app.fx = app.fx.filter((effect) => app.clock < effect.at + effect.dur);
  statusLine.textContent = app.log[app.log.length - 1] ?? '';
}

// Read-only hooks for the browser playtest in tools/playtest.mjs: the state and what is clickable.
window.__app = app;
window.__hits = renderer.hits;
window.__toScreen = renderer.toScreen;
window.__shotErrors = [];
window.addEventListener('error', (event) => window.__shotErrors.push(event.message));
window.addEventListener('unhandledrejection', (event) => window.__shotErrors.push(String(event.reason)));

app.hasSave = Boolean(readSave());
if (params.get('selftest')) {
  const report = JSON.stringify(runSelfTest(Number(params.get('runs')) || 24), null, 1);
  const panel = document.getElementById('selftest');
  panel.style.display = 'block';
  panel.textContent = report;
  window.__selfTest = report;
}
const shot = params.get('shot');
if (shot) stageShot(app, shot, Number(params.get('seed')) || 7);

let last = performance.now();
let paints = 0;
function frame(now) {
  if (app.frozen === null) app.clock += Math.min(0.05, (now - last) / 1000);
  else app.clock = app.frozen;
  last = now;
  step();
  renderer.draw(app);
  paints += 1;
  if (shot && paints >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
