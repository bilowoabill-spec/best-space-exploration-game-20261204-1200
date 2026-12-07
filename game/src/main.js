// Boot and the one loop. The world advances in fixed 1/60 s steps (several in a slow
// frame, none in a fast one); input is read every frame; events the world reports become
// sound and screen-reader announcements. Four screens: title (the Reach drifting behind
// it), play, paused, and the expedition's end. The star chart overlays play and holds
// the world still while you plot.
//
// ?seed=N charts the same Reach every time. ?shot=cover|discovery|chart|victory (with
// &seed=N) stages that scene with the autopilot instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_LOSE, EVENT_SCAN, EVENT_UNLOCK, EVENT_WIN } from './world.js';
import {
  ACTION_CHART, ACTION_CONFIRM, ACTION_LOG, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART,
  createInput,
} from './input.js';
import { createBackdrop } from './backdrop.js';
import {
  createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
const IDLE = { turn: 0, thrust: false, brake: false, boost: false, scan: false, aim: null };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();

let world;
let backdrop;
let renderer;

function buildWorld() {
  world = createWorld(createRandom(seed), createRandom(seed ^ 0x9e3779b9));
  backdrop = createBackdrop(createRandom(seed ^ 0x51ab3));
  renderer = createRenderer(canvas, backdrop);
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

buildWorld();

if (shot) {
  const scene = stageShot(shot, world);
  renderer.camera.targetZoom = scene.zoom;
  const ui = {
    showLog: scene.showLog,
    chartOpen: scene.chartOpen,
    best: 0,
    target: world.targetSite(),
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  runGame();
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  const ui = { showLog: true, chartOpen: false, best: readBest(), target: null };
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let wasScanning = false;

  world.reset();
  world.placeForTitle();

  function announce(message) {
    status.textContent = message;
  }

  function startExpedition() {
    audio.unlock();
    world.reset();
    renderer.camera.snapped = false;
    renderer.camera.targetZoom = 1;
    ui.chartOpen = false;
    ui.target = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Expedition launched. Survey eight sites to triangulate the First Beacon.');
  }

  function newReach() {
    seed = Math.floor(Math.random() * 4294967296);
    buildWorld();
    startExpedition();
  }

  function endExpedition() {
    screen = SCREEN_OVER;
    const over = world.state.over;
    if (over.final > ui.best) {
      ui.best = over.final;
      saveBest(ui.best);
    }
    announce(over.won
      ? `The Reach is lit. Final score ${over.final}.`
      : `Expedition lost. ${over.reason} Final score ${over.final}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startExpedition();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_RESTART)) newReach();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & ACTION_RESTART) newReach();
      else if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) screen = SCREEN_PLAY;
      return;
    }
    // Play.
    if (actions & ACTION_CHART) {
      ui.chartOpen = !ui.chartOpen;
      audio.click();
    } else if (actions & ACTION_PAUSE) {
      if (ui.chartOpen) ui.chartOpen = false;
      else screen = SCREEN_PAUSED;
    }
    if (actions & ACTION_LOG) ui.showLog = !ui.showLog;
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click || screen !== SCREEN_PLAY || ui.chartOpen) return;
    const point = renderer.toWorld(click);
    let best = null;
    for (const site of world.state.sites) {
      if (!site.revealed) continue;
      const d = Math.hypot(site.x - point.x, site.y - point.y);
      const reach = Math.max(site.radius, 64 / renderer.camera.zoom);
      if (d < reach && (!best || d < best.d)) best = { site, d };
    }
    world.setTarget(best ? best.site.id : null);
    if (best) {
      audio.click();
      announce(`Route plotted to ${best.site.name}.`);
    }
  }

  function readControls(now) {
    const controls = input.controls();
    if (input.mouseFlying(now)) {
      const cursor = renderer.toWorld(input.pointer);
      const { ship } = world.state;
      controls.aim = Math.atan2(cursor.y - ship.y, cursor.x - ship.x);
      controls.thrust = true;
    }
    return controls;
  }

  function react(events) {
    if (events & EVENT_SCAN) {
      audio.discovery();
      const entry = world.state.log[world.state.log.length - 1];
      if (entry) announce(`Discovery: ${entry.name}. ${entry.text}`);
    }
    if (events & EVENT_UNLOCK) {
      audio.beaconUnlocked();
      announce('The First Beacon is triangulated. Reach it and relight it.');
    }
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_WIN) audio.win();
    if (events & EVENT_LOSE) audio.lose();
    if ((events & (EVENT_WIN | EVENT_LOSE)) && screen === SCREEN_PLAY) endExpedition();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions(input.takeActions());
    handleClick();
    const zoomSteps = input.takeZoom();
    if (zoomSteps !== 0 && screen === SCREEN_PLAY) {
      renderer.camera.targetZoom = Math.max(0.5, Math.min(1.7,
        renderer.camera.targetZoom * (1.16 ** zoomSteps)));
    }
    ui.target = world.targetSite();

    if (screen === SCREEN_TITLE) {
      accumulator += frameDt;
      while (accumulator >= STEP) {
        world.step(STEP, IDLE, true);
        accumulator -= STEP;
      }
      audio.setThrust(0);
    } else if (screen === SCREEN_PLAY && !ui.chartOpen) {
      const controls = readControls(now);
      accumulator += frameDt;
      let events = 0;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        events |= world.step(STEP, controls);
        accumulator -= STEP;
      }
      react(events);
      const scanning = world.state.scanProgress > 0.01;
      if (scanning && !wasScanning) audio.scanPing();
      wasScanning = scanning;
      if (world.state.warning) audio.warning();
      const { ship } = world.state;
      audio.setThrust(ship.boosting ? 1 : ship.thrusting ? 0.55 : 0);
    } else {
      accumulator = 0;
      audio.setThrust(0);
    }

    renderer.draw(world.state, screen, ui, frameDt);
  }

  // Leaving the tab pauses a running expedition rather than letting the storm advance.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY && !ui.chartOpen) screen = SCREEN_PAUSED;
  });

  announce('Lumen Drift. Press Enter or click to launch the survey ship Vigil.');
  requestAnimationFrame(frame);
}
