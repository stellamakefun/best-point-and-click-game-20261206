// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between three screens: title, play and end (credits).
//
// ?seed=N fixes the rain and the lightning. ?shot=start|play|signal|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createSound } from './sound.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

/** In screenshot mode the game makes no sound at all. */
const SILENT_SOUND = {
  unlock() {},
  toggleMuted() {
    return false;
  },
  isMuted() {
    return false;
  },
  click() {},
  pickup() {},
  unlockChest() {},
  strike() {},
  lampLit() {},
  meow() {},
  thunder() {},
  horn() {},
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sound = shot ? SILENT_SOUND : createSound();
const world = createWorld(createRandom(seed), sound);
const renderer = createRenderer(canvas, sound);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    if (world.state.screen !== screen) {
      screen = world.state.screen;
      if (screen === SCREEN_PLAY) announce('Playing. Click the room to explore.');
      else if (screen === SCREEN_END) announce('The ship is safe. Thank you for playing.');
      else announce('The Lighthouse Keeper’s Night. Click Begin the night to start.');
    }
    renderer.draw(world.state, screen);
    void input;
  }

  announce('The Lighthouse Keeper’s Night. Click Begin the night to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE };
