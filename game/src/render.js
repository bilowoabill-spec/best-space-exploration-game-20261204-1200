// Scene composition: the camera that follows the Vigil with a lean into her drift, the
// world drawn in depth order (star, worlds, wrecks and beacons, rocks, particles, ship),
// name labels and target markers over it, and the instruments from hud.js on top. The
// 1280x720 logical frame is scaled to fit the window and centred.
import { FONT, PALETTE, SENSOR, VIEW } from './config.js';
import { drawRock, drawShip, drawSite } from './planets.js';
import { drawChart, drawHud, drawOver, drawPaused, drawTitle } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas, backdrop) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const camera = { x: 0, y: 0, zoom: 1, targetZoom: 1, snapped: false };

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    view.x = (canvas.width - VIEW.width * view.scale) / 2;
    view.y = (canvas.height - VIEW.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  /** Client pixels to logical view coordinates, for the mouse. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  /** Logical view coordinates to world coordinates, through the camera. */
  function toWorld(point) {
    return {
      x: camera.x + (point.x - VIEW.width / 2) / camera.zoom,
      y: camera.y + (point.y - VIEW.height / 2) / camera.zoom,
    };
  }

  /** Follow the ship, leaning into her velocity so the way ahead is the way you see. */
  function followCamera(state, dt, titleMode) {
    const { ship } = state;
    const lookX = titleMode ? 60 : Math.max(-190, Math.min(190, ship.vx * 0.55));
    const lookY = titleMode ? 0 : Math.max(-130, Math.min(130, ship.vy * 0.55));
    const tx = ship.x + lookX;
    const ty = ship.y + lookY;
    if (!camera.snapped || dt === 0) {
      camera.x = tx;
      camera.y = ty;
      camera.zoom = camera.targetZoom;
      camera.snapped = true;
    } else {
      const k = 1 - Math.exp(-3.4 * dt);
      camera.x += (tx - camera.x) * k;
      camera.y += (ty - camera.y) * k;
      camera.zoom += (camera.targetZoom - camera.zoom) * (1 - Math.exp(-5 * dt));
    }
  }

  function inView(x, y, margin) {
    const halfW = VIEW.width / 2 / camera.zoom + margin;
    const halfH = VIEW.height / 2 / camera.zoom + margin;
    return Math.abs(x - camera.x) < halfW && Math.abs(y - camera.y) < halfH;
  }

  function drawLabels(state) {
    const { ship } = state;
    ctx.textAlign = 'center';
    for (const site of state.sites) {
      if (!inView(site.x, site.y, site.radius + 90)) continue;
      const dist = Math.hypot(site.x - ship.x, site.y - ship.y);
      const labelY = site.y - site.radius - 26 / camera.zoom;
      if (site.revealed) {
        const size = Math.max(12, 15 / camera.zoom);
        ctx.font = `700 ${size}px ${FONT}`;
        ctx.fillStyle = site.kind === 'firstbeacon' ? '#ffe9a8'
          : site.scanned ? 'rgba(200, 216, 230, 0.75)' : PALETTE.ink;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 5;
        ctx.fillText(site.scanned ? `✓ ${site.name}` : site.name, site.x, labelY);
        if (camera.zoom > 0.72 && site.kind !== 'station') {
          ctx.font = `600 ${Math.max(10, 11.5 / camera.zoom)}px ${FONT}`;
          ctx.fillStyle = 'rgba(147, 167, 186, 0.9)';
          ctx.fillText(site.label.toUpperCase(), site.x, labelY + size + 3);
        }
        ctx.shadowBlur = 0;
        // A small diamond over anything still worth scanning.
        if (!site.scanned && site.kind !== 'station') {
          const bob = Math.sin(state.time * 2.6 + site.id) * 3;
          const dy = labelY - size - 12 / camera.zoom + bob;
          ctx.fillStyle = PALETTE.amber;
          ctx.beginPath();
          ctx.moveTo(site.x, dy - 6 / camera.zoom);
          ctx.lineTo(site.x + 4.5 / camera.zoom, dy);
          ctx.lineTo(site.x, dy + 6 / camera.zoom);
          ctx.lineTo(site.x - 4.5 / camera.zoom, dy);
          ctx.closePath();
          ctx.fill();
        }
      } else if (dist < SENSOR.blip) {
        ctx.font = `700 ${Math.max(11, 12.5 / camera.zoom)}px ${FONT}`;
        ctx.fillStyle = 'rgba(147, 167, 186, 0.8)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 5;
        ctx.fillText('? UNKNOWN SIGNAL', site.x, labelY);
        ctx.shadowBlur = 0;
      }
    }
  }

  function drawTargetMarker(state, target) {
    if (!target) return;
    const { ship } = state;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 180, 84, 0.55)';
    ctx.lineWidth = 1.6 / camera.zoom;
    ctx.setLineDash([10 / camera.zoom, 9 / camera.zoom]);
    ctx.lineDashOffset = -state.time * 26 / camera.zoom;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Rotating corner brackets around the target.
    const r = target.radius + 26 / camera.zoom;
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2.4 / camera.zoom;
    for (let i = 0; i < 4; i += 1) {
      const a = state.time * 0.7 + i * Math.PI / 2;
      const cx = target.x + Math.cos(a) * r;
      const cy = target.y + Math.sin(a) * r;
      ctx.beginPath();
      ctx.arc(cx, cy, 11 / camera.zoom, a + 2.2, a + 4.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScanBeam(state) {
    const { ship, scanTarget, scanProgress } = state;
    if (!scanTarget || scanProgress <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createLinearGradient(ship.x, ship.y, scanTarget.x, scanTarget.y);
    grad.addColorStop(0, 'rgba(87, 230, 217, 0.0)');
    grad.addColorStop(0.5, 'rgba(87, 230, 217, 0.5)');
    grad.addColorStop(1, 'rgba(87, 230, 217, 0.05)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4 / camera.zoom;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(scanTarget.x, scanTarget.y);
    ctx.stroke();
    // Progress arc around the ship.
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3.4 / camera.zoom;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 34 / camera.zoom, -Math.PI / 2,
      -Math.PI / 2 + Math.min(1, scanProgress) * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(state) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of state.particles) {
      const fade = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.globalAlpha = fade * 0.45;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2 / camera.zoom;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = fade * (p.kind === 'exhaust' ? 0.5 : 0.85);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'exhaust' ? 1.6 - fade * 0.6 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawEdgeArrow(state, target) {
    if (!target || inView(target.x, target.y, -40)) return;
    const dx = target.x - camera.x;
    const dy = target.y - camera.y;
    const angle = Math.atan2(dy, dx);
    const marginX = VIEW.width / 2 - 54;
    const marginY = VIEW.height / 2 - 54;
    const scale = Math.min(marginX / Math.abs(Math.cos(angle) || 0.001),
      marginY / Math.abs(Math.sin(angle) || 0.001));
    const x = VIEW.width / 2 + Math.cos(angle) * scale;
    const y = VIEW.height / 2 + Math.sin(angle) * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const dist = Math.round(Math.hypot(target.x - state.ship.x, target.y - state.ship.y));
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.textAlign = 'center';
    ctx.fillText(`${target.name} · ${dist.toLocaleString('en-US')}`, x, y + 26);
  }

  /** Paint one frame: backdrop, world, instruments, and the screen over them. */
  function draw(state, screen, ui, dt) {
    followCamera(state, dt, screen === SCREEN_TITLE);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    backdrop.draw(ctx, camera, VIEW, state.time);

    // World space, with a breath of shake after a hard knock.
    const shakeX = state.shake > 0 ? Math.sin(state.time * 91) * state.shake * 0.5 : 0;
    const shakeY = state.shake > 0 ? Math.cos(state.time * 113) * state.shake * 0.5 : 0;
    ctx.save();
    ctx.translate(VIEW.width / 2 + shakeX, VIEW.height / 2 + shakeY);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Depth order: the star and worlds first, then the small bright things, then the ship.
    const order = { star: 0, gas: 1, ocean: 1, desert: 1, ice: 1, jungle: 1, volcanic: 1, crystal: 1, storm: 1, station: 2, derelict: 2, cache: 2, beacon: 2, firstbeacon: 2, anomaly: 3 };
    const visible = state.sites
      .filter((site) => inView(site.x, site.y, site.radius * 2.6 + 240))
      .sort((a, b) => order[a.kind] - order[b.kind]);
    for (const site of visible) drawSite(ctx, site, state.time, state.beaconReady);
    for (const rock of state.rocks) {
      if (inView(rock.x, rock.y, 80)) drawRock(ctx, rock);
    }
    drawTargetMarker(state, ui.target);
    drawParticles(state);
    drawScanBeam(state);
    if (!state.over || state.over.won) drawShip(ctx, state.ship, state.time);
    drawLabels(state);
    ctx.restore();

    // Vignette, and a red edge when the hull is freshly hurt.
    const vignette = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95,
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, state.shake > 5 ? 'rgba(120, 10, 20, 0.42)' : 'rgba(0, 0, 0, 0.4)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, state, ui.best, state.time);
      return;
    }
    drawEdgeArrow(state, ui.target);
    if (screen === SCREEN_OVER) {
      drawOver(ctx, state, ui.best);
      return;
    }
    drawHud(ctx, state, ui);
    if (ui.chartOpen) drawChart(ctx, state, ui.target);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }

  return { draw, toLogical, toWorld, camera };
}
