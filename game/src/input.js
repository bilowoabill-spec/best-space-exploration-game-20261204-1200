// Keyboard and mouse, gathered into one controls object the world can fly by. Held keys
// steer and burn; one-shot presses (confirm, pause, chart, log, mute) are queued as bit
// flags and taken once by the loop. The mouse aims: hold to thrust toward the cursor, a
// quick click is handed up as a point for the caller to match against the chart, and the
// wheel zooms. Pointer positions arrive in the view's logical coordinates.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CHART = 4;
export const ACTION_LOG = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

const TURN_LEFT = new Set(['ArrowLeft', 'KeyA']);
const TURN_RIGHT = new Set(['ArrowRight', 'KeyD']);
const THRUST = new Set(['ArrowUp', 'KeyW']);
const BRAKE = new Set(['ArrowDown', 'KeyS']);
const SCAN_KEYS = new Set(['KeyE', 'Space']);
const CONFIRM = new Set(['Enter', 'Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const CHART = new Set(['KeyM', 'Tab']);

export function createInput(target, toLogical) {
  const held = { left: false, right: false, thrust: false, brake: false, boost: false, scan: false };
  let actions = 0;
  let zoomDelta = 0;
  const pointer = { x: 0, y: 0, down: false, downAt: 0, downX: 0, downY: 0, seen: false };
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (event.repeat && !TURN_LEFT.has(event.code) && !TURN_RIGHT.has(event.code)) {
      if (SCAN_KEYS.has(event.code) || THRUST.has(event.code)) event.preventDefault();
      return;
    }
    if (TURN_LEFT.has(event.code)) held.left = true;
    else if (TURN_RIGHT.has(event.code)) held.right = true;
    else if (THRUST.has(event.code)) held.thrust = true;
    else if (BRAKE.has(event.code)) held.brake = true;
    else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') held.boost = true;
    else if (SCAN_KEYS.has(event.code)) {
      held.scan = true;
      if (event.code === 'Space') actions |= ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (CHART.has(event.code)) actions |= ACTION_CHART;
    else if (event.code === 'KeyL') actions |= ACTION_LOG;
    else if (event.code === 'KeyN') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'Equal' || event.code === 'NumpadAdd') zoomDelta += 1;
    else if (event.code === 'Minus' || event.code === 'NumpadSubtract') zoomDelta -= 1;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (TURN_LEFT.has(event.code)) held.left = false;
    else if (TURN_RIGHT.has(event.code)) held.right = false;
    else if (THRUST.has(event.code)) held.thrust = false;
    else if (BRAKE.has(event.code)) held.brake = false;
    else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') held.boost = false;
    else if (SCAN_KEYS.has(event.code)) held.scan = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.left = held.right = held.thrust = held.brake = held.boost = held.scan = false;
    pointer.down = false;
  });

  function track(event) {
    const point = toLogical(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.seen = true;
  }
  target.addEventListener('pointermove', track);
  target.addEventListener('pointerdown', (event) => {
    track(event);
    pointer.down = true;
    pointer.downAt = performance.now();
    pointer.downX = pointer.x;
    pointer.downY = pointer.y;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', (event) => {
    track(event);
    const quick = performance.now() - pointer.downAt < 280;
    const still = Math.hypot(pointer.x - pointer.downX, pointer.y - pointer.downY) < 9;
    if (pointer.down && quick && still) click = { x: pointer.x, y: pointer.y };
    pointer.down = false;
  });
  target.addEventListener('pointerleave', () => {
    pointer.down = false;
  });
  target.addEventListener('wheel', (event) => {
    zoomDelta += event.deltaY < 0 ? 1 : -1;
    event.preventDefault();
  }, { passive: false });

  return {
    pointer,
    /** The held controls for this frame; `aim` is filled in by the caller for mouse flight. */
    controls() {
      return {
        turn: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        thrust: held.thrust,
        brake: held.brake,
        boost: held.boost,
        scan: held.scan,
        aim: null,
      };
    },
    /** True once the mouse has been held long enough to mean "fly toward the cursor". */
    mouseFlying(now) {
      return pointer.down && now - pointer.downAt > 150;
    },
    /** A finished quick click in logical coordinates, taken once. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeZoom() {
      const taken = zoomDelta;
      zoomDelta = 0;
      return taken;
    },
  };
}
