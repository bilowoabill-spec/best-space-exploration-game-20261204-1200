// The ship's instruments, drawn over the world: fuel and hull gauges, the objective, the
// mission clock and storm countdown, the survey log filling with discoveries, the corner
// chart, the full star chart, discovery banners, and the title, pause and end screens.
// The fiction is a cartographer's chart-room: glassy panels, cyan edges, mono figures.
import { BEACON_SURVEYS, FONT, MONO, PALETTE, SHIP, VIEW, WORLD } from './config.js';
import { KIND_INFO } from './sites.js';

function font(ctx, size, weight = 400, mono = false) {
  ctx.font = `${weight} ${size}px ${mono ? MONO : FONT}`;
}

function spaced(ctx, value) {
  try { ctx.letterSpacing = value; } catch { /* older canvas: spacing is a nicety */ }
}

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  // A hairline of light along the top edge, like glass catching the lamp.
  ctx.beginPath();
  ctx.moveTo(x + radius, y + 0.5);
  ctx.lineTo(x + w - radius, y + 0.5);
  ctx.strokeStyle = 'rgba(200, 245, 255, 0.35)';
  ctx.stroke();
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function clockText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function gauge(ctx, x, y, w, label, value, max, color, danger) {
  font(ctx, 11, 700);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, x, y);
  spaced(ctx, '0px');
  font(ctx, 15, 700, true);
  ctx.fillStyle = danger ? PALETTE.rose : PALETTE.ink;
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + w, y);
  const barY = y + 6;
  const barH = 9;
  ctx.beginPath();
  ctx.roundRect(x, barY, w, barH, 4.5);
  ctx.fillStyle = 'rgba(120, 150, 175, 0.22)';
  ctx.fill();
  const fill = Math.max(0, Math.min(1, value / max));
  if (fill > 0) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffffff');
    ctx.beginPath();
    ctx.roundRect(x, barY, Math.max(barH, w * fill), barH, 4.5);
    ctx.fillStyle = danger ? PALETTE.rose : grad;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(160, 200, 225, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 4) * i, barY + 1.5);
    ctx.lineTo(x + (w / 4) * i, barY + barH - 1.5);
    ctx.stroke();
  }
}

function drawResources(ctx, state, time) {
  const { ship } = state;
  panel(ctx, 16, 16, 312, 104);
  font(ctx, 12, 700);
  spaced(ctx, '3px');
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'left';
  ctx.fillText('SV VIGIL · SURVEY SHIP', 32, 40);
  spaced(ctx, '0px');
  const fuelDanger = ship.fuel <= 18 && Math.sin(time * 6) > -0.4;
  const hullDanger = ship.hull <= 25 && Math.sin(time * 6) > -0.4;
  gauge(ctx, 32, 62, 280, 'FUEL', ship.fuel, SHIP.fuelTank, '#ffb454', fuelDanger);
  gauge(ctx, 32, 98, 280, 'HULL', ship.hull, SHIP.hullMax, '#57e6d9', hullDanger);
}

function drawClock(ctx, state) {
  const x = VIEW.width - 268;
  panel(ctx, x, 16, 252, 104);
  font(ctx, 11, 700);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY SCORE', x + 16, 38);
  ctx.fillText('MISSION CLOCK', x + 16, 74);
  ctx.fillText('STORM IN', x + 140, 74);
  spaced(ctx, '0px');
  font(ctx, 26, 700, true);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(state.score.toLocaleString('en-US'), x + 16, 64);
  font(ctx, 17, 700, true);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(clockText(state.time), x + 16, 96);
  ctx.fillStyle = state.stormIn <= 120 ? PALETTE.rose : PALETTE.cyan;
  ctx.fillText(clockText(state.stormIn), x + 140, 96);
}

function drawObjective(ctx, state, target) {
  font(ctx, 14.5, 600);
  const text = state.objective;
  const w = ctx.measureText(text).width + 120;
  const x = (VIEW.width - w) / 2;
  panel(ctx, x, 16, w, 40, 20);
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(x + 24, 36, 5, 0, Math.PI * 2);
  ctx.fill();
  font(ctx, 11, 700);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', x + 38, 41);
  spaced(ctx, '0px');
  font(ctx, 14.5, 600);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(text, x + 122, 41);
  if (target) {
    const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
    const fuelEst = Math.max(1, Math.round(dist / 95));
    font(ctx, 12.5, 600, true);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(`TARGET ${target.name.toUpperCase()} · ${Math.round(dist).toLocaleString('en-US')} · ≈${fuelEst} FUEL`,
      VIEW.width / 2, 76);
  }
  if (state.warning) {
    font(ctx, 15, 800);
    spaced(ctx, '3px');
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(state.time * 7) > -0.2 ? PALETTE.rose : 'rgba(255, 122, 138, 0.35)';
    ctx.fillText(`⚠ ${state.warning}`, VIEW.width / 2, target ? 100 : 82);
    spaced(ctx, '0px');
  }
}

