// The screenshot scenes behind ?shot=start|play|signal|end. Each one plays the real rules
// forward from a fresh world, calling the same clickAt a player would, with the same coordinates
// — so every frame is what a short game really looks like, and the same seed always gives the
// same frame. The dialogue is left open on its best line for the play and signal scenes.
import { STEP } from './config.js';

const CLICK = {
  rug: [640, 560],
  chest: [1050, 510],
  matchbox: [344, 445],
  lens: [640, 210],
  telescope: [225, 415],
};

/** Click a hotspot, then turn every dialogue page until the line closes. */
function clickAndClear(world, x, y) {
  world.clickAt(x, y);
  let guard = 0;
  while (world.currentLine() && guard < 8) {
    world.advanceDialogue();
    guard += 1;
  }
}

/** Run the world forward `seconds` of ambient time (rain, beam, blinks) without playing. */
function idle(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play, signal or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'signal' || name === 'end') {
    // Begin, then work the whole chain with real clicks.
    world.clickAt(640, 480); // Begin the night.
    world.advanceDialogue(); // Past the first intro line.
    world.advanceDialogue(); // Past the second; the room is open.
    clickAndClear(world, ...CLICK.rug); // The brass key, under the rug.
    clickAndClear(world, ...CLICK.chest); // The oil can, out of the chest.
    clickAndClear(world, ...CLICK.matchbox); // The matches, off the desk.
    if (name === 'play') {
      world.selectItem(1); // Hold the oil can up…
      world.clickAt(...CLICK.lens); // …and fill the lamp. Leave the line open.
      world.selectItem(2); // Then hold the matches, ready to strike.
      idle(world, 1.5);
      return { screen: 'play' };
    }
    world.selectItem(1);
    clickAndClear(world, ...CLICK.lens); // Fill the lamp.
    world.selectItem(2);
    clickAndClear(world, ...CLICK.lens); // Light it.
    idle(world, 2);
    clickAndClear(world, ...CLICK.telescope); // There is a ship out there.
    if (name === 'signal') {
      world.clickAt(...CLICK.lens); // Flash the lens — leave the answer open.
      idle(world, 1.5);
      return { screen: 'play' };
    }
    // End: answer the ship, then turn the last pages until the credits show.
    world.clickAt(...CLICK.lens);
    let guard = 0;
    while (world.currentLine() && guard < 8) {
      world.advanceDialogue();
      guard += 1;
    }
    idle(world, 1);
    return { screen: world.state.screen };
  }
  idle(world, 2);
  return { screen: 'title' };
}
