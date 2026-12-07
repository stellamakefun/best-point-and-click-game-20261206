// Everything the player sees, painted on one canvas with plain shapes and gradients — no image
// files are shipped, so the "painted scene" is drawn by this code. The renderer only reads the
// world state; it never changes it. Screens: title, play, end.
import { DUTIES, FIELD, FONT, HOTSPOTS, ITEMS, PALETTE, UI_FONT } from './config.js';
import { END_BUTTON, SOUND_BUTTON, STRIP, TITLE_BUTTONS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function formatTime(seconds) {
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas, sound) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const ox = (window.innerWidth - FIELD.width * scale) / 2;
    const oy = (window.innerHeight - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function nightSky(x, y, w, h, lit) {
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#0a1226');
    sky.addColorStop(0.6, '#132c47');
    sky.addColorStop(1, '#1d4258');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    // Moon and a few stars.
    ctx.fillStyle = '#f5ead0';
    ctx.beginPath();
    ctx.arc(x + w - 70, y + 46, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(245, 234, 208, 0.9)';
    for (const [sx, sy, r] of [[40, 30, 2], [120, 70, 1.5], [200, 26, 2], [90, 110, 1.5], [260, 90, 1.5]]) {
      ctx.beginPath();
      ctx.arc(x + sx, y + sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    void lit;
  }

  function sea(x, y, w, h, t, beamOn) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, PALETTE.seaLight);
    g.addColorStop(1, PALETTE.sea);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(180, 210, 235, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const wy = y + 14 + i * 18;
      ctx.beginPath();
      for (let px = x; px <= x + w; px += 16) {
        const py = wy + Math.sin(px / 46 + t * 1.4 + i * 2) * 3;
        if (px === x) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    void beamOn;
  }

  function drawShip(x, y, scale, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#101820';
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.lineTo(52, 0);
    ctx.lineTo(38, 18);
    ctx.lineTo(-38, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-4, -52, 7, 52);
    ctx.fillStyle = lit ? '#ffe9a8' : '#2c3a48';
    ctx.beginPath();
    ctx.moveTo(3, -52);
    ctx.lineTo(34, -30);
    ctx.lineTo(3, -30);
    ctx.closePath();
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#ffdf80';
      ctx.beginPath();
      ctx.arc(0, -6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRain(state) {
    ctx.strokeStyle = 'rgba(170, 200, 230, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of state.rain) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - drop.len * 0.18, drop.y + drop.len);
    }
    ctx.stroke();
  }

  function drawLens(state, cx, cy, r) {
    const lit = state.flags.lampLit;
    // Brass housing rings.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();
    // Glass: the sea seen through it, then the glow.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    nightSky(cx - r, cy - r, r * 2, r * 1.1, lit);
    sea(cx - r, cy + r * 0.1, r * 2, r * 0.9, state.ambient, lit);
    // Rain, seen only through the glass: the same drops, tiled into the circle.
    ctx.strokeStyle = 'rgba(170, 200, 230, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of state.rain) {
      const wx = cx - r + (drop.x % (r * 2));
      const wy = cy - r + (drop.y % (r * 2));
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx - drop.len * 0.18, wy + drop.len);
    }
    ctx.stroke();
    if (lit) {
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
      glow.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
      glow.addColorStop(0.6, 'rgba(255, 190, 90, 0.55)');
      glow.addColorStop(1, 'rgba(255, 180, 80, 0.12)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    } else {
      const dull = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
      dull.addColorStop(0, 'rgba(10, 18, 34, 0.25)');
      dull.addColorStop(1, 'rgba(10, 18, 34, 0.55)');
      ctx.fillStyle = dull;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();
    // Fresnel rings.
    ctx.strokeStyle = lit ? 'rgba(255, 230, 160, 0.7)' : 'rgba(201, 162, 39, 0.55)';
    ctx.lineWidth = 3;
    for (const rr of [r * 0.34, r * 0.62, r * 0.88]) {
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The beam, sweeping the sea when the lamp burns.
    if (lit) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(state.beamAngle);
      const beam = ctx.createLinearGradient(0, 0, 420, 0);
      beam.addColorStop(0, 'rgba(255, 214, 120, 0.5)');
      beam.addColorStop(1, 'rgba(255, 214, 120, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(420, -70);
      ctx.lineTo(420, 70);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Ship: faint before the lamp is lit, clear once the keeper has seen her.
    if (state.flags.lampLit) {
      const sx = cx - 190 + Math.sin(state.ambient * 0.5) * 8;
      drawShip(sx, cy + 96, 0.8, state.flags.signaled);
    }
  }

  function drawDesk(state) {
    // Desk.
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(60, 460, 320, 22);
    ctx.fillStyle = '#4a3018';
    ctx.fillRect(70, 482, 16, 78);
    ctx.fillRect(354, 482, 16, 78);
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(120, 482, 180, 60);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 482, 180, 60);
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(210, 512, 6, 0, Math.PI * 2);
    ctx.fill();
    // Logbook and inkwell.
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(96, 438, 64, 22);
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(100, 442, 56, 14);
    ctx.fillStyle = '#1b1b22';
    ctx.fillRect(268, 444, 18, 16);
    // Brass telescope on a tripod, pointing up at the great lens.
    ctx.save();
    ctx.translate(200, 440);
    ctx.rotate(-0.48);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(-52, -7, 96, 14);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(-52, -7, 72, 14);
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(36, -9, 12, 18);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(-60, -5, 10, 10);
    ctx.restore();
    ctx.strokeStyle = '#2a2118';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(200, 446);
    ctx.lineTo(184, 462);
    ctx.moveTo(200, 446);
    ctx.lineTo(216, 462);
    ctx.stroke();
    // Box of matches on the desk's end.
    if (!state.inventory.includes('matches')) {
      ctx.fillStyle = '#a33327';
      ctx.fillRect(315, 428, 58, 32);
      ctx.fillStyle = '#f5efe2';
      ctx.fillRect(319, 434, 50, 12);
      ctx.fillStyle = '#333';
      ctx.font = 'bold 9px ' + UI_FONT;
      ctx.fillText('MATCHES', 324, 443);
      ctx.fillStyle = '#e8c96a';
      ctx.fillRect(319, 448, 50, 6);
    }
  }

  function drawBookshelf() {
    ctx.fillStyle = '#4a3018';
    ctx.fillRect(18, 120, 90, 300);
    const spineColors = ['#7a2e2e', '#2e4a6b', '#4a6b2e', '#6b4a2e', '#5a3a6b', '#8a6d1f'];
    for (let shelf = 0; shelf < 4; shelf += 1) {
      const y = 132 + shelf * 72;
      ctx.fillStyle = '#3a2412';
      ctx.fillRect(24, y + 58, 78, 8);
      for (let b = 0; b < 5; b += 1) {
        ctx.fillStyle = spineColors[(shelf * 5 + b) % spineColors.length];
        const bh = 44 + ((shelf + b) % 3) * 5;
        ctx.fillRect(26 + b * 15, y + 58 - bh, 12, bh);
      }
    }
  }

  function drawRug(state) {
    ctx.fillStyle = '#6b2e2e';
    ctx.fillRect(470, 520, 340, 80);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    ctx.strokeRect(478, 528, 324, 64);
    ctx.fillStyle = '#c9a227';
    for (let i = 0; i < 6; i += 1) {
      const x = 510 + i * 52;
      ctx.beginPath();
      ctx.moveTo(x, 544);
      ctx.lineTo(x + 12, 560);
      ctx.lineTo(x, 576);
      ctx.lineTo(x - 12, 560);
      ctx.closePath();
      ctx.fill();
    }
    // One corner lifts, hinting something is hidden beneath — until the key is found.
    if (!state.flags.keyFound) {
      ctx.fillStyle = '#7d3636';
      ctx.beginPath();
      ctx.moveTo(470, 600);
      ctx.lineTo(500, 600);
      ctx.lineTo(470, 572);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(470, 600);
      ctx.lineTo(500, 600);
      ctx.lineTo(470, 572);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function drawChest(state) {
    const open = state.flags.chestOpen;
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(920, 480, 260, 100);
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(920, 440, 260, 44);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(940, 440, 14, 140);
    ctx.fillRect(1146, 440, 14, 140);
    ctx.fillRect(1030, 440, 14, 140);
    if (!open) {
      ctx.fillStyle = '#2a2118';
      ctx.fillRect(1037, 470, 26, 34);
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(1050, 487, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a2118';
      ctx.beginPath();
      ctx.arc(1050, 487, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Lid swung open, leaning back against the wall behind the chest.
      ctx.beginPath();
      ctx.moveTo(920, 440);
      ctx.lineTo(1180, 440);
      ctx.lineTo(1150, 388);
      ctx.lineTo(950, 388);
      ctx.closePath();
      ctx.fillStyle = '#6b4a2e';
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(946, 392, 12, 44);
      ctx.fillRect(1142, 392, 12, 44);
      ctx.fillStyle = '#2a1c10';
      ctx.fillRect(930, 446, 240, 34);
      ctx.strokeStyle = '#8a6d4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(1000, 462, 14, 0.3, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1100, 462, 14, Math.PI * 0.6, Math.PI * 1.8);
      ctx.stroke();
    }
  }

  function drawKeeper(state) {
    const x = 880;
    const y = 300;
    // Coat.
    ctx.fillStyle = '#1f2d4a';
    ctx.beginPath();
    ctx.moveTo(x, y + 60);
    ctx.lineTo(x + 62, y + 60);
    ctx.lineTo(x + 70, y + 250);
    ctx.lineTo(x - 8, y + 250);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#16223a';
    ctx.fillRect(x + 4, y + 120, 54, 10);
    ctx.fillStyle = PALETTE.brass;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 31, y + 92 + i * 34, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Head, cap, beard.
    ctx.fillStyle = '#e8b98d';
    ctx.beginPath();
    ctx.arc(x + 31, y + 34, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 40);
    ctx.quadraticCurveTo(x + 31, y + 78, x + 52, y + 40);
    ctx.quadraticCurveTo(x + 44, y + 58, x + 31, y + 58);
    ctx.quadraticCurveTo(x + 18, y + 58, x + 10, y + 40);
    ctx.fill();
    ctx.fillStyle = '#1f2d4a';
    ctx.beginPath();
    ctx.arc(x + 31, y + 16, 24, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 5, y + 12, 52, 8);
    // Eyes and a warm, tired smile.
    ctx.fillStyle = '#1b1b22';
    ctx.beginPath();
    ctx.arc(x + 22, y + 32, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 40, y + 32, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1b22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 31, y + 46, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Boots.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x + 2, y + 250, 24, 18);
    ctx.fillRect(x + 36, y + 250, 24, 18);
    void state;
  }

  function drawCat(state) {
    const x = 745;
    const y = 540;
    const breathe = 1 + Math.sin(state.ambient * 2) * 0.02;
    ctx.save();
    ctx.translate(x + 52, y + 30);
    ctx.scale(1, breathe);
    ctx.translate(-(x + 52), -(y + 30));
    ctx.fillStyle = '#d98a3c';
    ctx.beginPath();
    ctx.ellipse(x + 52, y + 34, 52, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 88, y + 18, 20, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(x + 74, y + 6);
    ctx.lineTo(x + 80, y - 10);
    ctx.lineTo(x + 88, y + 4);
    ctx.closePath();
    ctx.moveTo(x + 92, y + 4);
    ctx.lineTo(x + 100, y - 10);
    ctx.lineTo(x + 104, y + 6);
    ctx.closePath();
    ctx.fill();
    // Tail curled around.
    ctx.strokeStyle = '#d98a3c';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(x + 18, y + 40, 18, Math.PI * 0.4, Math.PI * 1.5);
    ctx.stroke();
    // Closed eyes — or a blink.
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 2;
    if (state.catBlink > 0) {
      ctx.beginPath();
      ctx.arc(x + 82, y + 16, 3, 0, Math.PI * 2);
      ctx.arc(x + 96, y + 16, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#3a2412';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x + 78, y + 16);
      ctx.quadraticCurveTo(x + 83, y + 19, x + 88, y + 16);
      ctx.moveTo(x + 92, y + 16);
      ctx.quadraticCurveTo(x + 97, y + 19, x + 102, y + 16);
      ctx.stroke();
    }
    // Stripes.
    ctx.strokeStyle = '#b06a28';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 30 + i * 16, y + 14);
      ctx.lineTo(x + 30 + i * 16, y + 30);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawObjectives(state) {
    ctx.fillStyle = 'rgba(16, 12, 8, 0.8)';
    roundRect(ctx, 972, 14, 236, 148, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 39, 0.6)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 972, 14, 236, 148, 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px ' + UI_FONT;
    ctx.fillText("Tonight's duties", 986, 36);
    ctx.font = '14px ' + UI_FONT;
    DUTIES.forEach((duty, i) => {
      const done = state.flags[duty.flag];
      const y = 60 + i * 20;
      ctx.fillStyle = done ? '#8fce7a' : PALETTE.muted;
      ctx.fillText(done ? '✓' : '○', 986, y);
      ctx.fillStyle = done ? '#cfe8c2' : PALETTE.text;
      ctx.fillText(duty.label, 1008, y);
    });
  }

  function drawSoundButton() {
    const muted = sound.isMuted();
    ctx.fillStyle = 'rgba(16, 12, 8, 0.8)';
    ctx.beginPath();
    ctx.arc(SOUND_BUTTON.x + 22, SOUND_BUTTON.y + 22, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 39, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px ' + UI_FONT;
    ctx.fillText(muted ? '✕' : '♪', SOUND_BUTTON.x + 15, SOUND_BUTTON.y + 30);
  }

  function drawHover(state) {
    if (!state.hover) return;
    const spot = HOTSPOTS.find((h) => h.id === state.hover);
    if (!spot) return;
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    const label = spot.label;
    ctx.font = 'bold 15px ' + UI_FONT;
    const w = ctx.measureText(label).width + 20;
    const lx = Math.min(Math.max(state.hoverX ?? spot.x, 10), FIELD.width - w - 10);
    const ly = Math.min((state.hoverY ?? spot.y) - 34, FIELD.sceneH - 40);
    ctx.fillStyle = 'rgba(16, 12, 8, 0.9)';
    roundRect(ctx, lx, ly, w, 26, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(label, lx + 10, ly + 18);
  }

  function drawItemIcon(item, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    if (item === 'key') {
      ctx.strokeStyle = PALETTE.brass;
      ctx.fillStyle = PALETTE.brass;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(20, 20, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(28, 17, 30, 6);
      ctx.fillRect(48, 17, 6, 14);
      ctx.fillRect(38, 17, 6, 10);
    } else if (item === 'oil') {
      ctx.fillStyle = '#7a7f87';
      ctx.beginPath();
      ctx.moveTo(12, 52);
      ctx.lineTo(12, 24);
      ctx.quadraticCurveTo(12, 12, 26, 12);
      ctx.lineTo(44, 12);
      ctx.quadraticCurveTo(56, 12, 56, 24);
      ctx.lineTo(56, 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(26, 4, 16, 10);
      ctx.strokeStyle = '#4a4d52';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(52, 18);
      ctx.quadraticCurveTo(66, 22, 60, 34);
      ctx.stroke();
    } else if (item === 'matches') {
      ctx.fillStyle = '#a33327';
      ctx.fillRect(8, 20, 52, 28);
      ctx.fillStyle = '#f5efe2';
      ctx.fillRect(12, 26, 44, 10);
      ctx.fillStyle = '#333';
      ctx.font = 'bold 8px ' + UI_FONT;
      ctx.fillText('MATCHES', 15, 34);
      ctx.strokeStyle = '#e8c96a';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(18 + i * 14, 48);
        ctx.lineTo(18 + i * 14, 58);
        ctx.stroke();
      }
    }
    ctx.restore();
    void size;
  }

  function drawInventory(state) {
    ctx.fillStyle = PALETTE.stripBg;
    ctx.fillRect(0, 660, FIELD.width, 60);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(0, 660, FIELD.width, 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px ' + UI_FONT;
    ctx.fillText('SATCHEL', 24, 692);
    // Slots.
    for (let i = 0; i < 3; i += 1) {
      const x = STRIP.x + i * (STRIP.slot + STRIP.gap);
      const y = STRIP.y;
      const item = state.inventory[i];
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      roundRect(ctx, x, y, STRIP.slot, STRIP.height, 8);
      ctx.fill();
      ctx.strokeStyle = state.selected === item && item ? PALETTE.gold : 'rgba(201, 162, 39, 0.4)';
      ctx.lineWidth = state.selected === item && item ? 3 : 1.5;
      roundRect(ctx, x, y, STRIP.slot, STRIP.height, 8);
      ctx.stroke();
      if (item) {
        ctx.save();
        ctx.translate(x + 9, y + 1);
        ctx.scale(0.72, 0.72);
        drawItemIcon(item, 0, 0, 60);
        ctx.restore();
        ctx.fillStyle = PALETTE.text;
        ctx.font = '11px ' + UI_FONT;
        ctx.fillText(ITEMS[item].name, x + 5, y + STRIP.height - 4);
      }
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + UI_FONT;
    const hint = state.selected
      ? `Holding: ${ITEMS[state.selected].name} — click where it belongs. Keys 1-3 choose, Esc puts it away.`
      : 'Click the room to explore. Keys 1-3 choose an object, Tab moves between things worth touching.';
    ctx.fillText(hint, 440, 692);
  }

  function drawDialogue(state) {
    const line = state.dialogue.length > 0 ? state.dialogue[state.dialogueIndex] : null;
    ctx.fillStyle = PALETTE.dialogueBg;
    roundRect(ctx, 16, 604, FIELD.width - 32, 52, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 39, 0.5)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 16, 604, FIELD.width - 32, 52, 10);
    ctx.stroke();
    if (!line) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = 'italic 17px ' + FONT;
      ctx.fillText('Click something in the room — the rug, the chest, the great lens…', 36, 637);
      return;
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText(line[0], 36, 630);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '17px ' + FONT;
    const lines = wrapText(ctx, line[1], FIELD.width - 220);
    ctx.fillText(lines[0] ?? '', 130, 630);
    if (lines[1]) ctx.fillText(lines[1], 130, 650);
    if (state.dialogueIndex < state.dialogue.length - 1 || state.dialogue.length > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '14px ' + UI_FONT;
      ctx.fillText('▼', FIELD.width - 48, 637);
    }
  }

  function drawScene(state) {
    // Wall and floor.
    const wall = ctx.createLinearGradient(0, 0, 0, FIELD.sceneH);
    wall.addColorStop(0, PALETTE.wall);
    wall.addColorStop(1, PALETTE.wallDark);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneH);
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, 560, FIELD.width, 40);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    for (let x = 0; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 560);
      ctx.lineTo(x - 24, 600);
      ctx.stroke();
    }
    // Warm lamplight washes the room once the lens burns.
    if (state.flags.lampLit) {
      const glow = ctx.createRadialGradient(640, 210, 40, 640, 300, 620);
      glow.addColorStop(0, 'rgba(255, 196, 90, 0.20)');
      glow.addColorStop(1, 'rgba(255, 196, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, FIELD.width, FIELD.sceneH);
    }
    // Lightning flashes the whole room for a blink.
    if (state.lightning > 0) {
      ctx.fillStyle = `rgba(200, 220, 255, ${state.lightning * 1.6})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.sceneH);
    }
    drawLens(state, 640, 210, 130);
    drawBookshelf();
    drawDesk(state);
    drawRug(state);
    drawChest(state);
    drawKeeper(state);
    drawCat(state);
    drawObjectives(state);
    drawSoundButton();
    drawHover(state);
  }

  function drawTitle(state) {
    nightSky(0, 0, FIELD.width, FIELD.height, false);
    sea(0, 480, FIELD.width, 240, state.ambient, false);
    drawRain(state);
    // The lighthouse, beam sweeping.
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.moveTo(180, 480);
    ctx.lineTo(210, 180);
    ctx.lineTo(270, 180);
    ctx.lineTo(300, 480);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c3a48';
    ctx.fillRect(196, 150, 88, 34);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(240, 167, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(240, 167);
    ctx.rotate(-0.5 + Math.sin(state.ambient * 0.4) * 0.5);
    const beam = ctx.createLinearGradient(0, 0, 700, 0);
    beam.addColorStop(0, 'rgba(255, 220, 140, 0.6)');
    beam.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(700, -60);
    ctx.lineTo(700, 60);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawShip(880, 560, 1.4, false);
    // Title.
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('The Lighthouse Keeper’s Night', 640, 300);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '26px ' + FONT;
    ctx.fillText('灯塔之夜 · a point-and-click mystery', 640, 346);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + UI_FONT;
    ctx.fillText('Find the key. Fill the lamp. Light the night. Signal the ship.', 640, 400);
    ctx.textAlign = 'left';
    // Buttons.
    const begin = TITLE_BUTTONS.begin;
    ctx.fillStyle = PALETTE.brass;
    roundRect(ctx, begin.x, begin.y, begin.w, begin.h, 10);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.font = 'bold 20px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Begin the night', 640, begin.y + 36);
    if (state.hasSave) {
      const cont = TITLE_BUTTONS.continue;
      ctx.fillStyle = 'rgba(245, 239, 226, 0.14)';
      roundRect(ctx, cont.x, cont.y, cont.w, cont.h, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      roundRect(ctx, cont.x, cont.y, cont.w, cont.h, 10);
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Continue where you left off', 640, cont.y + 36);
    } else {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '15px ' + UI_FONT;
      ctx.fillText('No saved night yet — your progress saves itself as you play.', 640, 560);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px ' + UI_FONT;
    ctx.fillText('Mouse to explore · Keys 1-3 choose an object · Tab moves between hotspots', 640 - 260, 640);
  }

  function drawEnd(state) {
    nightSky(0, 0, FIELD.width, 420, true);
    sea(0, 420, FIELD.width, 300, state.ambient, true);
    // Beam from the lighthouse, steady now.
    ctx.save();
    ctx.translate(240, 167);
    ctx.rotate(-0.35);
    const beam = ctx.createLinearGradient(0, 0, 900, 0);
    beam.addColorStop(0, 'rgba(255, 220, 140, 0.6)');
    beam.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(900, -80);
    ctx.lineTo(900, 80);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.moveTo(180, 480);
    ctx.lineTo(210, 180);
    ctx.lineTo(270, 180);
    ctx.lineTo(300, 480);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(240, 167, 12, 0, Math.PI * 2);
    ctx.fill();
    drawShip(880, 540, 1.6, true);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px ' + FONT;
    ctx.fillText('The ship is safe.', 640, 300);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '24px ' + FONT;
    ctx.fillText('Milo, Pippin, and the light that never went out.', 640, 346);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + UI_FONT;
    ctx.fillText(`Finished in ${formatTime(state.endedAt ?? state.elapsed)} · ${state.clicks} clicks · 5 duties done`, 640, 392);
    ctx.fillText('Thank you for playing — 灯塔之夜', 640, 420);
    ctx.textAlign = 'left';
    const btn = END_BUTTON;
    ctx.fillStyle = PALETTE.brass;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.font = 'bold 20px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Play again', 640, btn.y + 36);
    ctx.textAlign = 'left';
  }

  return {
    draw(state, screen) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#11141b';
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      fit();
      if (screen === SCREEN_TITLE) drawTitle(state);
      else if (screen === SCREEN_END) drawEnd(state);
      else {
        drawScene(state);
        drawDialogue(state);
        drawInventory(state);
      }
    },
  };
}
