// Keyboard and pointer input. The mouse is the main way to play: moving it highlights whatever
// is worth touching, clicking touches it. The keyboard plays too: 1-3 choose a satchel object,
// Tab moves the highlight between hotspots, Enter or Space touches the highlighted one (or turns
// a dialogue page), Esc puts an object away. Pointer positions are converted from window pixels
// to the 1280x720 logical field the renderer scales to.
import { FIELD, HOTSPOTS } from './config.js';

const SELECT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const CYCLE_KEYS = new Set(['Tab']);

export function createInput(canvas, world) {
  function toLogical(event) {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const ox = (window.innerWidth - FIELD.width * scale) / 2;
    const oy = (window.innerHeight - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - ox) / scale,
      y: (event.clientY - oy) / scale,
    };
  }

  function hotspotAt(x, y) {
    for (const spot of HOTSPOTS) {
      if (x >= spot.x && x < spot.x + spot.w && y >= spot.y && y < spot.y + spot.h) return spot.id;
    }
    return null;
  }

  canvas.addEventListener('pointermove', (event) => {
    const at = toLogical(event);
    world.state.hover = hotspotAt(at.x, at.y);
    world.state.hoverX = at.x;
    world.state.hoverY = at.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const at = toLogical(event);
    world.clickAt(at.x, at.y);
  });

  window.addEventListener('keydown', (event) => {
    if (SELECT_KEYS.has(event.code)) {
      world.selectItem(Number(event.code.slice(-1)) - 1);
      event.preventDefault();
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (world.currentLine()) world.advanceDialogue();
      else world.activateFocused();
      event.preventDefault();
    } else if (CYCLE_KEYS.has(event.code)) {
      world.cycleFocus(event.shiftKey ? -1 : 1);
      event.preventDefault();
    } else if (event.code === 'Escape') {
      world.state.selected = null;
      world.state.focusIndex = -1;
      world.state.hover = null;
    } else {
      return;
    }
  });

  return {
    /** The hotspot under the pointer, if any — the renderer draws its outline. */
    hotspotAt,
  };
}
