// The art of the Reach, drawn fresh every frame from each site's seed: banded gas giants,
// continent oceans, cracked volcanic worlds, ringed ice, the station's turning ring, a
// derelict's broken spine, an anomaly's turning rings, and the survey ship Vigil herself.
// One light rules them all, falling from the upper left, so every world reads as a place.
import { hash01 } from './random.js';

const LIGHT = { x: -0.55, y: -0.78 };

function glow(ctx, x, y, radius, color, alpha) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function seeded(site, i) {
  return hash01(site.seed + i * 7919);
}

/** Surface detail inside the lit disc, one recipe per kind of world. */
function drawSurface(ctx, site, time) {
  const { x, y, radius: r, palette: p, kind } = site;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  if (kind === 'gas' || kind === 'storm') {
    // Wavy bands wrapped around the sphere, plus one great oval storm.
    for (let i = 0; i < 9; i += 1) {
      const bandY = y - r + (i + 0.5) * (r * 2 / 9);
      const wave = 4 + seeded(site, i) * 7;
      ctx.fillStyle = i % 2 === 0 ? p.detail : p.light;
      ctx.globalAlpha = 0.16 + seeded(site, i + 40) * 0.2;
      ctx.beginPath();
      ctx.moveTo(x - r, bandY);
      for (let px = -r; px <= r; px += r / 6) {
        ctx.lineTo(x + px, bandY + Math.sin(px / r * 3.1 + seeded(site, i + 80) * 6 + time * 0.02) * wave);
      }
      ctx.lineTo(x + r, bandY + r / 4.4);
      ctx.lineTo(x - r, bandY + r / 4.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = kind === 'gas' ? '#e88a5e' : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.32, y + r * 0.3, r * 0.3, r * 0.17, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.32, y + r * 0.3, r * 0.19, r * 0.1, -0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#fff2e0';
    ctx.fill();
  } else if (kind === 'ocean' || kind === 'jungle') {
    // Continent blobs clustered from the seed, with bright polar caps.
    for (let i = 0; i < 15; i += 1) {
      const a = seeded(site, i) * Math.PI * 2;
      const d = Math.sqrt(seeded(site, i + 30)) * r * 0.78;
      const bx = x + Math.cos(a) * d;
      const by = y + Math.sin(a) * d * 0.92;
      const br = r * (0.13 + seeded(site, i + 60) * 0.24);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = p.detail;
      for (let j = 0; j < 4; j += 1) {
        ctx.beginPath();
        ctx.arc(bx + (seeded(site, i * 4 + j + 90) - 0.5) * br, by + (seeded(site, i * 4 + j + 120) - 0.5) * br,
          br * (0.45 + seeded(site, i * 4 + j + 150) * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.94, r * 0.52, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.96, r * 0.44, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'desert') {
    // Dune arcs sweeping across the face, and darker rock country.
    for (let i = 0; i < 12; i += 1) {
      const yy = y - r + (i + seeded(site, i)) * (r * 2 / 12);
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = i % 2 === 0 ? p.detail : p.light;
      ctx.lineWidth = r * 0.055;
      ctx.beginPath();
      ctx.moveTo(x - r, yy);
      ctx.quadraticCurveTo(x, yy + r * (0.16 + seeded(site, i + 30) * 0.2), x + r, yy - r * 0.06);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i += 1) {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = p.dark;
      ctx.beginPath();
      ctx.ellipse(x + (seeded(site, i + 60) - 0.5) * r * 1.4, y + (seeded(site, i + 90) - 0.5) * r * 1.4,
        r * 0.22, r * 0.1, seeded(site, i + 120) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'ice') {
    // Blue melt patches and bright pressure cracks.
    for (let i = 0; i < 10; i += 1) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = p.detail;
      ctx.beginPath();
      ctx.ellipse(x + (seeded(site, i) - 0.5) * r * 1.5, y + (seeded(site, i + 30) - 0.5) * r * 1.5,
        r * (0.14 + seeded(site, i + 60) * 0.2), r * 0.09, seeded(site, i + 90) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i += 1) {
      let px = x + (seeded(site, i + 120) - 0.5) * r * 1.3;
      let py = y + (seeded(site, i + 150) - 0.5) * r * 1.3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let seg = 0; seg < 4; seg += 1) {
        px += (seeded(site, i * 4 + seg + 180) - 0.5) * r * 0.55;
        py += (seeded(site, i * 4 + seg + 210) - 0.5) * r * 0.55;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (kind === 'volcanic') {
    // Glowing crack networks and lava pools on a dark crust.
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i += 1) {
      let px = x + (seeded(site, i) - 0.5) * r * 1.35;
      let py = y + (seeded(site, i + 30) - 0.5) * r * 1.35;
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = p.detail;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = p.detail;
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let seg = 0; seg < 5; seg += 1) {
        px += (seeded(site, i * 5 + seg + 60) - 0.5) * r * 0.6;
        py += (seeded(site, i * 5 + seg + 110) - 0.5) * r * 0.6;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    for (let i = 0; i < 5; i += 1) {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffb454';
      ctx.beginPath();
      ctx.ellipse(x + (seeded(site, i + 170) - 0.5) * r * 1.3, y + (seeded(site, i + 200) - 0.5) * r * 1.3,
        r * 0.09, r * 0.05, seeded(site, i + 230) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'crystal') {
    // Facets: seeded triangles catching the light at different angles.
    for (let i = 0; i < 26; i += 1) {
      const a = seeded(site, i) * Math.PI * 2;
      const d = Math.sqrt(seeded(site, i + 40)) * r * 0.85;
      const cx = x + Math.cos(a) * d;
      const cy = y + Math.sin(a) * d;
      const s = r * (0.1 + seeded(site, i + 80) * 0.17);
      const rot = seeded(site, i + 120) * Math.PI * 2;
      ctx.globalAlpha = 0.35 + seeded(site, i + 160) * 0.5;
      ctx.fillStyle = i % 3 === 0 ? p.detail : i % 3 === 1 ? p.light : '#ffffff';
      ctx.beginPath();
      for (let v = 0; v < 3; v += 1) {
        const va = rot + v * (Math.PI * 2 / 3);
        const vx = cx + Math.cos(va) * s;
        const vy = cy + Math.sin(va) * s;
        if (v === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRing(ctx, site, front) {
  const { x, y, radius: r, palette: p } = site;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  for (let band = 0; band < 3; band += 1) {
    const rx = r * (1.45 + band * 0.24);
    const ry = rx * 0.34;
    ctx.globalAlpha = 0.5 - band * 0.13;
    ctx.strokeStyle = band === 1 ? p.light : p.detail;
    ctx.lineWidth = r * (0.13 - band * 0.03);
    ctx.beginPath();
    // The back half passes behind the world; the front half crosses its face.
    ctx.ellipse(0, 0, rx, ry, 0, front ? 0.12 : Math.PI + 0.12, front ? Math.PI - 0.12 : Math.PI * 2 - 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMoon(ctx, site, time, front) {
  const orbit = site.radius * 1.85;
  const angle = time * 0.05 + seeded(site, 7) * Math.PI * 2;
  const behind = Math.sin(angle) < 0;
  if (behind === front) return;
  const mx = site.x + Math.cos(angle) * orbit;
  const my = site.y + Math.sin(angle) * orbit * 0.42;
  const mr = site.radius * 0.17;
  const grad = ctx.createRadialGradient(mx + LIGHT.x * mr, my + LIGHT.y * mr, mr * 0.1, mx, my, mr * 1.25);
  grad.addColorStop(0, '#e8ecf2');
  grad.addColorStop(0.6, '#9aa8ba');
  grad.addColorStop(1, '#39424f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
}

/** A planet or gas giant: atmosphere, ring, lit sphere, surface, terminator, moon. */
export function drawPlanet(ctx, site, time) {
  const { x, y, radius: r, palette: p } = site;
  glow(ctx, x, y, r * 1.55, p.rim, 0.16);
  if (site.ring) drawRing(ctx, site, false);
  if (site.moon) drawMoon(ctx, site, time, false);

  const grad = ctx.createRadialGradient(
    x + LIGHT.x * r * 0.72, y + LIGHT.y * r * 0.72, r * 0.12,
    x, y, r * 1.28,
  );
  grad.addColorStop(0, p.light);
  grad.addColorStop(0.45, p.base);
  grad.addColorStop(1, p.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  drawSurface(ctx, site, time);

  // Terminator: night falls across the side away from the light.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const night = ctx.createLinearGradient(x + LIGHT.x * r, y + LIGHT.y * r, x - LIGHT.x * r, y - LIGHT.y * r);
  night.addColorStop(0.42, 'rgba(2, 4, 12, 0)');
  night.addColorStop(0.78, 'rgba(2, 4, 12, 0.55)');
  night.addColorStop(1, 'rgba(2, 4, 12, 0.88)');
  ctx.fillStyle = night;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // A breath of atmosphere along the lit limb.
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = p.rim;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, r - 1.2, Math.atan2(LIGHT.y, LIGHT.x) - 1.15, Math.atan2(LIGHT.y, LIGHT.x) + 1.15);
  ctx.stroke();
  ctx.restore();

  if (site.ring) drawRing(ctx, site, true);
  if (site.moon) drawMoon(ctx, site, time, true);
}

function drawStation(ctx, site, time) {
  const { x, y } = site;
  glow(ctx, x, y, 150, '#57e6d9', 0.13);
  ctx.save();
  ctx.translate(x, y);
  // Solar wings.
  ctx.fillStyle = '#274b73';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * 0.5);
    ctx.fillRect(side * 46, -13, side * 62, 26);
    ctx.strokeStyle = 'rgba(159, 232, 255, 0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(side * (46 + i * 15.5), -13);
      ctx.lineTo(side * (46 + i * 15.5), 13);
      ctx.stroke();
    }
    ctx.restore();
  }
  // The turning habitat ring and its spokes.
  ctx.strokeStyle = '#c9d4de';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(87, 230, 217, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 52, time * 0.12, time * 0.12 + 4.4);
  ctx.stroke();
  ctx.strokeStyle = '#8fa3b5';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const a = time * 0.12 + i * Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * 50, Math.sin(a) * 50);
    ctx.stroke();
  }
  // Hub and dock lights.
  const hub = ctx.createRadialGradient(-6, -8, 2, 0, 0, 24);
  hub.addColorStop(0, '#ffffff');
  hub.addColorStop(0.6, '#b8c8d8');
  hub.addColorStop(1, '#54687c');
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i += 1) {
    const a = time * 0.12 + i * Math.PI / 4;
    const blink = Math.sin(time * 2.4 + i * 1.7) > 0.25;
    ctx.fillStyle = blink ? '#ffd27a' : '#6e5a34';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 52, Math.sin(a) * 52, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCache(ctx, site, time) {
  const bob = Math.sin(time * 0.9 + seeded(site, 3) * 6) * 3;
  ctx.save();
  ctx.translate(site.x, site.y + bob);
  ctx.rotate(Math.sin(time * 0.3 + seeded(site, 5) * 6) * 0.35);
  glow(ctx, 0, 0, 52, '#ffb454', 0.2);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(-13, -9, 26, 18);
  ctx.fillStyle = '#c98a45';
  ctx.fillRect(-13, -9, 26, 6);
  ctx.fillStyle = '#5e3c1c';
  ctx.fillRect(-3, -9, 6, 18);
  ctx.fillStyle = '#a86e34';
  ctx.fillRect(-9, 9, 18, 8);
  const blink = Math.sin(time * 3.2) > 0.1;
  ctx.fillStyle = blink ? '#8fe388' : '#2e5e2a';
  ctx.beginPath();
  ctx.arc(0, -15, 3.4, 0, Math.PI * 2);
  ctx.fill();
  if (blink) glow(ctx, 0, -15, 22, '#8fe388', 0.5);
  ctx.restore();
}

function drawDerelict(ctx, site, time) {
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(seeded(site, 9) * Math.PI * 2 + time * 0.008);
  glow(ctx, 0, 0, 84, '#93a7ba', 0.1);
  // A broken spine: hull forward, wing sheared away, engine dark.
  ctx.fillStyle = '#5e6e7e';
  ctx.beginPath();
  ctx.moveTo(44, 0);
  ctx.lineTo(16, -9);
  ctx.lineTo(-30, -7);
  ctx.lineTo(-44, -16);
  ctx.lineTo(-38, 0);
  ctx.lineTo(-44, 15);
  ctx.lineTo(-26, 8);
  ctx.lineTo(14, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#46545f';
  ctx.beginPath();
  ctx.moveTo(4, -8);
  ctx.lineTo(-16, -34);
  ctx.lineTo(-26, -30);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 28, 38, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, -8);
  ctx.lineTo(10, 9);
  ctx.moveTo(-12, -7);
  ctx.lineTo(-18, 8);
  ctx.stroke();
  // One window still lit, flickering.
  const flicker = Math.sin(time * 7.3) + Math.sin(time * 13.1) > 0.9;
  ctx.fillStyle = flicker ? '#ffd27a' : '#4a4234';
  ctx.fillRect(24, -3, 5, 4);
  // Debris keeping station around her.
  ctx.fillStyle = '#7e8fa0';
  for (let i = 0; i < 9; i += 1) {
    const a = seeded(site, i + 20) * Math.PI * 2 + time * 0.02;
    const d = 52 + seeded(site, i + 40) * 46;
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.7);
    ctx.rotate(seeded(site, i + 60) * 3 + time * 0.1);
    ctx.fillRect(-3, -2, 6, 4);
    ctx.restore();
  }
  ctx.restore();
}

function drawAnomaly(ctx, site, time) {
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.1 + seeded(site, 4) * 6);
  glow(ctx, site.x, site.y, 150 * pulse, '#ff7ad9', 0.32);
  glow(ctx, site.x, site.y, 70 * pulse, '#b79cff', 0.4);
  ctx.save();
  ctx.translate(site.x, site.y);
  for (let ringI = 0; ringI < 3; ringI += 1) {
    const r = 26 + ringI * 17;
    ctx.save();
    ctx.rotate(time * (0.35 - ringI * 0.11) * (ringI % 2 === 0 ? 1 : -1));
    ctx.strokeStyle = ringI === 1 ? '#57e6d9' : '#ff7ad9';
    ctx.globalAlpha = 0.75 - ringI * 0.16;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([r * 0.55, r * 0.34]);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.62, ringI * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 17 * pulse);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.4, '#ffc8ec');
  core.addColorStop(1, 'rgba(255, 122, 217, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 17 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Shards in slow orbit.
  ctx.fillStyle = '#e8dcff';
  for (let i = 0; i < 6; i += 1) {
    const a = time * 0.4 + i * Math.PI / 3;
    const d = 58 + Math.sin(time * 0.9 + i) * 7;
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.66);
    ctx.rotate(a + time * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(3.4, 4);
    ctx.lineTo(-3.4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawBeacon(ctx, site, time, grand, ready) {
  const lit = site.scanned;
  const scale = grand ? 1.9 : 1;
  const pulse = 0.7 + 0.3 * Math.sin(time * 2.6 + seeded(site, 6) * 6);
  if (lit || ready) glow(ctx, site.x, site.y, (grand ? 330 : 150) * pulse, grand ? '#ffe9a8' : '#57e6d9', lit ? 0.4 : 0.22);
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.scale(scale, scale);
  // Orbiting ring segments, turning like a slow gyroscope.
  for (let i = 0; i < 2; i += 1) {
    ctx.save();
    ctx.rotate(time * (0.22 + i * 0.13) * (i === 0 ? 1 : -1));
    ctx.strokeStyle = lit || ready ? '#ffe9a8' : '#5d7186';
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30 + i * 9, (30 + i * 9) * 0.42, i * 1.1, 0.4, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // The spire: a long diamond of pale stone and brass.
  const spire = ctx.createLinearGradient(-9, 0, 9, 0);
  spire.addColorStop(0, '#8fa3b5');
  spire.addColorStop(0.45, '#f2ead8');
  spire.addColorStop(1, '#6e5a34');
  ctx.fillStyle = spire;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 34);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98a45';
  ctx.fillRect(-13, -3, 26, 6);
  // The lamp.
  const lampColor = lit ? '#ffffff' : ready ? '#ffe9a8' : '#54687c';
  ctx.fillStyle = lampColor;
  ctx.beginPath();
  ctx.arc(0, -34, 5.5 * pulse + 2, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    // A column of light standing up from the lamp.
    const beam = ctx.createLinearGradient(0, -34, 0, -340);
    beam.addColorStop(0, 'rgba(255, 240, 200, 0.5)');
    beam.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(4, -34);
    ctx.lineTo(15, -340);
    ctx.lineTo(-15, -340);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStar(ctx, site, time) {
  const { x, y, radius: r } = site;
  glow(ctx, x, y, r * 3.4, '#ff9a3d', 0.34);
  glow(ctx, x, y, r * 2.1, '#ffd27a', 0.4);
  // Corona streamers, breathing.
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + Math.sin(time * 0.24 + i) * 0.06;
    const len = r * (1.35 + 0.4 * Math.sin(time * 0.7 + i * 2.3));
    const grad = ctx.createLinearGradient(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, Math.cos(a) * len, Math.sin(a) * len);
    grad.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.16) * len * 0.8, Math.sin(a + 0.16) * len * 0.8,
      Math.cos(a + 0.3) * len, Math.sin(a + 0.3) * len,
    );
    ctx.stroke();
  }
  ctx.restore();
  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  body.addColorStop(0, '#fff6dc');
  body.addColorStop(0.55, '#ffd27a');
  body.addColorStop(0.88, '#ff9a3d');
  body.addColorStop(1, '#e86a24');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Granulation: brighter cells drifting across the face.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 26; i += 1) {
    const a = seeded(site, i) * Math.PI * 2;
    const d = Math.sqrt(seeded(site, i + 40)) * r * 0.9;
    ctx.globalAlpha = 0.16 + 0.12 * Math.sin(time * 1.3 + i * 1.9);
    ctx.fillStyle = '#fff2c8';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.06 + seeded(site, i + 80) * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One asteroid: an irregular seeded polygon with a lit rim and craters. */
export function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  const r = rock.radius;
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const d = r * (0.68 + hash01(rock.seed + i * 131) * 0.42);
    const px = Math.cos(a) * d;
    const py = Math.sin(a) * d;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#8d8276');
  grad.addColorStop(0.55, '#5c554c');
  grad.addColorStop(1, '#2c2824');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 220, 200, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(20, 18, 16, 0.5)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc((hash01(rock.seed + i * 57) - 0.5) * r, (hash01(rock.seed + i * 91) - 0.5) * r,
      r * (0.14 + hash01(rock.seed + i * 113) * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw one site by its kind. `ready` marks the First Beacon once it can be relit. */
export function drawSite(ctx, site, time, ready) {
  switch (site.kind) {
    case 'station': drawStation(ctx, site, time); break;
    case 'cache': drawCache(ctx, site, time); break;
    case 'derelict': drawDerelict(ctx, site, time); break;
    case 'anomaly': drawAnomaly(ctx, site, time); break;
    case 'beacon': drawBeacon(ctx, site, time, false, false); break;
    case 'firstbeacon': drawBeacon(ctx, site, time, true, ready); break;
    case 'star': drawStar(ctx, site, time); break;
    default: drawPlanet(ctx, site, time); break;
  }
}

/**
 * The Vigil: a long survey hull with swept wings, a glass canopy, and a flame that
 * stretches when she burns. Drawn nose-east, rotated to her heading.
 */
export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.18, 1.18);

  if (ship.thrusting) {
    const flicker = 0.82 + 0.3 * Math.sin(time * 47) + 0.12 * Math.sin(time * 89);
    const len = (ship.boosting ? 58 : 36) * flicker;
    const flame = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    flame.addColorStop(0, ship.boosting ? 'rgba(220, 248, 255, 0.95)' : 'rgba(255, 240, 210, 0.95)');
    flame.addColorStop(0.35, ship.boosting ? 'rgba(87, 200, 255, 0.75)' : 'rgba(255, 170, 70, 0.8)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -5.5);
    ctx.quadraticCurveTo(-14 - len * 0.55, -3.4, -14 - len, 0);
    ctx.quadraticCurveTo(-14 - len * 0.55, 3.4, -13, 5.5);
    ctx.closePath();
    ctx.fill();
    glow(ctx, -16, 0, ship.boosting ? 46 : 32, ship.boosting ? '#57c8ff' : '#ffb454', 0.5);
  }
  if (ship.braking) {
    glow(ctx, 17, -7, 17, '#9fe8ff', 0.65);
    glow(ctx, 17, 7, 17, '#9fe8ff', 0.65);
  }

  // Wings, swept back with glowing survey tips.
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(0, 0, -16, side * 26);
    wing.addColorStop(0, '#dfe9f2');
    wing.addColorStop(1, '#7e97ac');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(7, side * 4);
    ctx.lineTo(-9, side * 25);
    ctx.lineTo(-17, side * 25);
    ctx.lineTo(-13, side * 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.moveTo(-9, side * 25);
    ctx.lineTo(-17, side * 25);
    ctx.lineTo(-15.5, side * 19);
    ctx.lineTo(-11, side * 19);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a long spine from nose to engine bell.
  const hull = ctx.createLinearGradient(0, -8, 0, 8);
  hull.addColorStop(0, '#ffffff');
  hull.addColorStop(0.5, '#d5e2ee');
  hull.addColorStop(1, '#8299ae');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.quadraticCurveTo(14, -6.5, 2, -7.5);
  ctx.lineTo(-12, -6);
  ctx.lineTo(-16, -3.5);
  ctx.lineTo(-16, 3.5);
  ctx.lineTo(-12, 6);
  ctx.lineTo(2, 7.5);
  ctx.quadraticCurveTo(14, 6.5, 24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 48, 66, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Amber survey stripe and panel seams.
  ctx.fillStyle = '#ffb454';
  ctx.beginPath();
  ctx.moveTo(15, -4.6);
  ctx.lineTo(-11, -3.4);
  ctx.lineTo(-11, -1.2);
  ctx.lineTo(17, -2.4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 96, 120, 0.6)';
  ctx.beginPath();
  ctx.moveTo(4, -7);
  ctx.lineTo(4, 7);
  ctx.moveTo(-8, -6.2);
  ctx.lineTo(-8, 6.2);
  ctx.stroke();

  // Canopy glass.
  const glass = ctx.createRadialGradient(11, -2, 1, 10, 0, 8);
  glass.addColorStop(0, '#d8fbff');
  glass.addColorStop(0.55, '#57c8e6');
  glass.addColorStop(1, '#1c5a78');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(10, 0, 7.5, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Engine bell.
  ctx.fillStyle = '#46586a';
  ctx.beginPath();
  ctx.moveTo(-16, -4.5);
  ctx.lineTo(-19.5, -6);
  ctx.lineTo(-19.5, 6);
  ctx.lineTo(-16, 4.5);
  ctx.closePath();
  ctx.fill();

  // Navigation lights: red to port, green to starboard, a white strobe astern.
  const blink = Math.sin(time * 4.2) > 0.55;
  ctx.fillStyle = blink ? '#ff5a6e' : '#7e2a34';
  ctx.beginPath();
  ctx.arc(-13, -25, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#5aff8a' : '#2a7e44';
  ctx.beginPath();
  ctx.arc(-13, 25, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(time * 2.1) > 0.92) glow(ctx, -19, 0, 15, '#ffffff', 0.8);

  ctx.restore();
}