function drawLog(ctx, state) {
  const w = 312;
  const x = VIEW.width - w - 16;
  const y = 132;
  // Measure the entries first: the panel hugs the log instead of looming empty early on.
  const entries = [...state.log].reverse();
  const measured = [];
  let needed = 58;
  for (const entry of entries) {
    font(ctx, 12.5, 400);
    const lines = wrap(ctx, entry.text, w - 44).slice(0, 3);
    const entryH = 20 + lines.length * 16 + 8;
    if (needed + entryH > 436 - 26) break;
    measured.push({ entry, lines, entryH });
    needed += entryH + 6;
  }
  const h = Math.min(436, needed + 30);
  panel(ctx, x, y, w, h);
  font(ctx, 12, 700);
  spaced(ctx, '3px');
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY LOG', x + 16, y + 26);
  spaced(ctx, '0px');
  font(ctx, 12, 700, true);
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'right';
  ctx.fillText(`${state.surveyed} / ${state.surveyable} surveyed`, x + w - 16, y + 26);
  ctx.strokeStyle = 'rgba(87, 230, 217, 0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 36);
  ctx.lineTo(x + w - 16, y + 36);
  ctx.stroke();

  // Newest first; each entry is a name, its kind, and the finding in the log's own words.
  let cursor = y + 58;
  for (let i = 0; i < measured.length; i += 1) {
    const { entry, lines, entryH } = measured[i];
    if (i === 0 && state.surveyed > 0) {
      ctx.beginPath();
      ctx.roundRect(x + 8, cursor - 16, w - 16, entryH + 2, 8);
      ctx.fillStyle = 'rgba(87, 230, 217, 0.09)';
      ctx.fill();
    }
    ctx.fillStyle = KIND_INFO[entry.kind]?.color ?? PALETTE.ink;
    ctx.beginPath();
    ctx.arc(x + 20, cursor - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    font(ctx, 14, 700);
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'left';
    ctx.fillText(entry.name, x + 32, cursor);
    if (entry.points > 0) {
      font(ctx, 12.5, 700, true);
      ctx.fillStyle = PALETTE.amber;
      ctx.textAlign = 'right';
      ctx.fillText(`+${entry.points}`, x + w - 16, cursor);
    }
    font(ctx, 10.5, 700);
    spaced(ctx, '1.5px');
    ctx.fillStyle = PALETTE.faint;
    ctx.textAlign = 'left';
    ctx.fillText(entry.label.toUpperCase(), x + 32, cursor + 15);
    spaced(ctx, '0px');
    font(ctx, 12.5, 400);
    ctx.fillStyle = PALETTE.muted;
    lines.forEach((line, li) => ctx.fillText(line, x + 32, cursor + 33 + li * 16));
    cursor += entryH + 6;
  }
  font(ctx, 11, 500);
  ctx.fillStyle = PALETTE.faint;
  ctx.textAlign = 'left';
  ctx.fillText('L hides the log · M opens the chart', x + 16, y + h - 14);
}

function chartPoint(site, x, y, w, h) {
  return { x: x + (site.x / WORLD.width) * w, y: y + (site.y / WORLD.height) * h };
}

function drawChartDots(ctx, state, x, y, w, h, labelled) {
  const { ship } = state;
  for (const site of state.sites) {
    const p = chartPoint(site, x, y, w, h);
    const dist = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (site.revealed) {
      ctx.fillStyle = KIND_INFO[site.kind].color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, site.kind === 'firstbeacon' ? 5 : 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (site.scanned) {
        ctx.strokeStyle = 'rgba(232, 241, 248, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (labelled && (site.kind === 'station' || site.kind === 'firstbeacon' || site.kind === 'star')) {
        font(ctx, 11, 700);
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = 'center';
        ctx.fillText(site.name, p.x, p.y - 10);
      }
    } else if (dist < 2700) {
      // A bare signal: something is there, the chart does not yet know what.
      ctx.fillStyle = 'rgba(147, 167, 186, 0.75)';
      font(ctx, 10, 700, true);
      ctx.textAlign = 'center';
      ctx.fillText('?', p.x, p.y + 3.5);
    }
  }
  // The ship, as a small arrow on her heading.
  const sp = chartPoint(ship, x, y, w, h);
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4.4);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-5, 4.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return sp;
}

