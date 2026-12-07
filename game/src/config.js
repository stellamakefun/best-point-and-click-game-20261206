// Every tuning number, colour, hotspot and line of dialogue in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. The scene is y 0-600, the dialogue bar y 604-656, the inventory strip y 660-716.
export const FIELD = { width: 1280, height: 720, sceneH: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the saved game is kept between visits (this browser only). */
export const SAVE_KEY = 'lighthouse-night.save.v1';

/** The three inventory objects, in the order they can be found. */
export const ITEMS = {
  key: { name: 'Brass key', blurb: 'Small, warm, and oddly heavy.' },
  oil: { name: 'Oil can', blurb: 'Half full of lamp oil.' },
  matches: { name: 'Matches', blurb: 'A box of long matches.' },
};

/** The duties checklist the keeper works through; each maps to one world flag. */
export const DUTIES = [
  { flag: 'keyFound', label: 'Find the chest key' },
  { flag: 'chestOpen', label: 'Open the sea-chest' },
  { flag: 'lampFilled', label: 'Fill the lamp with oil' },
  { flag: 'lampLit', label: 'Light the lamp' },
  { flag: 'signaled', label: 'Signal the ship' },
];

/**
 * Clickable regions of the scene, in logical coordinates. `id` is the hotspot the world logic
 * answers to; `label` is the tooltip the renderer shows on hover or keyboard focus.
 */
export const HOTSPOTS = [
  { id: 'lens', label: 'The great lens', x: 500, y: 60, w: 280, h: 300 },
  { id: 'telescope', label: 'Brass telescope', x: 130, y: 350, w: 190, h: 130 },
  { id: 'matchbox', label: 'Box of matches', x: 315, y: 428, w: 60, h: 34 },
  { id: 'keeper', label: 'Milo, the keeper', x: 855, y: 280, w: 95, h: 290 },
  { id: 'cat', label: 'Pippin the cat', x: 745, y: 540, w: 105, h: 60 },
  { id: 'chest', label: 'Locked sea-chest', x: 920, y: 440, w: 260, h: 140 },
  { id: 'rug', label: 'Worn rug', x: 470, y: 520, w: 340, h: 80 },
  { id: 'bookshelf', label: 'Logbooks', x: 18, y: 120, w: 90, h: 300 },
  { id: 'desk', label: "Keeper's desk", x: 60, y: 460, w: 320, h: 100 },
];

/** Dialogue lines, keyed by the moment that speaks them. */
export const LINES = {
  intro: [
    ['Milo', 'Storm night. The lamp is dark, and there is a ship out there somewhere.'],
    ['Milo', 'First, the sea-chest key. It was here a moment ago… under the rug, perhaps?'],
  ],
  rugEmpty: [['Milo', 'Just dust and one very smug cat hair. Nothing under the rug… yet.']],
  keyFound: [
    ['Milo', 'There it is — the brass key! It was under the rug all along.'],
    ['Pippin', 'Mrrp. (Translation: you looked everywhere except under the rug.)'],
  ],
  chestLocked: [['Milo', 'Locked tight. The brass key must be somewhere in this room.']],
  chestOpen: [
    ['Milo', 'Open! And look — the oil can. The lamp will drink tonight.'],
    ['Milo', 'One thing at a time: fill the lamp, then light it.'],
  ],
  oilAlready: [['Milo', 'The chest is empty now, save for old rope and older stories.']],
  matchesFound: [
    ['Milo', 'Matches, dry as a bone. Good — damp matches are the keeper’s oldest enemy.'],
  ],
  matchesAlready: [['Milo', 'The matchbox is on the desk where it belongs.']],
  lensDry: [['Milo', 'The great lens is dry and dark. It needs oil first.']],
  lensFilled: [
    ['Milo', 'The lamp is full. Now — a match, steady hands, and light.'],
  ],
  lensLit: [
    ['Milo', 'Light! Oh, beautiful light. The beam is turning again.'],
    ['Milo', 'Now the telescope — is there truly a ship out in that storm?'],
  ],
  lensAlreadyLit: [['Milo', 'The lamp burns bright. The beam is doing its work.']],
  telescopeDark: [['Milo', 'Too dark to see a thing. Light the lamp first.']],
  telescopeShip: [
    ['Milo', 'There! A ship, close to the rocks! She is looking for our light!'],
    ['Milo', 'Signal her — flash the great lens at the sea, three times.'],
  ],
  signalDone: [
    ['Milo', 'She sees us! She answers with her horn — she is turning away from the rocks!'],
    ['Milo', 'That is the whole of the job, on nights like this. Thank you.'],
  ],
  keeperHints: [
    ['Milo', 'The lamp is dark. Oil first, then a match. The key is somewhere near.'],
    ['Milo', 'The chest holds the oil. The key is somewhere in this room — check the rug.'],
    ['Milo', 'Oil in the lamp, then strike a match. Steady hands.'],
    ['Milo', 'The lamp is lit! Look through the telescope — is there a ship?'],
    ['Milo', 'Flash the lens at the sea. Three times, so she knows it is us.'],
  ],
  catLines: [
    ['Pippin', 'Mrrp.'],
    ['Pippin', 'Purrr… (The cat approves of your progress, silently.)'],
    ['Pippin', 'Mew! (The cat has never once lost a key. Suspicious.)'],
  ],
  bookshelf: [
    ['Milo', 'Fifty years of logbooks. Every storm, every ship, every keeper before me.'],
  ],
  desk: [['Milo', 'Charts, a cold cup of tea, and a telescope that has seen a hundred storms.']],
  selectHint: [['Milo', 'First choose something from the strip below, then click where it belongs.']],
};

export const PALETTE = {
  wall: '#3a2f28',
  wallDark: '#2a211c',
  floor: '#4a3626',
  floorLine: '#3a2a1c',
  brass: '#c9a227',
  brassDark: '#8a6d1f',
  gold: '#f2c94c',
  text: '#f5efe2',
  muted: '#b8ab93',
  dialogueBg: 'rgba(16, 12, 8, 0.92)',
  stripBg: '#241a12',
  night: '#0b1526',
  sea: '#12283f',
  seaLight: '#1d4258',
  beam: 'rgba(255, 214, 120, 0.28)',
  lensGlow: 'rgba(255, 196, 90, 0.85)',
  fire: '#ff9a3c',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
