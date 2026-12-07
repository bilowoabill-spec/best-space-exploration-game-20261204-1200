// Every tuning number and colour in one place. The view is a fixed 1280x720 logical frame;
// the renderer scales it to the window, so no rule below depends on the screen size. The
// world itself is far larger than the frame: the camera follows the ship across it.

export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The charted region, in world units. Port Sable sits west; the First Beacon far east. */
export const WORLD = { width: 9000, height: 6000 };

export const SHIP = {
  radius: 13,
  turnRate: 2.7, // radians a second
  thrustAccel: 168,
  boostAccel: 308,
  brakeAccel: 150,
  drag: 0.016, // velocity kept per second is exp(-drag): drift is nearly free
  softTopSpeed: 540,
  fuelTank: 100,
  hullMax: 100,
  thrustFuel: 2.6, // fuel a second while thrusting
  boostFuel: 7.0,
  brakeFuel: 1.3,
};

/** Scanning: hold still-ish near a site and let the ping finish. */
export const SCAN = {
  reach: 205, // beyond the site's own radius
  starReach: 460, // the star is scanned from a respectful distance
  maxSpeed: 155,
  seconds: 1.6,
};

/** How far the ship's sensors name a site, and how far a bare signal blip shows on the chart. */
export const SENSOR = { name: 1650, blip: 2700 };

/** Surveys needed before the First Beacon can be triangulated and relit. */
export const BEACON_SURVEYS = 8;

/** Seconds until the storm closes the Reach and ends the expedition. */
export const STORM_SECONDS = 10 * 60;

export const PALETTE = {
  void: '#05070f',
  ink: '#e8f1f8',
  muted: '#93a7ba',
  faint: '#5d7186',
  cyan: '#57e6d9',
  amber: '#ffb454',
  rose: '#ff7a8a',
  green: '#8fe388',
  violet: '#b79cff',
  panel: 'rgba(8, 16, 28, 0.78)',
  panelEdge: 'rgba(87, 230, 217, 0.35)',
  panelSoft: 'rgba(10, 20, 34, 0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-drift.best';
