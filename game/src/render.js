// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Everything
// is drawn with canvas paths — glass domes, plants, the robot, the tortoise, the bloom — no
// images, no external assets. The same state always paints the same frame: animation comes only
// from state.elapsed, which shot mode fixes, so screenshots are deterministic.

import { FIELD, FONT, ITEMS, PALETTE, UI_FONT } from './config.js';
import { HOTSPOTS, SCENE_CANOPY, SCENE_GREENHOUSE, SCENE_SHED } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const TAU = Math.PI * 2;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function ellipse(context, x, y, radiusX, radiusY) {
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, TAU);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, serif) {
    const key = `${size}:${serif ? 's' : 'u'}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${serif ? FONT : UI_FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, serif) {
    context.font = font(size, serif);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** Wrap `value` into lines that fit `maxWidth` at `size`. */
  function wrapLines(value, maxWidth, size, serif) {
    context.font = font(size, serif);
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (context.measureText(next).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  // ---------- shared pieces ----------

  function drawFloor() {
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.barY - FIELD.groundY);
    context.fillStyle = PALETTE.floorLight;
    for (let x = 0; x < FIELD.width; x += 80) {
      context.fillRect(x, FIELD.groundY, 2, FIELD.barY - FIELD.groundY);
    }
  }

  function drawPottedPlant(x, scale, hue) {
    context.save();
    context.translate(x, FIELD.groundY);
    context.scale(scale, scale);
    context.fillStyle = '#b0613a';
    context.beginPath();
    context.moveTo(-22, -34);
    context.lineTo(22, -34);
    context.lineTo(16, 0);
    context.lineTo(-16, 0);
    context.closePath();
    context.fill();
    context.strokeStyle = hue;
    context.lineWidth = 5;
    context.lineCap = 'round';
    for (const [dx, dy, bend] of [[-14, -30, -18], [0, -44, 4], [14, -32, 20]]) {
      context.beginPath();
      context.moveTo(0, -34);
      context.quadraticCurveTo(bend, -34 + dy / 2, dx, -34 + dy);
      context.stroke();
    }
    context.restore();
  }

  /** Pim, the robot gardener: copper body, glass head with a sprout, little legs. */
  function drawPim(state, time) {
    const pim = state.pim;
    const bob = pim.walking ? Math.sin(time * 14) * 3 : Math.sin(time * 2) * 1;
    const x = pim.x;
    const ground = FIELD.groundY;
    context.save();
    context.translate(x, ground + bob);
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.35)';
    ellipse(context, 0, -bob + 2, 34, 7);
    context.fill();
    // Legs.
    context.fillStyle = '#7a5a34';
    context.fillRect(-16, -26, 10, 26);
    context.fillRect(6, -26, 10, 26);
    // Body: copper, rounded, with a brass belly dial.
    context.fillStyle = '#c07a3e';
    roundRect(context, -26, -78, 52, 56, 10);
    context.fill();
    context.fillStyle = '#8a5a2a';
    context.fillRect(-26, -78, 52, 6);
    context.fillStyle = PALETTE.gold;
    ellipse(context, 0, -52, 9, 9);
    context.fill();
    context.fillStyle = '#3a2c1e';
    ellipse(context, 0, -52, 4, 4);
    context.fill();
    // Arms.
    context.strokeStyle = '#a86a35';
    context.lineWidth = 8;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-24, -66);
    context.lineTo(-38, -48 + (pim.walking ? Math.sin(time * 14) * 5 : 0));
    context.stroke();
    context.beginPath();
    context.moveTo(24, -66);
    context.lineTo(38, -48 - (pim.walking ? Math.sin(time * 14) * 5 : 0));
    context.stroke();
    // Glass head with the sprout inside.
    context.fillStyle = 'rgba(190, 235, 210, 0.85)';
    ellipse(context, 0, -96, 24, 24);
    context.fill();
    context.strokeStyle = '#dfe9dc';
    context.lineWidth = 3;
    ellipse(context, 0, -96, 24, 24);
    context.stroke();
    // Sprout: two leaves and a stem.
    context.strokeStyle = PALETTE.leafDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, -84);
    context.quadraticCurveTo(2, -96, 0, -106);
    context.stroke();
    context.fillStyle = PALETTE.leaf;
    ellipse(context, -8, -104, 8, 4);
    context.fill();
    ellipse(context, 8, -108, 8, 4);
    context.fill();
    // Eyes, looking in the walking direction.
    context.fillStyle = '#1d2b1f';
    ellipse(context, -8 + pim.facing * 2, -98, 3.5, 5);
    context.fill();
    ellipse(context, 8 + pim.facing * 2, -98, 3.5, 5);
    context.fill();
    context.restore();
  }

  /** Moss, the tortoise: a mossy dome shell, a wise old head, four stubby legs. */
  function drawMoss(time) {
    const x = 955;
    const ground = FIELD.groundY;
    context.save();
    context.translate(x, ground);
    context.fillStyle = 'rgba(0,0,0,0.3)';
    ellipse(context, 0, 2, 62, 8);
    context.fill();
    // Legs.
    context.fillStyle = '#6b7a4a';
    for (const dx of [-42, -16, 16, 42]) {
      context.fillRect(dx - 7, -18, 14, 18);
    }
    // Shell: a mossy dome with darker plates.
    context.fillStyle = '#5d7a3a';
    context.beginPath();
    context.moveTo(-58, 0);
    context.quadraticCurveTo(-58, -58, 0, -58);
    context.quadraticCurveTo(58, -58, 58, 0);
    context.closePath();
    context.fill();
    context.fillStyle = '#47602c';
    for (const dx of [-34, 0, 34]) {
      ellipse(context, dx, -34, 12, 16);
      context.fill();
    }
    context.fillStyle = PALETTE.leaf;
    ellipse(context, -20, -56, 14, 6);
    context.fill();
    ellipse(context, 18, -58, 12, 5);
    context.fill();
    // Head, bobbing slowly as he talks.
    const nod = Math.sin(time * 1.2) * 2;
    context.fillStyle = '#7d8f56';
    ellipse(context, 66, -34 + nod, 16, 13);
    context.fill();
    context.fillStyle = '#1d2b1f';
    ellipse(context, 72, -38 + nod, 3, 4);
    context.fill();
    // A tiny pair of spectacles, because he is 61 dawns old.
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(72, -38 + nod, 6, 0, TAU);
    context.stroke();
    context.restore();
  }

  /** The Heart Bloom: a tall stem with a bud that opens once watered, glowing once it is sunny. */
  function drawBloom(state, time) {
    const flags = state.flags;
    const x = 640;
    const ground = FIELD.groundY;
    const open = flags.bloomWatered;
    const sunny = flags.domeOpen;
    context.save();
    context.translate(x, ground);
    if (sunny) {
      const glow = context.createRadialGradient(0, -220, 10, 0, -220, 220);
      glow.addColorStop(0, 'rgba(255, 220, 120, 0.55)');
      glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
      context.fillStyle = glow;
      context.fillRect(-220, -440, 440, 440);
    }
    // Leaves on the stem.
    context.strokeStyle = PALETTE.leafDark;
    context.lineWidth = 8;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(0, 0);
    context.quadraticCurveTo(10, -140, 0, -250);
    context.stroke();
    context.fillStyle = PALETTE.leaf;
    ellipse(context, -34, -120, 30, 12);
    context.fill();
    ellipse(context, 34, -170, 30, 12);
    context.fill();
    // Petals.
    const petalCount = 6;
    const spread = open ? 1 : 0.25;
    for (let index = 0; index < petalCount; index += 1) {
      const angle = -Math.PI / 2 + (index - (petalCount - 1) / 2) * 0.42 * spread;
      const length = open ? 74 : 52;
      const px = Math.cos(angle) * length;
      const py = -250 + Math.sin(angle) * length;
      context.fillStyle = open ? PALETTE.petalOpen : PALETTE.petal;
      context.beginPath();
      context.ellipse(px / 2, -250 + py / 2, 20, length / 2, angle + Math.PI / 2, 0, TAU);
      context.fill();
    }
    // Heart of the flower.
    context.fillStyle = PALETTE.gold;
    ellipse(context, 0, -250, open ? 20 : 13, open ? 20 : 13);
    context.fill();
    context.fillStyle = '#fff3c4';
    ellipse(context, 0, -250, open ? 10 : 6, open ? 10 : 6);
    context.fill();
    if (open && !sunny) {
      text('~ thirsty no more ~', 0, -330, 20, PALETTE.muted, 'center', true);
    }
    context.restore();
  }

  /** The water pump with its crank socket, and a drip when it works. */
  function drawPump(state, time) {
    const x = 1105;
    const ground = FIELD.groundY;
    context.save();
    context.translate(x, ground);
    context.fillStyle = '#5a6b7a';
    roundRect(context, -34, -190, 68, 190, 8);
    context.fill();
    context.fillStyle = '#42505e';
    context.fillRect(-34, -190, 68, 14);
    // Spout.
    context.fillStyle = '#5a6b7a';
    context.fillRect(-58, -150, 30, 16);
    // Crank socket: empty hole, or the brass crank turning.
    if (state.flags.crankInstalled) {
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(0, -120);
      context.lineTo(Math.cos(time * 2) * 26, -120 + Math.sin(time * 2) * 26);
      context.stroke();
      context.fillStyle = PALETTE.brass;
      ellipse(context, 0, -120, 9, 9);
      context.fill();
      // A drip from the spout.
      const dropY = -134 + ((time * 60) % 40);
      context.fillStyle = '#9fd8ff';
      ellipse(context, -52, dropY, 4, 6);
      context.fill();
    } else {
      context.fillStyle = '#20262e';
      ellipse(context, 0, -120, 11, 11);
      context.fill();
    }
    context.restore();
  }

  // ---------- scenes ----------

  function drawGreenhouse(state, time) {
    // Dawn sky through the glass dome, brightening as the hour runs out.
    const sky = context.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, PALETTE.skyDawn);
    sky.addColorStop(1, PALETTE.skyNight);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, 420);
    // Sun, low and rising: fixed height, so a screenshot with the same seed paints the same sky.
    const sunY = 150;
    context.fillStyle = '#ffe9a8';
    ellipse(context, 1080, sunY, 46, 46);
    context.fill();
    context.fillStyle = 'rgba(255, 233, 168, 0.35)';
    ellipse(context, 1080, sunY, 70, 70);
    context.fill();
    // Glass dome ribs.
    context.strokeStyle = 'rgba(127, 199, 155, 0.5)';
    context.lineWidth = 6;
    for (const dx of [-420, -210, 0, 210, 420]) {
      context.beginPath();
      context.moveTo(640 + dx, 420);
      context.quadraticCurveTo(640 + dx * 0.7, 60, 640, 40);
      context.stroke();
    }
    // Walls and floor.
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 420, FIELD.width, FIELD.groundY - 420);
    drawFloor();
    // West ferns where the fireflies dance.
    context.fillStyle = PALETTE.leafDark;
    for (let index = 0; index < 5; index += 1) {
      const fx = 180 + index * 34;
      context.beginPath();
      context.moveTo(fx, FIELD.groundY);
      context.quadraticCurveTo(fx - 18, FIELD.groundY - 90, fx - 6, FIELD.groundY - 150);
      context.quadraticCurveTo(fx + 10, FIELD.groundY - 90, fx + 12, FIELD.groundY);
      context.fill();
    }
    // Fireflies, glowing and drifting (hidden once caught in the jar).
    if (!state.flags.jarLight) {
      for (const fly of state.fireflies) {
        const fx = fly.x + Math.sin(time * fly.speed + fly.phase) * 26;
        const fy = fly.y + Math.cos(time * fly.speed * 0.8 + fly.phase) * 16;
        const glow = 0.5 + 0.5 * Math.sin(time * 3 + fly.phase);
        context.fillStyle = `rgba(255, 240, 150, ${0.25 + glow * 0.35})`;
        ellipse(context, fx, fy, 14, 14);
        context.fill();
        context.fillStyle = '#fff3a0';
        ellipse(context, fx, fy, 4, 4);
        context.fill();
      }
    }
    drawPottedPlant(430, 1, PALETTE.leaf);
    drawPottedPlant(500, 0.8, PALETTE.leafDark);
    drawPottedPlant(820, 0.9, PALETTE.leaf);
    drawBloom(state, time);
    drawMoss(time);
    drawPump(state, time);
    // Shed door (left) and stairs (right).
    context.fillStyle = '#6b4a2a';
    context.fillRect(30, 400, 110, 196);
    context.fillStyle = '#4a3220';
    context.fillRect(44, 416, 82, 180);
    context.fillStyle = PALETTE.brass;
    ellipse(context, 112, 500, 5, 5);
    context.fill();
    context.fillStyle = '#8a6b45';
    for (let step = 0; step < 5; step += 1) {
      context.fillRect(1180, 560 - step * 34, 100 - step * 6, 12);
    }
    // Scene title.
    text('The Greenhouse', 24, 44, 26, PALETTE.text, 'left', true);
  }

  function drawShed(state, time) {
    const lit = state.flags.shedLit;
    context.fillStyle = lit ? '#2a2118' : PALETTE.darkWall;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    if (lit) {
      const glow = context.createRadialGradient(640, 300, 40, 640, 300, 700);
      glow.addColorStop(0, 'rgba(255, 240, 150, 0.28)');
      glow.addColorStop(1, 'rgba(255, 240, 150, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    }
    // Shelves.
    context.fillStyle = lit ? PALETTE.wood : '#14181f';
    context.fillRect(560, 420, 320, 14);
    context.fillRect(560, 300, 320, 14);
    context.fillRect(880, 420, 260, 14);
    // Pots, trowels and twine on the shelves.
    context.fillStyle = lit ? '#b0613a' : '#10141a';
    for (const px of [600, 660, 720]) {
      context.beginPath();
      context.moveTo(px - 18, 420);
      context.lineTo(px + 18, 420);
      context.lineTo(px + 12, 388);
      context.lineTo(px - 12, 388);
      context.closePath();
      context.fill();
    }
    // The lost crank, glinting on the top shelf once the shed is lit.
    if (lit && !state.flags.crankFound) {
      const glint = 0.5 + 0.5 * Math.sin(time * 3);
      context.fillStyle = `rgba(242, 201, 76, ${0.4 + glint * 0.5})`;
      ellipse(context, 705, 330, 18, 18);
      context.fill();
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 6;
      context.beginPath();
      context.arc(705, 330, 12, 0, TAU);
      context.stroke();
      context.beginPath();
      context.moveTo(705, 330);
      context.lineTo(722, 318);
      context.stroke();
    }
    // Hanging tools.
    context.fillStyle = lit ? '#7a6a55' : '#10141a';
    for (const tx of [920, 980, 1040]) {
      context.fillRect(tx, 380, 10, 90);
      context.fillRect(tx - 8, 380, 26, 18);
    }
    drawFloor();
    // Door back.
    context.fillStyle = '#6b4a2a';
    context.fillRect(30, 400, 110, 196);
    context.fillStyle = '#4a3220';
    context.fillRect(44, 416, 82, 180);
    if (!lit) {
      // Darkness: only Pim and the door are faintly visible.
      context.fillStyle = 'rgba(3, 4, 6, 0.88)';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.fillStyle = 'rgba(255, 240, 150, 0.06)';
      ellipse(context, 705, 330, 26, 26);
      context.fill();
    }
    text('The Potting Shed', 24, 44, 26, lit ? PALETTE.text : '#5a6a7a', 'left', true);
  }

  function drawCanopy(state, time) {
    // Open sky above the glass roof.
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyCanopy);
    sky.addColorStop(1, '#d8ecf5');
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    context.fillStyle = PALETTE.cloud;
    for (const [cx, cy, scale] of [[220, 110, 1], [700, 80, 0.8], [1080, 150, 1.2]]) {
      ellipse(context, cx, cy, 70 * scale, 22 * scale);
      context.fill();
      ellipse(context, cx + 40 * scale, cy + 8, 50 * scale, 18 * scale);
      context.fill();
    }
    // Drifting petals.
    context.fillStyle = 'rgba(232, 106, 138, 0.7)';
    for (const petal of state.petals) {
      const px = petal.x + Math.sin(time * 0.7 + petal.phase) * 30;
      const py = (petal.y + time * petal.speed) % 520;
      ellipse(context, px, py, 7, 4);
      context.fill();
    }
    // The glass roof walkway.
    context.fillStyle = '#9fb8a8';
    context.fillRect(0, FIELD.groundY - 40, FIELD.width, 40);
    drawFloor();
    // Beehive on its stand.
    context.save();
    context.translate(305, 330);
    context.fillStyle = '#6b4a2a';
    context.fillRect(-8, 90, 16, 90);
    context.fillStyle = PALETTE.honey;
    for (let tier = 0; tier < 3; tier += 1) {
      const width = 120 - tier * 18;
      roundRect(context, -width / 2, 20 - tier * 34, width, 34, 12);
      context.fill();
    }
    context.fillStyle = '#3a2c1e';
    ellipse(context, 0, 20, 8, 10);
    context.fill();
    context.restore();
    // Bees circling the key.
    const bees = state.flags.beesFed ? 2 : 5;
    for (let index = 0; index < bees; index += 1) {
      const angle = time * 1.4 + (index * TAU) / 5;
      const bx = 655 + Math.cos(angle) * 70;
      const by = 290 + Math.sin(angle * 1.3) * 36;
      context.fillStyle = '#f2c94c';
      ellipse(context, bx, by, 10, 7);
      context.fill();
      context.strokeStyle = '#3a2c1e';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(bx - 3, by - 6);
      context.lineTo(bx - 3, by + 6);
      context.moveTo(bx + 3, by - 6);
      context.lineTo(bx + 3, by + 6);
      context.stroke();
      context.fillStyle = 'rgba(255,255,255,0.8)';
      ellipse(context, bx - 2, by - 10, 6, 4);
      context.fill();
    }
    // The brass key the bees guard, on a little cushion of moss.
    if (!state.flags.hasKey) {
      const bob = Math.sin(time * 2) * 4;
      context.fillStyle = '#5d7a3a';
      ellipse(context, 655, 560, 40, 10);
      context.fill();
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 6;
      context.beginPath();
      context.arc(645, 520 + bob, 10, 0, TAU);
      context.stroke();
      context.beginPath();
      context.moveTo(655, 520 + bob);
      context.lineTo(682, 520 + bob);
      context.moveTo(676, 520 + bob);
      context.lineTo(676, 530 + bob);
      context.moveTo(682, 520 + bob);
      context.lineTo(682, 530 + bob);
      context.stroke();
    }
    // The dome winch: brass wheel, chain up to the dome panels.
    context.save();
    context.translate(1065, 420);
    context.strokeStyle = '#7a6a55';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(0, -120);
    context.lineTo(0, -260);
    context.stroke();
    context.fillStyle = state.flags.domeOpen ? '#3f9e57' : PALETTE.brass;
    context.beginPath();
    context.arc(0, -40, 44, 0, TAU);
    context.fill();
    context.fillStyle = '#6b4a2a';
    ellipse(context, 0, -40, 12, 12);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 6;
    for (let spoke = 0; spoke < 4; spoke += 1) {
      const angle = (spoke * Math.PI) / 2 + (state.flags.domeOpen ? 0.6 : 0);
      context.beginPath();
      context.moveTo(0, -40);
      context.lineTo(Math.cos(angle) * 40, -40 + Math.sin(angle) * 40);
      context.stroke();
    }
    context.restore();
    // Open dome panels when the winch has turned.
    if (state.flags.domeOpen) {
      context.fillStyle = 'rgba(255, 233, 168, 0.45)';
      context.beginPath();
      context.moveTo(480, 60);
      context.lineTo(800, 60);
      context.lineTo(720, 200);
      context.lineTo(560, 200);
      context.closePath();
      context.fill();
    }
    // Stairs down.
    context.fillStyle = '#8a6b45';
    for (let step = 0; step < 5; step += 1) {
      context.fillRect(30, 560 - step * 34, 100 - step * 6, 12);
    }
    text('The Canopy', 24, 44, 26, '#1d2b1f', 'left', true);
  }

  // ---------- overlays ----------

  function drawHotspotMarkers(state, time, hoverId) {
    for (const spot of HOTSPOTS) {
      if (spot.scene !== state.scene) continue;
      if (spot.id === 'crank' && (!state.flags.shedLit || state.flags.crankFound)) continue;
      if (spot.id === 'fireflies' && state.flags.jarLight) continue;
      if (spot.id === 'hive' && state.flags.honeyTaken) continue;
      const cx = spot.x + spot.width / 2;
      const cy = spot.y - 6 + Math.sin(time * 2 + spot.x) * 3;
      const pulse = 0.55 + 0.45 * Math.sin(time * 3 + spot.x);
      context.fillStyle = `rgba(242, 201, 76, ${0.5 + pulse * 0.4})`;
      context.beginPath();
      context.moveTo(cx, cy - 9);
      context.lineTo(cx + 6, cy);
      context.lineTo(cx, cy + 9);
      context.lineTo(cx - 6, cy);
      context.closePath();
      context.fill();
      if (hoverId === spot.id) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 3;
        context.setLineDash([8, 6]);
        roundRect(context, spot.x, spot.y, spot.width, spot.height, 10);
        context.stroke();
        context.setLineDash([]);
        text(spot.label, cx, spot.y - 18, 18, PALETTE.text, 'center');
      }
    }
  }

  function drawItemIcon(item, x, y, size) {
    context.save();
    context.translate(x, y);
    const s = size / 64;
    context.scale(s, s);
    switch (item) {
      case 'jar': {
        context.strokeStyle = '#dfe9dc';
        context.lineWidth = 3;
        roundRect(context, -14, -18, 28, 36, 6);
        context.stroke();
        context.fillStyle = 'rgba(190, 235, 210, 0.25)';
        context.fill();
        context.fillStyle = '#c9a227';
        context.fillRect(-14, -22, 28, 6);
        break;
      }
      case 'jarLight': {
        context.strokeStyle = '#dfe9dc';
        context.lineWidth = 3;
        roundRect(context, -14, -18, 28, 36, 6);
        context.stroke();
        context.fillStyle = 'rgba(255, 240, 150, 0.75)';
        context.fill();
        context.fillStyle = '#fff3a0';
        for (const [dx, dy] of [[-6, -8], [5, 2], [-2, 10]]) {
          ellipse(context, dx, dy, 3, 3);
          context.fill();
        }
        break;
      }
      case 'can':
      case 'canFull': {
        context.fillStyle = item === 'canFull' ? '#7fc79b' : '#5a6b7a';
        roundRect(context, -16, -10, 32, 28, 6);
        context.fill();
        context.strokeStyle = '#42505e';
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(14, -4);
        context.quadraticCurveTo(28, -6, 26, 8);
        context.stroke();
        context.beginPath();
        context.moveTo(-16, 0);
        context.quadraticCurveTo(-28, -4, -26, -14);
        context.stroke();
        if (item === 'canFull') {
          context.fillStyle = '#9fd8ff';
          ellipse(context, 0, -12, 8, 3);
          context.fill();
        }
        break;
      }
      case 'crank': {
        context.strokeStyle = PALETTE.brass;
        context.lineWidth = 6;
        context.beginPath();
        context.arc(0, 0, 12, 0, TAU);
        context.stroke();
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(20, -10);
        context.lineTo(20, 6);
        context.stroke();
        break;
      }
      case 'honey': {
        context.fillStyle = PALETTE.honey;
        ellipse(context, 0, 4, 18, 14);
        context.fill();
        context.fillStyle = '#c97e10';
        for (const dx of [-9, 0, 9]) {
          ellipse(context, dx, 0, 4, 4);
          context.fill();
        }
        break;
      }
      case 'key': {
        context.strokeStyle = PALETTE.brass;
        context.lineWidth = 6;
        context.beginPath();
        context.arc(-6, 0, 10, 0, TAU);
        context.stroke();
        context.beginPath();
        context.moveTo(4, 0);
        context.lineTo(24, 0);
        context.moveTo(18, 0);
        context.lineTo(18, 9);
        context.moveTo(24, 0);
        context.lineTo(24, 9);
        context.stroke();
        break;
      }
      default:
        break;
    }
    context.restore();
  }

  function drawInventory(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, FIELD.barY, FIELD.width, FIELD.height - FIELD.barY);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, FIELD.barY, FIELD.width, 2);
    text('Satchel', 20, FIELD.barY + 30, 18, PALETTE.muted, 'left');
    const slotSize = 56;
    const gap = 10;
    state.inventory.forEach((item, index) => {
      const x = 110 + index * (slotSize + gap);
      const y = FIELD.barY + 8;
      context.fillStyle = state.selected === item ? 'rgba(242, 201, 76, 0.35)' : 'rgba(255,255,255,0.08)';
      roundRect(context, x, y, slotSize, slotSize, 8);
      context.fill();
      context.strokeStyle = state.selected === item ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      context.lineWidth = state.selected === item ? 3 : 1;
      roundRect(context, x, y, slotSize, slotSize, 8);
      context.stroke();
      drawItemIcon(item, x + slotSize / 2, y + slotSize / 2, 44);
      const label = ITEMS[item]?.label ?? item;
      text(label, x + slotSize / 2, FIELD.barY + 68, 11, state.selected === item ? PALETTE.gold : PALETTE.muted, 'center');
    });
    const hint = state.selected !== null
      ? `Holding the ${ITEMS[state.selected]?.name ?? state.selected} — click something to use it, or click it again to put it away.`
      : 'Click the ground to walk. Click a sparkling thing to use it. Click an item, then a thing, to use the item there.';
    text(hint, FIELD.width - 20, FIELD.barY + 30, 15, PALETTE.muted, 'right');
  }

  function drawDialogue(state) {
    if (state.dialogue === null) return;
    const line = state.dialogue.lines[state.dialogue.index];
    // High on the glass, above the actors, so the speaker stays visible behind the words.
    const boxX = 140;
    const boxY = 64;
    const boxWidth = FIELD.width - 280;
    const lines = wrapLines(line, boxWidth - 60, 24, true);
    const boxHeight = 60 + lines.length * 32;
    context.fillStyle = 'rgba(18, 41, 28, 0.96)';
    roundRect(context, boxX, boxY, boxWidth, boxHeight, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(context, boxX, boxY, boxWidth, boxHeight, 14);
    context.stroke();
    lines.forEach((wrapped, index) => {
      text(wrapped, boxX + 30, boxY + 46 + index * 32, 24, PALETTE.text, 'left', true);
    });
    text('click to continue', boxX + boxWidth - 24, boxY + boxHeight - 14, 14, PALETTE.muted, 'right');
  }

  function drawMessage(state) {
    if (state.message === '') return;
    const lines = wrapLines(state.message, FIELD.width - 120, 20, true);
    const boxHeight = 16 + lines.length * 26;
    context.fillStyle = 'rgba(13, 26, 18, 0.85)';
    roundRect(context, 60, FIELD.barY - boxHeight - 16, FIELD.width - 120, boxHeight, 10);
    context.fill();
    lines.forEach((line, index) => {
      text(line, FIELD.width / 2, FIELD.barY - boxHeight + 10 + index * 26, 20, PALETTE.text, 'center', true);
    });
  }

  function drawClock(state) {
    const minutes = Math.ceil(state.minutesLeft);
    text(`${minutes} min to sunrise`, FIELD.width - 24, 44, 22, PALETTE.text, 'right', true);
  }

  function drawEnd(state, time) {
    // Sunrise: the whole frame warms, rays pour from the open dome, the bloom stands open.
    const rays = context.createLinearGradient(0, 0, 0, FIELD.height);
    rays.addColorStop(0, '#ffe9a8');
    rays.addColorStop(0.6, '#f7c873');
    rays.addColorStop(1, '#3f9e57');
    context.fillStyle = rays;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.save();
    context.translate(640, 130);
    context.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let index = 0; index < 12; index += 1) {
      const angle = (index * TAU) / 12 + time * 0.05;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(Math.cos(angle - 0.08) * 560, Math.sin(angle - 0.08) * 560);
      context.lineTo(Math.cos(angle + 0.08) * 560, Math.sin(angle + 0.08) * 560);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#fff3c4';
    ellipse(context, 0, 0, 70, 70);
    context.fill();
    context.restore();
    drawFloor();
    drawBloom(state, time);
    drawPim(state, time);
    // Pim stands beside the bloom, looking up.
    context.fillStyle = 'rgba(18, 41, 28, 0.92)';
    roundRect(context, 240, 180, 800, 210, 16);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    roundRect(context, 240, 180, 800, 210, 16);
    context.stroke();
    text('The Heart Bloom wakes', 640, 250, 46, PALETTE.text, 'center', true);
    text('Watered, sunlit, and right on time — one minute before sunrise.', 640, 300, 24, PALETTE.muted, 'center', true);
    text('Pim did it. The conservatory will sing all summer.', 640, 340, 24, PALETTE.muted, 'center', true);
    text('Click to play again', 640, 372, 20, PALETTE.gold, 'center');
  }

  function drawTitle(state, time) {
    drawGreenhouse(state, time);
    drawPim(state, time);
    context.fillStyle = 'rgba(13, 26, 18, 0.82)';
    context.fillRect(0, 150, FIELD.width, 240);
    text('The Clockwork Conservatory', 640, 230, 56, PALETTE.text, 'center', true);
    text('A point-and-click adventure — help Pim wake the Heart Bloom before sunrise.', 640, 280, 24, PALETTE.muted, 'center', true);
    text('Click anywhere to begin', 640, 350, 22, PALETTE.gold, 'center');
  }

  /** Paint one frame: the scene, the actors, the markers, then the HUD and panels. */
  function draw(state, screen, hoverId) {
    const time = state.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, time);
      return;
    }
    if (screen === SCREEN_END) {
      drawEnd(state, time);
      drawInventory(state);
      return;
    }
    if (state.scene === SCENE_GREENHOUSE) drawGreenhouse(state, time);
    else if (state.scene === SCENE_SHED) drawShed(state, time);
    else if (state.scene === SCENE_CANOPY) drawCanopy(state, time);
    drawPim(state, time);
    drawHotspotMarkers(state, time, hoverId);
    drawClock(state);
    drawMessage(state);
    drawDialogue(state);
    drawInventory(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
