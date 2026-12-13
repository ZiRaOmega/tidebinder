// Plays the game the way a person would, in a real browser, through real clicks: New Run, a room on
// the map, the cards in hand, End Turn, a reward, the next room. It reports what the run reached and
// fails if the page raised an error, so a broken screen or a dead hit area shows up here first.
//   node serve.ts &
//   node tools/playtest.mjs [rooms]

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.GAME_URL ?? 'http://127.0.0.1:8080';
const CHROME = process.env.CHROME ?? 'chromium';
const ROOMS = Number(process.argv[2]) || 3;
const port = 9900 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'tidebinder-play-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--window-size=1280,720', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

class Session {
  constructor(socket) {
    this.socket = socket;
    this.next = 1;
    this.waiting = new Map();
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      const pending = this.waiting.get(message.id);
      if (!pending) return;
      this.waiting.delete(message.id);
      pending(message);
    });
  }

  send(method, params = {}, sessionId) {
    return new Promise((done, fail) => {
      const id = this.next++;
      this.waiting.set(id, (message) => (message.error ? fail(new Error(message.error.message)) : done(message.result)));
      this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
}

async function devtoolsUrl() {
  for (let tries = 0; tries < 100; tries += 1) {
    try {
      return (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl;
    } catch {
      await sleep(100);
    }
  }
  throw new Error('Chromium did not open its DevTools port');
}

const report = { clicks: 0, rooms: 0, battles: 0, rewards: 0, reached: [], errors: [] };
const seen = { rest: 0, upgraded: 0, shopped: 0, deckOpened: false };
try {
  const socket = new WebSocket(await devtoolsUrl());
  await new Promise((done, fail) => {
    socket.addEventListener('open', done, { once: true });
    socket.addEventListener('error', fail, { once: true });
  });
  const session = new Session(socket);
  const { targetId } = await session.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await session.send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => session.send(method, params, sessionId);
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: `${BASE}/index.html` });
  await sleep(800);

  const state = async () => {
    const probe = await call('Runtime.evaluate', {
      expression: `JSON.stringify({
        screen: window.__app.screen,
        runScreen: window.__app.run ? window.__app.run.screen : null,
        over: window.__app.run ? window.__app.run.over : null,
        selected: window.__app.selected,
        overlay: window.__app.run ? window.__app.run.overlay : null,
        combatOver: window.__app.run && window.__app.run.room && window.__app.run.room.combat ? window.__app.run.room.combat.over : null,
        log: window.__app.log.slice(-3),
        energy: window.__app.run && window.__app.run.room && window.__app.run.room.combat ? window.__app.run.room.combat.energy : null,
        hand: window.__app.run && window.__app.run.room && window.__app.run.room.combat ? window.__app.run.room.combat.hand.length : null,
        errors: window.__shotErrors,
      })`,
      returnByValue: true,
    });
    return JSON.parse(probe.result.value);
  };

  const click = async (id) => {
    const probe = await call('Runtime.evaluate', {
      expression: `(() => {
        const hit = window.__hits.find((region) => region.id === ${JSON.stringify(id)});
        if (!hit) return null;
        return JSON.stringify(window.__toScreen(hit.x + hit.w / 2, hit.y + hit.h / 2));
      })()`,
      returnByValue: true,
    });
    if (!probe.result.value) return false;
    const point = JSON.parse(probe.result.value);
    for (const type of ['mousePressed', 'mouseReleased']) await call('Input.dispatchMouseEvent', { type, x: point.x, y: point.y, button: 'left', clickCount: 1 });
    report.clicks += 1;
    await sleep(60);
    return true;
  };

  const hitIds = async () => {
    const probe = await call('Runtime.evaluate', { expression: 'JSON.stringify(window.__hits.map((region) => region.id))', returnByValue: true });
    return JSON.parse(probe.result.value);
  };

  await click('start');
  for (let step = 0; step < 3000; step += 1) {
    const now = await state();
    if (now.over) {
      report.reached.push(`run ended: ${now.over}`);
      if (seen.rest && seen.shopped) break;
      await click('newRun');
      report.runs = (report.runs ?? 0) + 1;
      if ((report.runs ?? 0) > 6) break;
      continue;
    }
    if (now.combatOver) {
      await sleep(250);
      continue;
    }
    const ids = await hitIds();
    if (now.runScreen === 'map') {
      if (!seen.deckOpened && ids.includes('deck')) {
        await click('deck');
        const opened = await state();
        if (!opened.overlay) throw new Error('the deck button opens no deck');
        seen.deckOpened = true;
        await click('close');
      }
      const room = ids.find((id) => id.startsWith('map:'));
      if (!room) throw new Error('the map offers no room to click');
      await click(room);
      report.rooms += 1;
      if (report.rooms >= ROOMS && seen.rest && seen.shopped) {
        report.reached.push(`stopped after ${report.rooms} rooms`);
        break;
      }
    } else if (now.runScreen === 'combat') {
      if (now.selected !== null) {
        const enemy = ids.find((id) => id.startsWith('enemy:'));
        if (!enemy) throw new Error('a card is chosen but no creature can be clicked');
        await click(enemy);
      } else {
        const card = ids.find((id) => id.startsWith('card:'));
        const before = { hand: now.hand, energy: now.energy };
        if (card) await click(card);
        const after = await state();
        const played = after.hand !== before.hand || after.energy !== before.energy;
        if (!played && after.selected === null) {
          const turn = ids.find((id) => id === 'endTurn');
          if (!turn) throw new Error(`no End Turn button in a battle: ${JSON.stringify(now)}`);
          await click('endTurn');
          report.battles += 1;
        }
      }
    } else if (now.runScreen === 'reward') {
      const card = ids.find((id) => id.startsWith('reward:'));
      await click(card ?? 'skip');
      report.rewards += 1;
    } else if (now.runScreen === 'event') {
      await click(ids.find((id) => id.startsWith('event:')));
    } else if (now.runScreen === 'rest') {
      if (ids.includes('rest:upgrade')) await click('rest:upgrade');
      else await click(ids.includes('rest:heal') ? 'rest:heal' : 'rest:leave');
      seen.rest += 1;
      const after = await state();
      if (after.overlay) {
        const pick = (await hitIds()).find((id) => id.startsWith('pick:'));
        if (!pick) throw new Error('the upgrade picker offers no card to bind');
        await click(pick);
        seen.upgraded += 1;
      }
    } else if (now.runScreen === 'shop') {
      const card = ids.find((id) => id.startsWith('shopcard:'));
      if (card) {
        await click(card);
        seen.shopped += 1;
      }
      const relic = ids.find((id) => id.startsWith('shoprelic:'));
      if (relic && (seen.relicsBought ?? 0) < 1) {
        await click(relic);
        seen.relicsBought = (seen.relicsBought ?? 0) + 1;
      }
      await click('leave');
    } else if (now.runScreen === 'treasure') {
      await click(ids.find((id) => id.startsWith('treasure:')));
    } else {
      throw new Error(`unknown screen ${now.runScreen}`);
    }
    if (report.clicks > 2500) throw new Error('the playtest clicked too many times without finishing');
  }
  const final = await state();
  report.reached.push(`last screen: ${final.runScreen}`, `page errors: ${final.errors.length}`);
  if (final.errors.length) report.errors.push(...final.errors);
  socket.close();
  report.seen = seen;
  console.log(JSON.stringify(report, null, 1));
  process.exitCode = final.errors.length ? 1 : 0;
} catch (error) {
  report.errors.push(error.message);
  report.seen = seen;
  console.log(JSON.stringify(report, null, 1));
  process.exitCode = 1;
} finally {
  chrome.kill('SIGTERM');
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // Chromium may still be writing its profile: the system's temp sweep takes it.
  }
}
