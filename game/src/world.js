// The expedition's rules and state, with no drawing and no browser in it: the ship's
// thrust and drift, fuel and hull, scanning a site into a logged discovery, what each
// discovery gives back, the storm clock, and winning or losing. step() advances one fixed
// step under a controls object and returns what happened as bit flags, so the caller can
// react (sound, announcements) without the world knowing about screens.
import { BEACON_SURVEYS, SCAN, SENSOR, SHIP, STORM_SECONDS, WORLD } from './config.js';
import { generateReach } from './sites.js';

export const EVENT_SCAN = 1;
export const EVENT_HIT = 2;
export const EVENT_UNLOCK = 4;
export const EVENT_WIN = 8;
export const EVENT_LOSE = 16;

const GRAVITY = { star: 2.3e7, gas: 6.5e6 };
const REWARD_TEXT = {
  cache: '+45 fuel', gas: '+70 fuel', derelict: '+35 hull', ice: '+15 fuel',
  beacon: 'chart revealed', anomaly: 'a far signal named',
};

export function createWorld(random, fxRandom) {
  const reach = generateReach(random);
  const { sites, rocks, home, station, star, firstBeacon } = reach;
  const surveyable = sites.length - 1; // every site but home port

  const ship = {
    x: home.x + 190, y: home.y, vx: 0, vy: 0, angle: 0,
    fuel: SHIP.fuelTank, hull: SHIP.hullMax,
    thrusting: false, boosting: false, braking: false, turning: 0,
  };
  const state = {
    ship, sites, rocks, station, star, firstBeacon, surveyable,
    time: 0, stormIn: STORM_SECONDS, score: 0, surveyed: 0,
    log: [], banner: null, scanTarget: null, scanProgress: 0, scanBlocked: null,
    targetId: null, beaconReady: false, over: null,
    scooping: false, docked: false, warning: null, shake: 0,
    particles: [], lastReveal: null, objective: '',
  };
  let hurtCooldown = 0;
  let strandedFor = 0;
  let scanPulseFor = 0;

  function reset() {
    ship.x = home.x + 190; ship.y = home.y;
    ship.vx = 0; ship.vy = 0; ship.angle = 0;
    ship.fuel = SHIP.fuelTank; ship.hull = SHIP.hullMax;
    for (const site of sites) {
      site.scanned = false;
      site.revealed = site.kind === 'station';
    }
    state.time = 0;
    state.stormIn = STORM_SECONDS;
    state.score = 0;
    state.surveyed = 0;
    state.log = [{
      name: 'Port Sable', label: 'Departure', kind: 'station', points: 0,
      text: 'Cast off into the Hollow Reach. Survey what you can; relight the First Beacon.',
    }];
    state.banner = null;
    state.scanTarget = null;
    state.scanProgress = 0;
    state.scanBlocked = null;
    state.targetId = null;
    state.beaconReady = false;
    state.over = null;
    state.scooping = false;
    state.docked = false;
    state.warning = null;
    state.shake = 0;
    state.particles.length = 0;
    state.lastReveal = null;
    hurtCooldown = 0;
    strandedFor = 0;
    updateObjective();
  }

  /** Park the ship in a slow drift past the nearest planet, for the title backdrop. */
  function placeForTitle() {
    let best = null;
    for (const site of sites) {
      if (!site.palette) continue;
      const d = Math.hypot(site.x - home.x, site.y - home.y);
      if (!best || d < best.d) best = { site, d };
    }
    const p = best.site;
    ship.x = p.x - p.radius - 330;
    ship.y = p.y + p.radius * 0.55;
    ship.vx = 30;
    ship.vy = -7;
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }

  function updateObjective() {
    state.objective = state.beaconReady
      ? 'Reach the First Beacon and relight it'
      : `Survey ${BEACON_SURVEYS} sites to triangulate the First Beacon (${state.surveyed}/${BEACON_SURVEYS})`;
  }

  function burst(x, y, count, color, speed, life, size) {
    for (let i = 0; i < count; i += 1) {
      const a = fxRandom.range(0, Math.PI * 2);
      const v = fxRandom.range(speed * 0.25, speed);
      state.particles.push({
        kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: fxRandom.range(life * 0.5, life), maxLife: life,
        size: fxRandom.range(size * 0.5, size), color,
      });
    }
  }

  function ring(x, y, color, maxRadius) {
    state.particles.push({
      kind: 'ring', x, y, vx: 0, vy: 0, radius: 12, maxRadius,
      life: 0.9, maxLife: 0.9, size: 2.5, color,
    });
  }

  function revealAround(x, y, radius) {
    let found = 0;
    for (const site of sites) {
      if (!site.revealed && Math.hypot(site.x - x, site.y - y) <= radius) {
        site.revealed = true;
        found += 1;
      }
    }
    return found;
  }

  function completeScan(site) {
    site.scanned = true;
    site.revealed = true;
    state.surveyed += 1;
    state.score += site.points;
    state.log.push({ name: site.name, label: site.label, kind: site.kind, points: site.points, text: site.text });
    let reward = REWARD_TEXT[site.kind] ?? '';
    if (site.kind === 'cache') ship.fuel = Math.min(SHIP.fuelTank, ship.fuel + 45);
    else if (site.kind === 'gas') ship.fuel = Math.min(SHIP.fuelTank, ship.fuel + 70);
    else if (site.kind === 'ice') ship.fuel = Math.min(SHIP.fuelTank, ship.fuel + 15);
    else if (site.kind === 'derelict') ship.hull = Math.min(SHIP.hullMax, ship.hull + 35);
    else if (site.kind === 'beacon') {
      const found = revealAround(site.x, site.y, 2400);
      reward = found > 0 ? `chart revealed · ${found} new signal${found === 1 ? '' : 's'}` : 'chart revealed';
    } else if (site.kind === 'anomaly') {
      let far = null;
      for (const other of sites) {
        if (other.revealed || other.kind === 'firstbeacon') continue;
        const d = Math.hypot(other.x - ship.x, other.y - ship.y);
        if (!far || d > far.d) far = { site: other, d };
      }
      if (far) {
        far.site.revealed = true;
        state.lastReveal = far.site;
        reward = `a far signal named: ${far.site.name}`;
      }
    }
    state.banner = {
      name: site.name, label: site.label, text: site.text,
      points: site.points, reward, kind: site.kind, t: 0,
    };
    burst(site.x, site.y, 46, '#ffe9a8', 190, 1.1, 3);
    ring(site.x, site.y, '#57e6d9', site.radius + 130);
    state.scanProgress = 0;

    let events = EVENT_SCAN;
    if (!state.beaconReady && state.surveyed >= BEACON_SURVEYS) {
      state.beaconReady = true;
      firstBeacon.revealed = true;
      state.lastReveal = firstBeacon;
      events |= EVENT_UNLOCK;
    }
    updateObjective();
    if (site.kind === 'firstbeacon') {
      const bonus = Math.round(ship.fuel) * 5 + Math.round(ship.hull) * 3 + Math.round(state.stormIn) * 2;
      state.over = { won: true, reason: 'The First Beacon burns again.', bonus, final: state.score + bonus };
      events |= EVENT_WIN;
    }
    return events;
  }

  function lose(reason) {
    state.over = { won: false, reason, bonus: 0, final: state.score };
    return EVENT_LOSE;
  }

  function damage(amount, x, y) {
    if (hurtCooldown > 0 || state.over) return 0;
    hurtCooldown = 0.55;
    ship.hull = Math.max(0, ship.hull - amount);
    state.shake = Math.min(14, 4 + amount * 0.7);
    burst(x, y, 18, '#ffb454', 220, 0.7, 2.6);
    return EVENT_HIT;
  }

  /** The nearest unscanned site the ship could scan from here, and why not, if it cannot. */
  function scanCandidate() {
    const speed = Math.hypot(ship.vx, ship.vy);
    let best = null;
    for (const site of sites) {
      if (site.scanned || site.kind === 'station') continue;
      const reach = site.radius + (site.kind === 'star' ? SCAN.starReach : SCAN.reach);
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d <= reach && (!best || d - site.radius < best.clearance)) {
        best = { site, clearance: d - site.radius };
      }
    }
    if (!best) return { site: null, blocked: null };
    if (best.site.kind === 'firstbeacon' && !state.beaconReady) return { site: best.site, blocked: 'sealed' };
    if (speed > SCAN.maxSpeed) return { site: best.site, blocked: 'fast' };
    return { site: best.site, blocked: null };
  }

  function stepShip(dt, controls, harmless) {
    let events = 0;
    // Steering: keys turn the ship; a mouse aim turns it toward the cursor instead.
    ship.turning = 0;
    if (controls.aim !== null && controls.aim !== undefined) {
      let diff = controls.aim - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
      ship.angle += turn;
      ship.turning = Math.sign(turn);
    } else if (controls.turn !== 0) {
      ship.angle += controls.turn * SHIP.turnRate * dt;
      ship.turning = controls.turn;
    }

    const canBurn = ship.fuel > 0 && !state.over;
    ship.thrusting = Boolean(controls.thrust && canBurn);
    ship.boosting = Boolean(controls.thrust && controls.boost && canBurn);
    ship.braking = Boolean(controls.brake && canBurn);
    if (ship.thrusting) {
      const accel = ship.boosting ? SHIP.boostAccel : SHIP.thrustAccel;
      ship.vx += Math.cos(ship.angle) * accel * dt;
      ship.vy += Math.sin(ship.angle) * accel * dt;
      ship.fuel = Math.max(0, ship.fuel - (ship.boosting ? SHIP.boostFuel : SHIP.thrustFuel) * dt);
      const back = ship.angle + Math.PI;
      const count = ship.boosting ? 4 : 2;
      for (let i = 0; i < count; i += 1) {
        const spread = fxRandom.range(-0.13, 0.13);
        const v = fxRandom.range(130, ship.boosting ? 340 : 230);
        state.particles.push({
          kind: 'exhaust',
          x: ship.x + Math.cos(back) * 17, y: ship.y + Math.sin(back) * 17,
          vx: ship.vx + Math.cos(back + spread) * v, vy: ship.vy + Math.sin(back + spread) * v,
          life: fxRandom.range(0.3, 0.65), maxLife: 0.65,
          size: fxRandom.range(1.1, ship.boosting ? 3 : 2.2),
          color: ship.boosting ? '#9fe8ff' : '#ffb454',
        });
      }
    }
    if (ship.braking) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 1) {
        const cut = Math.min(speed, SHIP.brakeAccel * dt);
        ship.vx -= (ship.vx / speed) * cut;
        ship.vy -= (ship.vy / speed) * cut;
        ship.fuel = Math.max(0, ship.fuel - SHIP.brakeFuel * dt);
      }
    }

    // Gravity wells: the star and the gas giants lean on the ship as it passes.
    for (const well of [star, ...sites.filter((s) => s.kind === 'gas')]) {
      const dx = well.x - ship.x;
      const dy = well.y - ship.y;
      const d = Math.max(Math.hypot(dx, dy), well.radius);
      const mu = well.kind === 'star' ? GRAVITY.star : GRAVITY.gas;
      const accel = Math.min(95, mu / (d * d));
      ship.vx += (dx / d) * accel * dt;
      ship.vy += (dy / d) * accel * dt;
    }

    const dragK = Math.exp(-SHIP.drag * dt);
    ship.vx *= dragK;
    ship.vy *= dragK;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.softTopSpeed) {
      const excess = Math.exp(-0.55 * dt);
      const target = SHIP.softTopSpeed + (speed - SHIP.softTopSpeed) * excess;
      ship.vx *= target / speed;
      ship.vy *= target / speed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // The chart's edge pushes back gently.
    const margin = 240;
    if (ship.x < margin) ship.vx += (margin - ship.x) * 0.9 * dt;
    if (ship.x > WORLD.width - margin) ship.vx -= (ship.x - (WORLD.width - margin)) * 0.9 * dt;
    if (ship.y < margin) ship.vy += (margin - ship.y) * 0.9 * dt;
    if (ship.y > WORLD.height - margin) ship.vy -= (ship.y - (WORLD.height - margin)) * 0.9 * dt;

    if (harmless) return events;

    // Surfaces: scrape, bounce, and pay hull for arriving too fast.
    for (const site of sites) {
      if (site.kind === 'anomaly' || site.kind === 'cache' || site.kind === 'beacon' || site.kind === 'firstbeacon') continue;
      const dx = ship.x - site.x;
      const dy = ship.y - site.y;
      const d = Math.hypot(dx, dy);
      const floor = site.radius + SHIP.radius;
      if (d >= floor || d === 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      ship.x = site.x + nx * floor;
      ship.y = site.y + ny * floor;
      const radial = ship.vx * nx + ship.vy * ny;
      if (radial < 0) {
        ship.vx -= (1.35 * radial) * nx;
        ship.vy -= (1.35 * radial) * ny;
        if (-radial > 70) events |= damage(Math.min(18, (-radial - 70) * 0.09), ship.x, ship.y);
      }
    }
    // Asteroid rocks: solid, slow, and unforgiving at speed.
    for (const rock of rocks) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d = Math.hypot(dx, dy);
      const floor = rock.radius + SHIP.radius;
      if (d >= floor || d === 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      ship.x = rock.x + nx * floor;
      ship.y = rock.y + ny * floor;
      const rel = (ship.vx - rock.vx) * nx + (ship.vy - rock.vy) * ny;
      if (rel < 0) {
        ship.vx -= 1.5 * rel * nx;
        ship.vy -= 1.5 * rel * ny;
        rock.vx += 0.4 * rel * nx;
        rock.vy += 0.4 * rel * ny;
        if (-rel > 55) events |= damage(Math.min(16, 4 + (-rel - 55) * 0.07), ship.x, ship.y);
      }
    }

    // The star's heat.
    const starDist = Math.hypot(star.x - ship.x, star.y - ship.y);
    if (starDist < 560 && !state.over) {
      ship.hull = Math.max(0, ship.hull - ((560 - starDist) / 560) * 10 * dt);
      if (fxRandom.chance(0.35)) burst(ship.x, ship.y, 2, '#ffd27a', 90, 0.5, 2.2);
    }
    return events;
  }

  function stepServices(dt) {
    // Port Sable refuels and repairs a ship that comes home.
    state.docked = Math.hypot(station.x - ship.x, station.y - ship.y) < station.radius + 190;
    if (state.docked) {
      ship.fuel = Math.min(SHIP.fuelTank, ship.fuel + 30 * dt);
      ship.hull = Math.min(SHIP.hullMax, ship.hull + 16 * dt);
    }
    // Gas giants can be scooped again and again, slowly, if you fly the cloud tops gently.
    state.scooping = false;
    const speed = Math.hypot(ship.vx, ship.vy);
    for (const site of sites) {
      if (site.kind !== 'gas') continue;
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d < site.radius + 150 && speed < 200 && ship.fuel < SHIP.fuelTank) {
        state.scooping = true;
        ship.fuel = Math.min(SHIP.fuelTank, ship.fuel + 11 * dt);
        if (fxRandom.chance(0.8)) {
          state.particles.push({
            kind: 'scoop',
            x: ship.x + fxRandom.range(-70, 70), y: ship.y + fxRandom.range(-70, 70),
            vx: 0, vy: 0, life: 0.55, maxLife: 0.55, size: fxRandom.range(1.6, 3), color: '#ffe9c0',
          });
        }
      }
    }
  }

  function stepScan(dt, controls) {
    const { site, blocked } = scanCandidate();
    state.scanTarget = site;
    state.scanBlocked = blocked;
    if (!site || blocked || !controls.scan || state.over) {
      state.scanProgress = Math.max(0, state.scanProgress - dt * 0.8);
      return 0;
    }
    state.scanProgress += dt / SCAN.seconds;
    scanPulseFor -= dt;
    if (scanPulseFor <= 0) {
      scanPulseFor = 0.45;
      ring(ship.x, ship.y, '#57e6d9', 150);
    }
    if (state.scanProgress >= 1) return completeScan(site);
    return 0;
  }

  function stepParticles(dt) {
    const list = state.particles;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      if (p.kind === 'ring') {
        p.radius += (p.maxRadius - p.radius) * Math.min(1, dt * 3.2);
      } else if (p.kind === 'scoop') {
        p.x += (ship.x - p.x) * Math.min(1, dt * 5);
        p.y += (ship.y - p.y) * Math.min(1, dt * 5);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-1.4 * dt);
        p.vy *= Math.exp(-1.4 * dt);
      }
    }
    if (list.length > 900) list.splice(0, list.length - 900);
  }

  /**
   * One fixed step. `controls` is {turn, thrust, brake, boost, scan, aim}; with `harmless`
   * set (the title backdrop) the ship drifts but nothing is spent, hurt, or lost.
   */
  function step(dt, controls, harmless = false) {
    let events = 0;
    state.time += dt;
    if (hurtCooldown > 0) hurtCooldown -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    if (state.banner) {
      state.banner.t += dt;
      if (state.banner.t > 5.2) state.banner = null;
    }
    for (const rock of rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.spin * dt;
    }

    events |= stepShip(dt, controls, harmless);
    stepParticles(dt);
    if (harmless) return events;

    stepServices(dt);
    events |= stepScan(dt, controls);

    // Sensors name what they pass; the chart remembers it.
    for (const site of sites) {
      if (!site.revealed && Math.hypot(site.x - ship.x, site.y - ship.y) < SENSOR.name) site.revealed = true;
    }

    if (!state.over) {
      state.stormIn -= dt;
      if (ship.hull <= 0) events |= lose('The Vigil broke up in the dark. The chart ends here.');
      else if (state.stormIn <= 0) events |= lose('The storm took the Reach. What was charted, was charted.');
      else {
        const speed = Math.hypot(ship.vx, ship.vy);
        const nearHelp = state.docked || state.scooping
          || sites.some((s) => (s.kind === 'gas' || s.kind === 'station')
            && Math.hypot(s.x - ship.x, s.y - ship.y) < s.radius + 420);
        if (ship.fuel <= 0 && speed < 30 && !nearHelp) {
          strandedFor += dt;
          if (strandedFor > 3) events |= lose('Out of fuel, out of drift. The Vigil keeps its own counsel now.');
        } else strandedFor = 0;
      }
    }

    // One warning at a time, worst first, for the HUD to flash.
    const starDist = Math.hypot(star.x - ship.x, star.y - ship.y);
    state.warning = state.over ? null
      : ship.hull <= 25 ? 'HULL CRITICAL'
        : starDist < 620 ? 'STAR HEAT'
          : ship.fuel <= 18 ? 'LOW FUEL'
            : state.stormIn <= 120 ? 'STORM NEAR'
              : null;
    return events;
  }

  function setTarget(id) {
    state.targetId = id;
  }

  function targetSite() {
    return sites.find((s) => s.id === state.targetId) ?? null;
  }

  reset();
  return { state, reset, step, placeForTitle, setTarget, targetSite };
}
