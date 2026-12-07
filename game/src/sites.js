// What there is to find in the Hollow Reach, and where it sits. This file owns the site
// kinds (planets, gas giants, caches, derelicts, anomalies, beacons), their colours, their
// names, the words a discovery is logged in, and the seeded layout of one expedition's map:
// Port Sable in the west, richer and stranger sites the further east you dare, the First
// Beacon at the rim. It knows nothing about flying; world.js runs the rules over this map.
import { WORLD } from './config.js';

/** Kinds the ship can survey. `label` is what the log calls it; `base` is its survey value. */
export const KIND_INFO = {
  ocean: { label: 'Ocean world', base: 60, radius: [78, 118], color: '#57b8e6' },
  desert: { label: 'Desert world', base: 60, radius: [70, 108], color: '#e0a458' },
  ice: { label: 'Ice world', base: 65, radius: [68, 104], color: '#bfe6f2' },
  jungle: { label: 'Jungle world', base: 70, radius: [76, 114], color: '#63c96f' },
  volcanic: { label: 'Volcanic world', base: 85, radius: [66, 100], color: '#ff7a4d' },
  crystal: { label: 'Crystal world', base: 110, radius: [62, 94], color: '#b79cff' },
  storm: { label: 'Storm world', base: 95, radius: [84, 124], color: '#8fd0c9' },
  gas: { label: 'Gas giant', base: 80, radius: [128, 168], color: '#e8c48a' },
  cache: { label: 'Fuel cache', base: 40, radius: [16, 16], color: '#ffb454' },
  derelict: { label: 'Derelict ship', base: 90, radius: [34, 34], color: '#c9d4de' },
  anomaly: { label: 'Anomaly', base: 160, radius: [30, 30], color: '#ff7ad9' },
  beacon: { label: 'Way-beacon', base: 120, radius: [22, 22], color: '#57e6d9' },
  station: { label: 'Home port', base: 0, radius: [64, 64], color: '#e8f1f8' },
  star: { label: 'Star', base: 200, radius: [150, 150], color: '#ffd27a' },
  firstbeacon: { label: 'The First Beacon', base: 1000, radius: [40, 40], color: '#ffe9a8' },
};

/** Planet colourways: lit face, shadow face, surface detail, atmosphere rim. */
const PALETTES = {
  ocean: [
    { light: '#7fd4f2', base: '#2e7fb8', dark: '#123a5e', detail: '#3fae7a', rim: '#9fe8ff' },
    { light: '#8fe8dd', base: '#2a9d8f', dark: '#0f4a44', detail: '#e9d8a6', rim: '#b8fff2' },
  ],
  desert: [
    { light: '#f2c184', base: '#d98a4b', dark: '#6e3c1c', detail: '#b8662f', rim: '#ffd9a8' },
    { light: '#e8b4a0', base: '#c96f4a', dark: '#5e2a1c', detail: '#a04a2e', rim: '#ffc9b0' },
  ],
  ice: [
    { light: '#ffffff', base: '#bcd9e8', dark: '#5e7f96', detail: '#8fc3dd', rim: '#eaf7ff' },
    { light: '#eaf6ff', base: '#a8c8e0', dark: '#4a6a86', detail: '#d8ecfa', rim: '#ffffff' },
  ],
  jungle: [
    { light: '#a8e063', base: '#3f9e4d', dark: '#17451f', detail: '#2e7fb8', rim: '#c8ffb0' },
    { light: '#7fe0a8', base: '#2e8f6e', dark: '#0f4030', detail: '#e9d8a6', rim: '#b0ffd8' },
  ],
  volcanic: [
    { light: '#8a6a5e', base: '#4a3430', dark: '#180c0a', detail: '#ff6a2a', rim: '#ff9a5e' },
    { light: '#7a5a6e', base: '#3c2a38', dark: '#120a14', detail: '#ff4d6d', rim: '#ff8aa8' },
  ],
  crystal: [
    { light: '#d8c8ff', base: '#8a6ae0', dark: '#34205e', detail: '#57e6d9', rim: '#e8dcff' },
    { light: '#ffc8ec', base: '#c95ea8', dark: '#4a1c3c', detail: '#ffe9a8', rim: '#ffd8f2' },
  ],
  storm: [
    { light: '#b8e8e0', base: '#5ea8a0', dark: '#1c4040', detail: '#e8f4f0', rim: '#d8fff8' },
    { light: '#c8d8f2', base: '#6a86c9', dark: '#24304e', detail: '#ffffff', rim: '#e0ecff' },
  ],
  gas: [
    { light: '#f2dcb0', base: '#d9a86a', dark: '#6e4a24', detail: '#b87a45', rim: '#ffe9c0' },
    { light: '#d8c8f2', base: '#9a86c9', dark: '#3c2e5e', detail: '#c9b0e8', rim: '#ece0ff' },
    { light: '#b0e8dc', base: '#5ea89a', dark: '#1c4a40', detail: '#8fd0c0', rim: '#d0fff2' },
  ],
};