function drawMinimap(ctx, state, target) {
  const x = 16;
  const y = VIEW.height - 184;
  const w = 252;
  const h = 168;
  panel(ctx, x, y, w, h);
  font(ctx, 11, 700);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'left';
  ctx.fillText('CHART OF THE REACH', x + 14, y + 22);
  spaced(ctx, '0px');
  const mx = x + 14;
  const my = y + 32;
  const mw = w - 28;
  const mh = h - 46;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.fillStyle = 'rgba(6, 12, 24, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(87, 230, 217, 0.22)';
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.clip();
  if (target) {
    const a = chartPoint(state.ship, mx, my, mw, mh);
    const b = chartPoint(target, mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(255, 180, 84, 0.75)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawChartDots(ctx, state, mx, my, mw, mh, false);
  ctx.restore();
}

function drawPrompt(ctx, state) {
  let text = null;
  const { scanTarget, scanBlocked, scanProgress } = state;
  if (state.over) text = null;
  else if (scanTarget && scanBlocked === 'sealed') {
    text = `The First Beacon is sealed — survey ${Math.max(0, BEACON_SURVEYS - state.surveyed)} more sites to triangulate it`;
  } else if (scanTarget && scanBlocked === 'fast') {
    text = `Too fast to scan ${scanTarget.name} — brake with S`;
  } else if (scanTarget && scanProgress > 0.02) {
    text = `Scanning ${scanTarget.name}…`;
  } else if (scanTarget) {
    text = `Hold E to scan ${scanTarget.name} · ${scanTarget.label}`;
  } else if (state.scooping) text = 'Scooping fuel from the cloud tops…';
  else if (state.docked) text = 'Port Sable services: refuelling and repairing';
  if (!text) return;
  font(ctx, 15, 600);
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 58;
  panel(ctx, x, y, w, 38, 19);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y + 25);
  if (scanTarget && scanProgress > 0.02) {
    ctx.beginPath();
    ctx.roundRect(x + 14, y + 30, (w - 28) * Math.min(1, scanProgress), 3.5, 2);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fill();
  }
}

function drawBanner(ctx, state) {
  const banner = state.banner;
  if (!banner) return;
  const t = banner.t;
  const rise = Math.min(1, t / 0.45);
  const fade = t > 4.4 ? Math.max(0, 1 - (t - 4.4) / 0.8) : 1;
  const w = 600;
  const h = 122;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 210 + (1 - rise) * 26;
  ctx.save();
  ctx.globalAlpha = fade;
  panel(ctx, x, y, w, h, 14);
  ctx.fillStyle = KIND_INFO[banner.kind]?.color ?? PALETTE.amber;
  ctx.fillRect(x, y + 14, 4, h - 28);
  font(ctx, 11, 800);
  spaced(ctx, '3px');
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'left';
  ctx.fillText(`✦ DISCOVERY — ${banner.label.toUpperCase()}`, x + 24, y + 28);
  spaced(ctx, '0px');
  font(ctx, 25, 800);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(banner.name, x + 24, y + 58);
  font(ctx, 13.5, 400);
  ctx.fillStyle = PALETTE.muted;
  const lines = wrap(ctx, banner.text, w - 170).slice(0, 2);
  lines.forEach((line, i) => ctx.fillText(line, x + 24, y + 80 + i * 17));
  font(ctx, 24, 800, true);
  ctx.fillStyle = PALETTE.amber;
  ctx.textAlign = 'right';
  ctx.fillText(`+${banner.points}`, x + w - 24, y + 52);
  if (banner.reward) {
    font(ctx, 12.5, 700);
    ctx.fillStyle = PALETTE.cyan;
    ctx.textAlign = 'left';
    ctx.fillText(banner.reward, x + 24, y + 80 + lines.length * 17 + 4);
  }
  ctx.restore();
}

function drawControlsHint(ctx) {
  font(ctx, 11.5, 500);
  ctx.fillStyle = 'rgba(147, 167, 186, 0.85)';
  ctx.textAlign = 'right';
  ctx.fillText('W thrust · A/D turn · S brake · Shift boost · E scan', VIEW.width - 16, VIEW.height - 34);
  ctx.fillText('hold mouse to fly · click a site to target · wheel zooms', VIEW.width - 16, VIEW.height - 16);
}

/** The full star chart: every named place, every bare signal, and the plotted route. */
export function drawChart(ctx, state, target) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 1010;
  const h = 584;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 16);
  font(ctx, 20, 800);
  spaced(ctx, '4px');
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.fillText('CHART OF THE HOLLOW REACH', x + 28, y + 42);
  spaced(ctx, '0px');
  font(ctx, 13, 500);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${state.surveyed} of ${state.surveyable} sites surveyed · ringed dots are logged · ? is a bare signal`,
    x + 28, y + 66);

  const mx = x + 28;
  const my = y + 84;
  const mw = w - 256;
  const mh = h - 140;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.fillStyle = 'rgba(6, 12, 24, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(87, 230, 217, 0.3)';
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.clip();
  // Graticule.
  ctx.strokeStyle = 'rgba(87, 140, 180, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(mx + (mw / 9) * i, my);
    ctx.lineTo(mx + (mw / 9) * i, my + mh);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(mx, my + (mh / 6) * i);
    ctx.lineTo(mx + mw, my + (mh / 6) * i);
    ctx.stroke();
  }
  if (target) {
    const a = chartPoint(state.ship, mx, my, mw, mh);
    const b = chartPoint(target, mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(255, 180, 84, 0.8)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
    ctx.stroke();
    if (!['station', 'star', 'firstbeacon'].includes(target.kind)) {
      font(ctx, 12, 700);
      ctx.fillStyle = PALETTE.amber;
      ctx.textAlign = 'center';
      ctx.fillText(target.name, b.x, b.y - 16);
    }
  }
  drawChartDots(ctx, state, mx, my, mw, mh, true);
  ctx.restore();

  // Legend: what each colour promises, and how much of it is left.
  const lx = mx + mw + 26;
  let ly = my + 6;
  font(ctx, 11, 800);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'left';
  ctx.fillText('LEGEND', lx, ly);
  spaced(ctx, '0px');
  ly += 12;
  const legend = [
    ['ocean', 'Planets'], ['gas', 'Gas giant · fuel'], ['cache', 'Fuel cache'],
    ['derelict', 'Derelict · hull'], ['anomaly', 'Anomaly'], ['beacon', 'Way-beacon'],
    ['star', 'Cinder, the star'], ['firstbeacon', 'First Beacon'],
  ];
  for (const [kind, label] of legend) {
    const inKind = (s) => (kind === 'ocean' ? Boolean(s.palette) && s.kind !== 'gas' : s.kind === kind);
    const total = state.sites.filter(inKind).length;
    const done = state.sites.filter((s) => inKind(s) && s.scanned).length;
    ly += 24;
    ctx.fillStyle = KIND_INFO[kind].color;
    ctx.beginPath();
    ctx.arc(lx + 5, ly - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    font(ctx, 12.5, 600);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(label, lx + 18, ly);
    font(ctx, 11.5, 600, true);
    ctx.fillStyle = PALETTE.faint;
    ctx.textAlign = 'right';
    ctx.fillText(`${done}/${total}`, x + w - 28, ly);
    ctx.textAlign = 'left';
  }
  font(ctx, 12, 500);
  ctx.fillStyle = PALETTE.muted;
  const notes = wrap(ctx, 'Way-beacons reveal the chart around them. Anomalies name a far signal. '
    + 'Gas giants and caches keep you flying; Port Sable mends you whole.', 196);
  notes.forEach((line, i) => ctx.fillText(line, lx, ly + 34 + i * 17));

  font(ctx, 12.5, 600);
  ctx.fillStyle = PALETTE.faint;
  ctx.textAlign = 'center';
  ctx.fillText('M or Esc closes the chart · click a site in flight to plot a route to it',
    VIEW.width / 2, y + h - 20);
}

/** All the instruments at once, for the play screen. */
export function drawHud(ctx, state, ui) {
  drawResources(ctx, state, state.time);
  drawClock(ctx, state);
  drawObjective(ctx, state, ui.target);
  if (ui.showLog) drawLog(ctx, state);
  drawMinimap(ctx, state, ui.target);
  if (!ui.chartOpen) {
    drawBanner(ctx, state);
    drawPrompt(ctx, state);
    drawControlsHint(ctx);
  }
}

export function drawTitle(ctx, state, best, time) {
  // A darkening wash from the left so the words stand clear of the stars.
  const wash = ctx.createLinearGradient(0, 0, VIEW.width * 0.78, 0);
  wash.addColorStop(0, 'rgba(3, 6, 14, 0.88)');
  wash.addColorStop(0.62, 'rgba(3, 6, 14, 0.55)');
  wash.addColorStop(1, 'rgba(3, 6, 14, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const x = 84;
  font(ctx, 15, 700);
  spaced(ctx, '5px');
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'left';
  ctx.fillText('THE HOLLOW REACH AWAITS A CARTOGRAPHER', x, 128);
  spaced(ctx, '6px');
  font(ctx, 84, 800);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('LUMEN', x - 4, 208);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('DRIFT', x - 4, 292);
  spaced(ctx, '0px');
  font(ctx, 17, 500);
  ctx.fillStyle = PALETTE.muted;
  const story = wrap(ctx, 'The Reach went dark a generation ago. Pilot the survey ship Vigil '
    + 'between its planets and wrecks, log what you find, mind your fuel — and relight '
    + 'the First Beacon before the storm closes the dark for good.', 520);
  story.forEach((line, i) => ctx.fillText(line, x, 336 + i * 25));

  const controls = [
    ['W / ↑', 'thrust'], ['A D / ← →', 'turn'], ['S / ↓', 'brake'],
    ['Shift', 'boost (thirsty)'], ['E (hold)', 'scan a site'], ['Mouse', 'hold to fly, click to target'],
    ['M', 'star chart'], ['L', 'survey log'], ['P', 'pause'],
  ];
  let cy = 452;
  for (let i = 0; i < controls.length; i += 3) {
    for (let j = 0; j < 3; j += 1) {
      const [key, what] = controls[i + j];
      const cx = x + j * 196;
      font(ctx, 13, 800, true);
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText(key, cx, cy);
      font(ctx, 13, 500);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(what, cx, cy + 19);
    }
    cy += 52;
  }

  if (best > 0) {
    font(ctx, 14, 700, true);
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(`BEST SURVEY  ${best.toLocaleString('en-US')}`, x, 632);
  }
  const pulse = 0.65 + 0.35 * Math.sin(time * 3.2);
  ctx.globalAlpha = pulse;
  font(ctx, 20, 800);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', x, 676);
  spaced(ctx, '0px');
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 460;
  const h = 210;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 16);
  font(ctx, 34, 800);
  spaced(ctx, '4px');
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText('ADRIFT', VIEW.width / 2, y + 72);
  spaced(ctx, '0px');
  font(ctx, 15, 500);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The Reach holds its breath. The storm, politely, waits too.', VIEW.width / 2, y + 106);
  font(ctx, 16, 700);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('P or Esc to resume · R to abandon the expedition', VIEW.width / 2, y + 156);
}

export function drawOver(ctx, state, best) {
  const over = state.over;
  ctx.fillStyle = over.won ? 'rgba(20, 14, 4, 0.45)' : 'rgba(3, 6, 14, 0.68)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 640;
  const h = 430;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 16);
  font(ctx, 13, 800);
  spaced(ctx, '4px');
  ctx.fillStyle = over.won ? PALETTE.amber : PALETTE.rose;
  ctx.textAlign = 'center';
  ctx.fillText(over.won ? '✦ EXPEDITION COMPLETE ✦' : 'EXPEDITION LOST', VIEW.width / 2, y + 52);
  spaced(ctx, '2px');
  font(ctx, 40, 800);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(over.won ? 'THE REACH IS LIT' : 'THE CHART ENDS HERE', VIEW.width / 2, y + 100);
  spaced(ctx, '0px');
  font(ctx, 15.5, 500);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(over.reason, VIEW.width / 2, y + 132);

  const rows = [
    ['Sites surveyed', `${state.surveyed} / ${state.surveyable}`],
    ['Survey score', state.score.toLocaleString('en-US')],
  ];
  if (over.won) rows.push(['Fuel, hull & time bonus', `+${over.bonus.toLocaleString('en-US')}`]);
  rows.push(['Final score', over.final.toLocaleString('en-US')]);
  rows.push(['Mission time', clockText(state.time)]);
  rows.push(['Best survey', Math.max(best, over.final).toLocaleString('en-US')]);
  let ry = y + 182;
  for (const [label, value] of rows) {
    const final = label === 'Final score';
    font(ctx, final ? 17 : 15, final ? 800 : 600);
    ctx.fillStyle = final ? PALETTE.amber : PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 90, ry);
    font(ctx, final ? 19 : 15, 800, true);
    ctx.fillStyle = final ? PALETTE.amber : PALETTE.ink;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 90, ry);
    ry += final ? 40 : 32;
  }
  font(ctx, 16, 800);
  spaced(ctx, '2px');
  ctx.fillStyle = PALETTE.cyan;
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO CHART A NEW REACH', VIEW.width / 2, y + h - 36);
  spaced(ctx, '0px');
}
