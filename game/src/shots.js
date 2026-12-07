// The screenshot scenes behind ?shot=cover|discovery|chart|victory. Each one is flown by
// an autopilot through the real rules from a fresh world — thrust, drift, braking, fuel
// stops and held scans included — so every frame is a moment a short expedition really
// reaches, and the same seed always gives the same frame. The pilot steers by matching a
// desired velocity: burn toward the correction, coast when the drift is right, brake to
// arrive slow enough to scan.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const IDLE = { turn: 0, thrust: false, brake: false, boost: false, scan: false, aim: null };

function angleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** Controls for one step toward a point, arriving at scan speed. */
function pilot(world, tx, ty, arriveRadius) {
  const { ship, sites } = world.state;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const cruise = dist > 1700 && ship.fuel > 42 ? 470 : 335;
  const wanted = Math.min(cruise, Math.max(46, (dist - arriveRadius) * 0.5));
  let dvx = (dx / (dist || 1)) * wanted;
  let dvy = (dy / (dist || 1)) * wanted;
  // Steer wide of worlds and the star that are not the destination.
  for (const site of sites) {
    if (!site.palette && site.kind !== 'star') continue;
    const sx = ship.x - site.x;
    const sy = ship.y - site.y;
    const sd = Math.hypot(sx, sy);
    const keep = site.radius + (site.kind === 'star' ? 620 : 230);
    if (sd < keep && Math.hypot(tx - site.x, ty - site.y) > site.radius + 60) {
      const push = (keep - sd) * 1.15;
      dvx += (sx / (sd || 1)) * push;
      dvy += (sy / (sd || 1)) * push;
    }
  }
  const ax = dvx - ship.vx;
  const ay = dvy - ship.vy;
  const accel = Math.hypot(ax, ay);
  const controls = { ...IDLE };
  if (accel < 26) return controls; // the drift is right; coast
  const heading = Math.atan2(ay, ax);
  const diff = angleDiff(heading, ship.angle);
  controls.turn = Math.abs(diff) < 0.045 ? 0 : Math.sign(diff);
  // Burn once roughly aligned; brake instead when the correction is mostly astern.
  if (Math.cos(diff) > 0.45) {
    controls.thrust = true;
    controls.boost = dist > 1700 && ship.fuel > 42 && accel > 240;
  } else if (Math.cos(diff) < -0.72 && Math.hypot(ship.vx, ship.vy) > 120) {
    controls.brake = true;
  }
  return controls;
}

/** Fly one leg: to a site (and scan it), or to a point. Returns false if time ran out. */
function runLeg(world, leg, maxSeconds = 150) {
  const { state } = world;
  const site = leg.site ?? null;
  const tx = site ? site.x : leg.x;
  const ty = site ? site.y : leg.y;
  const arrive = site ? site.radius + 110 : 170;
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.over) return false;
    if (site && leg.scan && site.scanned) return true;
    const dist = Math.hypot(tx - state.ship.x, ty - state.ship.y);
    if (!leg.scan && dist < arrive) return true;
    let controls;
    if (site && leg.scan && state.scanTarget === site && !state.scanBlocked) {
      controls = { ...IDLE, scan: true };
      if (Math.hypot(state.ship.vx, state.ship.vy) > 80) controls.brake = true;
    } else {
      controls = pilot(world, tx, ty, arrive);
    }
    world.step(STEP, controls);
  }
  return site ? site.scanned : false;
}

/** Wait beside a gas giant or the station until the tanks (and hull) are healthy. */
function runRefuel(world, site) {
  const { state } = world;
  if (!runLeg(world, { site, scan: site.kind === 'cache' }, 170)) return false;
  const steps = Math.floor(40 / STEP);
  for (let i = 0; i < steps; i += 1) {
    const done = site.kind === 'station'
      ? state.ship.fuel > 94 && state.ship.hull > 94
      : state.ship.fuel > 80;
    if (done || state.over) return !state.over;
    const controls = pilot(world, site.x, site.y, site.radius + 60);
    if (state.scanTarget === site && !state.scanBlocked && !site.scanned) controls.scan = true;
    world.step(STEP, controls);
  }
  return true;
}

function nearestRefuel(world) {
  const { ship, sites } = world.state;
  let best = null;
  for (const site of sites) {
    const useful = site.kind === 'station' || site.kind === 'gas'
      || (site.kind === 'cache' && !site.scanned);
    if (!useful) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (!best || d < best.d) best = { site, d };
  }
  return best?.site ?? null;
}