/** The words a discovery is logged in. One is chosen per site when the Reach is charted. */
const FINDINGS = {
  ocean: [
    'Bioluminescent tides answer the ship\u2019s lights, wave for wave.',
    'A single continent, ringed by shallow green seas. Gulls, or something like them.',
    'Rain over the whole lit face. The hydrophones hear singing under the surface.',
    'Floating forests drift in slow gyres, roots trailing like hair.',
  ],
  desert: [
    'Glass dunes sing at noon. Something buried reflects the scan back, politely.',
    'A dry seabed of salt hexagons, each one perfect, none of them natural.',
    'Canyons cut like handwriting. The oldest layer is older than the Reach.',
    'Dust devils queue along the equator, patient as pilgrims.',
  ],
  ice: [
    'Methane snow over a black ocean. Meltwater topped up the tanks. (+15 fuel)',
    'Ice spires lean toward the pole, all of them, like a field turning to listen.',
    'Auroras crawl under the crust. The compass gives up and points at the ship.',
    'A frozen waterfall a kilometre tall, still faintly ringing. (+15 fuel)',
  ],
  jungle: [
    'Canopy to the horizon, breathing in slow green waves. Pollen on the hull.',
    'Rivers the colour of strong tea. Something large is following the shadow.',
    'Flowers open as the scan passes, a kilometre of them, in sequence.',
    'The night side glows amber. Fires, or a city that prefers not to answer.',
  ],
  volcanic: [
    'Lava rivers braid and rejoin. The hull ticks as it cools between passes.',
    'A caldera lake of liquid glass, mirroring stars that no longer shine.',
    'Ash plumes carry iron filings; the magnetometer draws a perfect spiral.',
    'New land, still steaming. You are the first chart it will ever appear on.',
  ],
  crystal: [
    'Crystal forests refract the scan into rainbows. The log writes itself twice.',
    'A continent of quartz, humming at exactly the frequency of the ship\u2019s bell.',
    'Prisms grow like coral. In their facets: this ship, arriving, over and over.',
  ],
  storm: [
    'One storm, planet-wide, with a calm eye the size of a sea. We rested in it.',
    'Lightning writes and erases the same word across the cloud tops.',
    'Winds at four hundred knots. The clouds part for the scan, then close ranks.',
  ],
  gas: [
    'Scooped the upper clouds. The tanks sing full and the crew breathes easier.',
    'Bands of amber and cream, turning like a slow wheel. Fuel for the asking.',
    'A storm older than the Reach glares up, and lets the ship drink anyway.',
  ],
  cache: [
    'A tender\u2019s cache, sealed and waiting. Someone planned to come back. (+45 fuel)',
    'Drums of reaction mass in a net of cable, blinking a patient green. (+45 fuel)',
    'The cache-keeper\u2019s note: \u201cFor whoever is still out here.\u201d (+45 fuel)',
  ],
  derelict: [
    'A survey ship like ours, lights out, log intact. Salvaged plate and patience. (+35 hull)',
    'Her name is worn away. Her charts were not: the rim is drawn in a steady hand. (+35 hull)',
    'No crew, no damage, dinner still set. We took the spare hull plate and left flowers. (+35 hull)',
  ],
  anomaly: [
    'The stars here are arranged in a sentence. Reading it points rimward.',
    'Time runs a breath slower inside the glow. The log entry is dated tomorrow.',
    'A sound with no source, harmonising with the hull. It knows the way east.',
    'Gravity leans sideways. For one second the ship fell toward a place not yet found.',
  ],
  beacon: [
    'The way-beacon wakes, and every charted light around it answers. The chart grows.',
    'Old light, kept burning by nobody. It shows the neighbourhood like a held lantern.',
    'Relit. Somewhere behind us, Port Sable will see the Reach brighten by one star.',
  ],
  star: [
    'Cinder, the last lit star of the Reach. Scanned from a respectful distance.',
  ],
  firstbeacon: [
    'The First Beacon takes the light and gives it back a hundredfold. The Reach is lit.',
  ],
  station: ['Port Sable, where every chart begins.'],
};

