// The lighthouse keeper's night: state, the multi-step puzzle, dialogue, inventory, saving and
// the ambient storm. Every click goes through clickAt; the renderer only paints this state, and
// shots.js stages scenes by calling the same clickAt with the same coordinates a player would use.
import { DUTIES, FIELD, HOTSPOTS, LINES, SAVE_KEY, STEP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** Title-screen buttons, in logical coordinates; the renderer draws them here. */
export const TITLE_BUTTONS = {
  begin: { x: 490, y: 452, w: 300, h: 56 },
  continue: { x: 490, y: 524, w: 300, h: 56 },
};
export const END_BUTTON = { x: 490, y: 548, w: 300, h: 56 };
/** The speaker mute button, top-right of the scene. */
export const SOUND_BUTTON = { x: 1222, y: 14, w: 44, h: 44 };
/** The inventory strip: three slots, laid out left to right from STRIP.x. */
export const STRIP = { x: 154, y: 664, slot: 76, gap: 12, height: 52 };

const RAIN_COUNT = 90;

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function createWorld(random, sound) {
  const state = freshState();

  function freshState() {
    return {
      screen: SCREEN_TITLE,
      flags: {
        keyFound: false,
        chestOpen: false,
        lampFilled: false,
        lampLit: false,
        shipSeen: false,
        signaled: false,
      },
      inventory: [],
      selected: null,
      dialogue: [],
      dialogueIndex: 0,
      clicks: 0,
      elapsed: 0,
      ambient: 0,
      endedAt: null,
      hasSave: false,
      hover: null,
      focusIndex: -1,
      rain: [],
      rainSeed: 0,
      lightning: 0,
      lightningIn: 6 + random.next() * 5,
      beamAngle: -0.6,
      catBlink: 0,
      catBlinkIn: 2 + random.next() * 3,
      catLine: 0,
      hintIndex: 0,
    };
  }

  function seedRain() {
    state.rain = [];
    for (let i = 0; i < RAIN_COUNT; i += 1) {
      state.rain.push({
        x: random.next() * FIELD.width,
        y: random.next() * FIELD.sceneH,
        speed: 420 + random.next() * 260,
        len: 10 + random.next() * 14,
      });
    }
  }

  function say(lines) {
    state.dialogue = lines.slice();
    state.dialogueIndex = 0;
  }

  /** The line currently showing, or null when no dialogue is open. */
  function currentLine() {
    if (state.dialogueIndex >= state.dialogue.length) return null;
    return state.dialogue[state.dialogueIndex];
  }

  function advanceDialogue() {
    if (!currentLine()) return false;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= state.dialogue.length) {
      state.dialogue = [];
      state.dialogueIndex = 0;
      if (state.flags.signaled && state.screen === SCREEN_PLAY) {
        state.screen = SCREEN_END;
        state.endedAt = state.elapsed;
        saveGame();
      }
      return false;
    }
    return true;
  }

  function addItem(id) {
    if (!state.inventory.includes(id)) state.inventory.push(id);
  }

  function saveGame() {
    try {
      window.localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          flags: state.flags,
          inventory: state.inventory,
          elapsed: state.elapsed,
          clicks: state.clicks,
        }),
      );
      state.hasSave = true;
    } catch {
      // Storage can be off: the night then lasts this visit only.
    }
  }

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return false;
      Object.assign(state.flags, data.flags || {});
      state.inventory = Array.isArray(data.inventory) ? data.inventory : [];
      state.elapsed = typeof data.elapsed === 'number' ? data.elapsed : 0;
      state.clicks = typeof data.clicks === 'number' ? data.clicks : 0;
      return state.flags.signaled !== true;
    } catch {
      return false;
    }
  }

  function readSavePresence() {
    try {
      state.hasSave = window.localStorage.getItem(SAVE_KEY) !== null;
    } catch {
      state.hasSave = false;
    }
  }

  function progressHint() {
    const f = state.flags;
    if (!f.keyFound) return 0;
    if (!f.chestOpen) return 1;
    if (!f.lampFilled) return 2;
    if (!f.lampLit) return 3;
    if (!f.signaled) return 4;
    return 4;
  }

  function handleHotspot(id) {
    const f = state.flags;
    switch (id) {
      case 'rug': {
        if (!f.keyFound) {
          f.keyFound = true;
          addItem('key');
          sound.pickup();
          say(LINES.keyFound);
        } else {
          say(LINES.rugEmpty);
        }
        break;
      }
      case 'chest': {
        if (!f.keyFound) {
          sound.click();
          say(LINES.chestLocked);
        } else if (!f.chestOpen) {
          f.chestOpen = true;
          addItem('oil');
          sound.unlockChest();
          say(LINES.chestOpen);
        } else {
          say(LINES.oilAlready);
        }
        break;
      }
      case 'matchbox': {
        if (!state.inventory.includes('matches')) {
          addItem('matches');
          sound.pickup();
          say(LINES.matchesFound);
        } else {
          say(LINES.matchesAlready);
        }
        break;
      }
      case 'lens': {
        if (!f.lampFilled) {
          if (state.selected === 'oil') {
            f.lampFilled = true;
            sound.click();
            say(LINES.lensFilled);
          } else if (state.selected) {
            say(LINES.selectHint);
          } else {
            say(LINES.lensDry);
          }
        } else if (!f.lampLit) {
          if (state.selected === 'matches') {
            f.lampLit = true;
            sound.strike();
            sound.lampLit();
            say(LINES.lensLit);
          } else if (state.selected) {
            say(LINES.selectHint);
          } else {
            say(LINES.lensFilled);
          }
        } else if (!f.shipSeen) {
          say(LINES.lensAlreadyLit);
        } else if (!f.signaled) {
          f.signaled = true;
          sound.horn();
          say(LINES.signalDone);
        } else {
          say(LINES.lensAlreadyLit);
        }
        break;
      }
      case 'telescope': {
        if (!f.lampLit) {
          say(LINES.telescopeDark);
        } else if (!f.shipSeen) {
          f.shipSeen = true;
          sound.click();
          say(LINES.telescopeShip);
        } else {
          say(LINES.keeperHints[4]);
        }
        break;
      }
      case 'keeper': {
        say([LINES.keeperHints[progressHint()]]);
        break;
      }
      case 'cat': {
        sound.meow();
        say([LINES.catLines[state.catLine % LINES.catLines.length]]);
        state.catLine += 1;
        break;
      }
      case 'bookshelf': {
        say(LINES.bookshelf);
        break;
      }
      case 'desk': {
        say(LINES.desk);
        break;
      }
      default:
        break;
    }
    state.selected = null;
    saveGame();
  }

  function startGame(fresh) {
    const keep = state.hasSave;
    const savedRain = state.rain;
    Object.assign(state, freshState());
    state.hasSave = keep;
    state.rain = savedRain.length ? savedRain : state.rain;
    if (state.rain.length === 0) seedRain();
    if (!fresh) loadSave();
    state.screen = SCREEN_PLAY;
    if (fresh) say(LINES.intro);
    else if (state.flags.signaled) say(LINES.signalDone);
    else say([LINES.keeperHints[progressHint()]]);
  }

  function clickAt(x, y) {
    state.clicks += 1;
    sound.unlock();
    if (inside(SOUND_BUTTON, x, y)) {
      sound.toggleMuted();
      return;
    }
    if (state.screen === SCREEN_TITLE) {
      if (inside(TITLE_BUTTONS.begin, x, y)) {
        startGame(true);
        return;
      }
      if (state.hasSave && inside(TITLE_BUTTONS.continue, x, y)) {
        startGame(false);
        return;
      }
      return;
    }
    if (state.screen === SCREEN_END) {
      if (inside(END_BUTTON, x, y)) {
        const keep = state.hasSave;
        Object.assign(state, freshState());
        state.hasSave = keep;
        seedRain();
        state.screen = SCREEN_TITLE;
      }
      return;
    }
    // A line is open: any click in the scene first turns the page.
    if (currentLine()) {
      advanceDialogue();
      return;
    }
    // The inventory strip: pick an object up, or put it back down.
    if (y >= STRIP.y && y < STRIP.y + STRIP.height) {
      const index = Math.floor((x - STRIP.x) / (STRIP.slot + STRIP.gap));
      const item = state.inventory[index];
      if (item && x - STRIP.x - index * (STRIP.slot + STRIP.gap) < STRIP.slot) {
        state.selected = state.selected === item ? null : item;
        sound.click();
      }
      return;
    }
    for (const spot of HOTSPOTS) {
      if (inside(spot, x, y)) {
        handleHotspot(spot.id);
        return;
      }
    }
  }

  function selectItem(index) {
    const item = state.inventory[index];
    if (item) {
      state.selected = state.selected === item ? null : item;
      sound.click();
    }
  }

  function cycleFocus(direction) {
    state.focusIndex = (state.focusIndex + direction + HOTSPOTS.length) % HOTSPOTS.length;
    state.hover = HOTSPOTS[state.focusIndex].id;
  }

  function activateFocused() {
    if (currentLine()) {
      advanceDialogue();
      return;
    }
    if (state.focusIndex < 0) {
      cycleFocus(1);
      return;
    }
    handleHotspot(HOTSPOTS[state.focusIndex].id);
  }

  function step(dt) {
    // The storm never stops, whatever the screen: rain, lightning, the beam, the cat.
    state.ambient += dt;
    for (const drop of state.rain) {
      drop.y += drop.speed * dt;
      drop.x += drop.speed * dt * 0.18;
      if (drop.y > FIELD.sceneH) {
        drop.y = -20;
        drop.x = random.next() * FIELD.width;
      }
    }
    state.lightningIn -= dt;
    if (state.lightningIn <= 0) {
      state.lightning = 0.18;
      state.lightningIn = 6 + random.next() * 6;
      sound.thunder();
    }
    if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - dt);
    if (state.flags.lampLit) state.beamAngle += dt * 0.35;
    state.catBlinkIn -= dt;
    if (state.catBlinkIn <= 0) {
      state.catBlink = 0.12;
      state.catBlinkIn = 2 + random.next() * 4;
    }
    if (state.catBlink > 0) state.catBlink = Math.max(0, state.catBlink - dt);
    // Only play advances the night's clock.
    if (state.screen !== SCREEN_PLAY) return;
    state.elapsed += dt;
  }

  seedRain();
  readSavePresence();

  return {
    state,
    reset() {
      Object.assign(state, freshState());
      seedRain();
      readSavePresence();
    },
    clickAt,
    selectItem,
    cycleFocus,
    activateFocused,
    advanceDialogue,
    currentLine,
    step,
    saveGame,
    dutiesDone() {
      return DUTIES_COUNT(state.flags);
    },
  };
}

/** How many of the night's duties are done — the checklist the renderer ticks off. */
function DUTIES_COUNT(flags) {
  let done = 0;
  for (const duty of DUTIES) if (flags[duty.flag]) done += 1;
  return done;
}

export { STEP };