/** A leg with the fuel and hull stops a careful cartographer would make on the way. */
function expeditionLeg(world, leg) {
  const { state } = world;
  for (let guard = 0; guard < 3; guard += 1) {
    const thirsty = state.ship.fuel < 36 && leg.site?.kind !== 'cache' && leg.site?.kind !== 'gas';
    const battered = state.ship.hull < 36;
    if (!thirsty && !battered) break;
    const stop = battered && state.ship.fuel >= 36
      ? state.sites.find((s) => s.kind === 'derelict' && !s.scanned) ?? nearestRefuel(world)
      : nearestRefuel(world);
    if (!stop || stop === leg.site) break;
    if (!runRefuel(world, stop)) return false;
  }
  return runLeg(world, leg, 200);
}

function nearestSite(world, kinds, unscannedOnly = true) {
  const { ship, sites } = world.state;
  let best = null;
  for (const site of sites) {
    if (!kinds.includes(site.kind)) continue;
    if (unscannedOnly && site.scanned) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (!best || d < best.d) best = { site, d };
  }
  return best?.site ?? null;
}

/** Greedy surveying until the goal count; with `relight`, on to the First Beacon itself. */
function flyExpedition(world, surveyGoal, relight = false) {
  const { state } = world;
  for (let guard = 0; guard < 40 && !state.over; guard += 1) {
    if (relight && state.beaconReady && state.surveyed >= surveyGoal) {
      expeditionLeg(world, { site: state.firstBeacon, scan: true });
      break;
    }
    if (state.surveyed >= surveyGoal) break;
    const kinds = ['ocean', 'desert', 'ice', 'jungle', 'volcanic', 'crystal', 'storm',
      'gas', 'cache', 'derelict', 'anomaly', 'beacon'];
    const next = nearestSite(world, kinds);
    if (!next) break;
    if (!expeditionLeg(world, { site: next, scan: true })) break;
  }
}

/**
 * Stage the named scene in `world` and return how to present it: the screen, whether the
 * log and chart show, and the camera zoom. Unknown names stage the cover.
 */
export function stageShot(name, world) {
  const { state } = world;
  world.reset();

  if (name === 'discovery') {
    // Survey a couple of worlds on the way out, then let an anomaly land.
    flyExpedition(world, 2);
    const anomaly = nearestSite(world, ['anomaly']);
    if (anomaly) {
      expeditionLeg(world, { site: anomaly, scan: true });
      // Swing below the anomaly so it hangs in the frame clear of the banner, which is
      // still up: the discovery landing, ring and burst in the air.
      runLeg(world, { x: anomaly.x - 250, y: anomaly.y + 300 }, 5);
      for (let i = 0; i < 0.3 / STEP; i += 1) world.step(STEP, IDLE);
    }
    return { screen: SCREEN_PLAY, showLog: true, chartOpen: false, zoom: 1.12 };
  }

  if (name === 'chart') {
    // Eight surveys in: the First Beacon is triangulated and the route east is plotted.
    flyExpedition(world, 8);
    world.setTarget(state.firstBeacon.id);
    return { screen: SCREEN_PLAY, showLog: true, chartOpen: true, zoom: 1 };
  }

  if (name === 'victory') {
    flyExpedition(world, 8, true);
    return { screen: SCREEN_OVER, showLog: false, chartOpen: false, zoom: 0.92 };
  }

  // Cover: four discoveries logged, then a burning approach to a ringed world, route plotted.
  flyExpedition(world, 4);
  const pretty = state.sites
    .filter((s) => s.palette && !s.scanned)
    .sort((a, b) => ((b.ring ? 2 : 0) + b.radius / 90
      - Math.hypot(b.x - state.ship.x, b.y - state.ship.y) / 1600)
      - ((a.ring ? 2 : 0) + a.radius / 90
        - Math.hypot(a.x - state.ship.x, a.y - state.ship.y) / 1600))[0];
  if (pretty) {
    world.setTarget(pretty.id);
    // Approach until the world looms in the frame ahead, still under thrust.
    const steps = Math.floor(120 / STEP);
    for (let i = 0; i < steps; i += 1) {
      const dist = Math.hypot(pretty.x - state.ship.x, pretty.y - state.ship.y);
      if (dist < pretty.radius + 300) break;
      world.step(STEP, pilot(world, pretty.x, pretty.y, pretty.radius + 210));
    }
    // A final burn toward it so the flame and exhaust trail read in the still.
    for (let i = 0; i < 0.4 / STEP; i += 1) {
      const controls = pilot(world, pretty.x, pretty.y, pretty.radius + 210);
      controls.thrust = true;
      world.step(STEP, controls);
    }
  }
  return { screen: SCREEN_PLAY, showLog: true, chartOpen: false, zoom: 0.85 };
}