const NAME_OPEN = ['Vess', 'Ond', 'Cal', 'Mer', 'Thal', 'Aur', 'Kel', 'Sor', 'Nim', 'Vel', 'Ash', 'Brin', 'Cor', 'Del', 'Fen', 'Gal', 'Hal', 'Jor', 'Lor', 'Myr', 'Nor', 'Pel', 'Ryn', 'Syl', 'Tor', 'Var', 'Wen', 'Zen', 'Is', 'Os', 'Ul', 'Es'];
const NAME_CLOSE = ['aline', 'dru', 'yx', 'ara', 'eth', 'ora', 'une', 'ia', 'os', 'ava', 'ir', 'um', 'ek', 'is', 'or', 'en', 'ath', 'il', 'une', 'ara'];
const ANOMALY_NOUNS = ['Hum', 'Veil', 'Choir', 'Sigh', 'Knot', 'Bloom', 'Tide', 'Mirror'];

/** The expedition plan: what to place, and how far from home it belongs. Further is richer. */
const PLAN = [
  ['ocean', 900, 1500], ['desert', 1100, 1800], ['beacon', 1200, 1900], ['ice', 1400, 2100],
  ['cache', 1600, 2300], ['jungle', 2000, 2900], ['derelict', 2200, 3100], ['gas', 2300, 3200],
  ['volcanic', 2400, 3300], ['anomaly', 2600, 3500], ['beacon', 2700, 3600], ['ocean', 2800, 3700],
  ['desert', 3000, 3900], ['cache', 3200, 4100], ['ice', 3400, 4300], ['jungle', 3600, 4500],
  ['crystal', 3900, 4800], ['storm', 4100, 5000], ['gas', 4300, 5200], ['volcanic', 4500, 5400],
  ['anomaly', 4700, 5600], ['derelict', 4800, 5700], ['beacon', 5000, 5900], ['cache', 5200, 6100],
  ['anomaly', 5600, 6500], ['beacon', 5800, 6700],
];

function makeName(random, kind, used) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const root = random.pick(NAME_OPEN) + random.pick(NAME_CLOSE);
    let name;
    if (kind === 'beacon') name = `Beacon ${root}`;
    else if (kind === 'derelict') name = `ISV ${root}`;
    else if (kind === 'anomaly') name = `the ${root} ${random.pick(ANOMALY_NOUNS)}`;
    else if (kind === 'cache') name = `Cache ${String.fromCharCode(65 + random.int(0, 25))}-${random.int(1, 9)}`;
    else name = random.chance(0.16) ? `${root} ${random.pick(['Prime', 'Minor', 'the Hollow', 'Reach'])}` : root;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return `${kind} ${used.size}`;
}

function makeSite(random, id, kind, x, y, home, usedNames, usedTexts) {
  const info = KIND_INFO[kind];
  const dist = Math.hypot(x - home.x, y - home.y);
  const palettes = PALETTES[kind];
  // Each discovery reads in its own words: never log the same finding twice in one Reach.
  const pool = FINDINGS[kind].filter((text) => !usedTexts.has(text));
  const text = random.pick(pool.length > 0 ? pool : FINDINGS[kind]);
  usedTexts.add(text);
  return {
    id,
    kind,
    label: info.label,
    name: kind === 'station' ? 'Port Sable'
      : kind === 'star' ? 'Cinder'
        : kind === 'firstbeacon' ? 'the First Beacon'
          : makeName(random, kind, usedNames),
    x, y,
    radius: random.range(info.radius[0], info.radius[1]),
    palette: palettes ? random.pick(palettes) : null,
    points: info.base + Math.round(dist / 220),
    text,
    scanned: false,
    revealed: kind === 'station',
    seed: random.int(1, 1 << 30),
    ring: (kind === 'gas' && random.chance(0.75)) || (kind === 'ice' && random.chance(0.4)) || (kind === 'crystal' && random.chance(0.5)),
    moon: ['ocean', 'jungle', 'desert', 'storm'].includes(kind) && random.chance(0.55),
  };
}

/**
 * Chart one Reach from a seed: home, the star, the First Beacon, the planned sites laid out
 * by distance from home with room to breathe, and three asteroid fields across the routes.
 */
export function generateReach(random) {
  const home = { x: 1000, y: WORLD.height / 2 };
  const usedNames = new Set();
  const usedTexts = new Set();
  const sites = [];
  let id = 0;
  const add = (kind, x, y) => {
    const site = makeSite(random, id, kind, x, y, home, usedNames, usedTexts);
    id += 1;
    sites.push(site);
    return site;
  };

  const station = add('station', home.x, home.y);
  const star = add('star', random.range(4200, 5000), random.range(1100, 1700));
  const firstBeacon = add('firstbeacon', WORLD.width - 850, WORLD.height / 2 + random.range(-320, 320));

  const clearOf = (x, y, gap) => sites.every((s) => Math.hypot(s.x - x, s.y - y) > gap)
    && x > 520 && x < WORLD.width - 520 && y > 520 && y < WORLD.height - 520;

  for (const [kind, near, far] of PLAN) {
    let placed = null;
    for (let attempt = 0; attempt < 240 && !placed; attempt += 1) {
      const angle = random.range(-1.15, 1.15); // the Reach fans east from home
      const dist = random.range(near, far);
      const x = home.x + Math.cos(angle) * dist;
      const y = home.y + Math.sin(angle) * dist * 0.82;
      const gap = attempt < 160 ? 660 : 520;
      if (clearOf(x, y, gap) && Math.hypot(star.x - x, star.y - y) > 900) placed = { x, y };
    }
    if (placed) add(kind, placed.x, placed.y);
  }

  // Asteroid fields: slow rocks in loose clusters, kept clear of the sites themselves.
  const rocks = [];
  for (let field = 0; field < 3; field += 1) {
    let centre = null;
    for (let attempt = 0; attempt < 120 && !centre; attempt += 1) {
      const x = random.range(2200, 7600);
      const y = random.range(900, WORLD.height - 900);
      if (sites.every((s) => Math.hypot(s.x - x, s.y - y) > 620)) centre = { x, y };
    }
    if (!centre) continue;
    const count = random.int(22, 30);
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const dist = Math.sqrt(random()) * 400;
      rocks.push({
        x: centre.x + Math.cos(angle) * dist,
        y: centre.y + Math.sin(angle) * dist,
        vx: random.range(-9, 9),
        vy: random.range(-9, 9),
        radius: random.range(11, 30),
        rot: random.range(0, Math.PI * 2),
        spin: random.range(-0.5, 0.5),
        seed: random.int(1, 1 << 30),
      });
    }
  }

  return { sites, rocks, home, station, star, firstBeacon };
}
