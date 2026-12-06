// main.js — The Clockwork Conservatory: a complete point & click adventure.
// Engine (walk-to-point, dialogue queue, inventory, item use), the story data for
// three scenes, four chained puzzles, an NPC who gives progress-aware hints,
// generated sound effects, deterministic screenshot setups (?shot=) and a
// self-test that plays the whole game (?test=1).
'use strict';

import { drawScene, drawItemIcon, W, H, PLAY_H } from './render.js';

// ---------------------------------------------------------------- utilities
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const TEST = params.get('test') === '1';
const rng = mulberry32(Number(params.get('seed') ?? 1) * 1000 + 7);

// ------------------------------------------------------------------- audio
let actx = null;
function tone(freq, t0, dur, type = 'sine', gain = 0.05) {
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, actx.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t0 + dur);
    o.connect(g).connect(actx.destination);
    o.start(actx.currentTime + t0); o.stop(actx.currentTime + t0 + dur);
  } catch { /* sound is a garnish, never a blocker */ }
}
const sfx = {
  click: () => tone(660, 0, 0.07, 'triangle', 0.04),
  pickup: () => { tone(523, 0, 0.1, 'triangle'); tone(784, 0.08, 0.14, 'triangle'); },
  use: () => tone(392, 0, 0.1, 'triangle', 0.045),
  good: () => { tone(523, 0, 0.12); tone(659, 0.09, 0.12); tone(784, 0.18, 0.22); },
  bloom: () => { tone(392, 0, 0.5, 'sine', 0.05); tone(523, 0.12, 0.5, 'sine', 0.05); tone(659, 0.24, 0.6, 'sine', 0.05); tone(784, 0.36, 0.8, 'sine', 0.045); },
};

// -------------------------------------------------------------------- items
export const ITEMS = {
  jar_empty: 'Empty Jar',
  jar_fireflies: 'Jar of Fireflies',
  crank: 'Brass Crank',
  honeycomb: 'Honeycomb',
  key: 'Brass Key',
  can_empty: 'Watering Can',
  can_full: 'Full Watering Can',
};

// ---------------------------------------------------------------- game state
const G = {
  scene: 'greenhouse',
  t: 0,
  inventory: [],
  selected: null,
  flags: {},
  dialogue: null,
  queue: [],
  hover: null,
  title: !SHOT && !TEST,
  ended: false,
  bloomOpen: 0,
  sparkles: [],
  stats: { clicks: 0, seconds: 0 },
  startedAt: performance.now(),
  pim: { x: 300, y: 540, face: 1, walking: false, phase: 0, tx: 300, ty: 540, after: null },
  motes: Array.from({ length: 7 }, () => ({ x: rng(), y: rng(), p: rng() * 6.28 })),
  bees: Array.from({ length: 6 }, () => ({ p: rng() * 6.28, s: rng() * 0.7 })),
  has(id) { return this.inventory.includes(id); },
  say(who, text) { this.queue.push({ who, text }); if (!this.dialogue) this.nextLine(); },
  nextLine() { this.dialogue = this.queue.shift() ?? null; if (!this.dialogue) checkEnd(); },
  give(id) { if (!this.has(id)) this.inventory.push(id); },
  lose(id) { this.inventory = this.inventory.filter((i) => i !== id); if (this.selected === id) this.selected = null; },
  swap(a, b) { const i = this.inventory.indexOf(a); if (i >= 0) this.inventory[i] = b; if (this.selected === a) this.selected = b; },
  spark(x, y) { this.sparkles.push({ x, y, age: 0 }); },
  verbText() {
    if (this.dialogue || this.title || this.ended) return '';
    if (this.selected) return this.hover ? `Use ${ITEMS[this.selected]} on ${this.hover.label}` : `${ITEMS[this.selected]} — click somewhere to use it, or click it again to put it away`;
    return this.hover ? this.hover.label : '';
  },
  sceneName() { return { greenhouse: 'The Greenhouse', shed: 'The Potting Shed', canopy: 'The Canopy' }[this.scene]; },
  hintLine() {
    const f = this.flags;
    if (this.scene === 'shed' && !this.has('jar_fireflies')) return 'It is very dark in here. Something small and glowing would help.';
    if (!f.jarTaken) return 'Dawn is coming. The glass shelf holds an empty jar; the bench, a watering can.';
    if (!this.has('jar_fireflies') && !f.shedDone) return 'Fireflies drift by the hanging vines. An empty jar might persuade a few.';
    if (!f.crankTaken) return 'The potting shed keeps the tools. It is not dark any more — have a look around.';
    if (!f.pumpFixed) return 'The pump by the Bloom is missing its crank.';
    if (!f.watered && !this.has('can_full')) return 'The pump sings again. Fill the watering can at its spout.';
    if (!f.beesFed) return 'Up the ladder, bees guard something shiny. Moss mentioned a trade…';
    if (!f.keyTaken) return 'The bees are busy with the honeycomb. The shiny thing is free for the taking.';
    if (!this.flags.domeOpen) return 'The Brass Key fits the dome winch on the canopy.';
    if (!f.watered) return 'The dome is open. The Bloom still needs its drink.';
    return 'Water and sunlight. Watch.';
  },
};

// ------------------------------------------------------------------ dialogue
function mossLine() {
  const f = G.flags;
  if (!f.metMoss) {
    f.metMoss = true;
    return 'Ah. Pim. Sixty-one dawns I have watched this garden, and the Bloom has never once been late. Do not let today be the first.';
  }
  if (!G.has('jar_fireflies') && !f.crankTaken) return 'The shed is dark as a pocket. Fireflies by the vines love an empty jar — carry a little light with you.';
  if (!f.crankTaken) return 'You have your light. The shed keeps a crank on its bench, and something sweet in the crate. Mind the poster; the old keeper wrote true.';
  if (!f.pumpFixed) return 'A pump without a crank is a song without a singer. Fit it, little keeper.';
  if (!f.watered && !G.has('can_full')) return 'The pump sings again. Give the can a drink at the spout, then give the Bloom one.';
  if (!f.beesFed) return 'Bees up top guard something shiny in their hive. Bees are fair traders: something sweet for something shiny.';
  if (!f.keyTaken) return 'The trade is made and the bees are busy. Take the shiny thing before they finish lunch.';
  if (!f.domeOpen) return 'A brass key, a dome winch. Even I can do that sum, and I am a tortoise.';
  if (!f.watered) return 'The dome drinks the sun. Now the Bloom wants its water.';
  return 'Both gifts given. Stand back and watch, little keeper.';
}

function checkEnd() {
  const f = G.flags;
  if (f.watered && f.domeOpen && !f.endSeq && !G.dialogue && G.queue.length === 0) {
    f.endSeq = true;
    G.say('', 'The petals stir. Once, twice — then the Heart Bloom opens like a slow sunrise, and the whole conservatory breathes out.');
    G.say('Pim', 'We did it. Water, sunlight, and one very patient flower.');
    G.say('Moss', 'Sixty-two dawns, now. I shall tell the seedlings you were adequate.');
    sfx.bloom();
    setTimeout(() => { if (G.flags.watered && G.flags.domeOpen) G.ended = true; }, SHOT ? 60 : 2600);
  }
}

// ----------------------------------------------------------------- hotspots
// act: plain click. use: with the selected item. Both run after Pim walks over.
const HS = (o) => o;
const hotspots = [
  // ---------------------------------------------------------- greenhouse
  HS({ id: 'jar', scene: 'greenhouse', x: 320, y: 246, w: 66, h: 66, wx: 356, wy: 532, label: 'Empty Jar',
    visible: () => !G.flags.jarTaken,
    act() { G.flags.jarTaken = true; G.give('jar_empty'); sfx.pickup(); G.spark(353, 270);
      G.say('Pim', 'An empty jar. Every great adventure starts with an empty jar and unreasonable optimism.'); } }),
  HS({ id: 'can', scene: 'greenhouse', x: 184, y: 390, w: 70, h: 64, wx: 232, wy: 536, label: 'Watering Can',
    visible: () => !G.flags.canTaken,
    act() { G.flags.canTaken = true; G.give('can_empty'); sfx.pickup(); G.spark(219, 412);
      G.say('Pim', 'The watering can. Bone dry, like everything else this morning.'); } }),
  HS({ id: 'fireflies', scene: 'greenhouse', x: 418, y: 176, w: 244, h: 136, wx: 520, wy: 532, label: 'Fireflies',
    act() { G.say('Pim', G.has('jar_empty') ? 'They dodge my dome like tiny comets. If only I had the jar ready…' : 'Fireflies. Living lanterns with commitment issues — they will never stay in my hands.'); },
    use(item) {
      if (item === 'jar_empty') { G.swap('jar_empty', 'jar_fireflies'); sfx.good(); G.spark(530, 240);
        G.say('Pim', 'Got them! A jar of fireflies — one portable sunrise, lightly shaken.'); return true; }
      return false;
    } }),
  HS({ id: 'bloom', scene: 'greenhouse', x: 554, y: 292, w: 172, h: 196, wx: 596, wy: 546, label: 'The Heart Bloom',
    act() { const f = G.flags;
      if (f.watered && f.domeOpen) G.say('Pim', 'Open at last. Worth every step.');
      else if (f.watered) G.say('Pim', 'Watered and waiting. It leans toward the glass like it is listening for the sun.');
      else if (f.domeOpen) G.say('Pim', 'Sunlight, but no water. Its leaves curl like a held breath.');
      else G.say('Pim', 'The Heart Bloom. If it does not drink and bask before sunrise, the whole garden sleeps forever. No pressure, then.'); },
    use(item) {
      if (item === 'can_full') { G.swap('can_full', 'can_empty'); G.flags.watered = true; sfx.good(); G.spark(640, 330);
        G.say('Pim', 'Drink up. One full can, poured slow, the way the old keeper taught me.');
        if (!G.flags.domeOpen) G.say('Pim', 'Now it needs the sun. The dome, the winch, the key I do not have yet. Working on it.');
        return true; }
      if (item === 'can_empty') { G.say('Pim', 'An empty can impresses no one, least of all a thirsty flower. The pump, once it has a crank, will fix that.'); return true; }
      return false;
    } }),
  HS({ id: 'pump', scene: 'greenhouse', x: 916, y: 380, w: 148, h: 130, wx: 900, wy: 542, label: 'Old Pump',
    act() { const f = G.flags;
      if (!f.pumpFixed) G.say('Pim', 'The pump that feeds the Bloom. Its crank is gone — just a bare socket, spinning nothing since Tuesday.');
      else if (G.has('can_empty')) G.say('Pim', 'The pump is whole again. Hold the can under the spout — click the can, then the pump.');
      else G.say('Pim', 'The pump hums a low, contented note. Somewhere, pipes are gossiping.'); },
    use(item) {
      if (item === 'crank') { G.lose('crank'); G.flags.pumpFixed = true; sfx.good(); G.spark(955, 416);
        G.say('Pim', 'The crank fits like it never left. Somewhere below, water just woke up.'); return true; }
      if (item === 'can_empty') {
        if (!G.flags.pumpFixed) { G.say('Pim', 'I hold the can under a dead pump. We stare at each other. Nothing improves. It needs its crank first.'); return true; }
        G.swap('can_empty', 'can_full'); sfx.good(); G.spark(1035, 470);
        G.say('Pim', 'Full to the brim. Careful now — precious cargo.'); return true; }
      if (item === 'can_full') { G.say('Pim', 'Already full. I am a robot of many talents; carrying two waters is not one.'); return true; }
      return false;
    } }),
  HS({ id: 'moss', scene: 'greenhouse', x: 102, y: 474, w: 156, h: 82, wx: 302, wy: 552, label: 'Moss, the Tortoise',
    act() { G.say('Moss', mossLine()); } }),
  HS({ id: 'ladder', scene: 'greenhouse', x: 50, y: 148, w: 156, h: 330, wx: 116, wy: 528, label: 'Ladder to the Canopy',
    act() { goScene('canopy', 1180, 540); G.say('Pim', 'Up we go. The canopy — where the dome winch lives, and the bees hold court.'); } }),
  HS({ id: 'door_shed', scene: 'greenhouse', x: 1178, y: 260, w: 102, h: 248, wx: 1212, wy: 530, label: 'Potting Shed',
    act() { goScene('shed', 130, 535); if (!G.has('jar_fireflies')) G.say('Pim', 'The potting shed. I can hear the tools judging me in the dark.'); } }),
  // ---------------------------------------------------------------- shed
  HS({ id: 'exit_shed', scene: 'shed', x: 26, y: 260, w: 114, h: 248, wx: 100, wy: 532, label: 'Back to the Greenhouse',
    act() { goScene('greenhouse', 1150, 535); } }),
  HS({ id: 'poster', scene: 'shed', x: 208, y: 192, w: 234, h: 166, wx: 332, wy: 546, label: 'The Keeper’s Notes',
    act() { if (!G.has('jar_fireflies')) return darkLine();
      G.say('', 'THE KEEPER’S NOTES: 1. A pump needs its crank. 2. Bees trade sweet for shiny. 3. The Bloom drinks first, then basks — either order works.'); } }),
  HS({ id: 'crank', scene: 'shed', x: 558, y: 336, w: 76, h: 70, wx: 592, wy: 546, label: 'Brass Crank',
    visible: () => !G.flags.crankTaken,
    act() { if (!G.has('jar_fireflies')) return darkLine();
      G.flags.crankTaken = true; G.flags.shedDone = true; G.give('crank'); sfx.pickup(); G.spark(596, 360);
      G.say('Pim', 'The missing crank, right where a crank would retire. The pump is about to have opinions again.'); } }),
  HS({ id: 'crate', scene: 'shed', x: 844, y: 364, w: 168, h: 152, wx: 906, wy: 550, label: 'Crate of Honeycomb',
    act() { if (!G.has('jar_fireflies')) return darkLine();
      if (G.flags.honeyTaken) { G.say('Pim', 'Empty crate. The bees’ lunch has been outsourced.'); return; }
      G.flags.honeyTaken = true; G.give('honeycomb'); sfx.pickup(); G.spark(927, 396);
      G.say('Pim', 'Honeycomb, still fragrant. Currency, in bee country.'); },
    use(item) { if (!G.has('jar_fireflies')) { darkLine(); return true; } return false; } }),
  // -------------------------------------------------------------- canopy
  HS({ id: 'down', scene: 'canopy', x: 1142, y: 412, w: 118, h: 84, wx: 1192, wy: 546, label: 'Down to the Greenhouse',
    act() { goScene('greenhouse', 150, 535); } }),
  HS({ id: 'hive', scene: 'canopy', x: 804, y: 144, w: 168, h: 154, wx: 878, wy: 532, label: 'Beehive',
    act() { const f = G.flags;
      if (f.beesFed) G.say('Pim', 'The bees are face-down in honeycomb, union-mandated lunch break in progress.');
      else G.say('Pim', 'A beehive, and inside it — is that a brass key glinting? The bees circle it like tiny, stripy security. I should not just grab it.'); },
    use(item) {
      if (item === 'honeycomb') { G.lose('honeycomb'); G.flags.beesFed = true; sfx.good(); G.spark(1085, 420);
        G.say('Pim', 'A fair trade, per the Keeper’s Notes: something sweet…');
        G.say('', 'The swarm relocates to the honeycomb in a humming cloud. The hive — and the key inside it — stands open.');
        return true; }
      return false;
    } }),
  HS({ id: 'key', scene: 'canopy', x: 856, y: 300, w: 68, h: 66, wx: 884, wy: 534, label: 'Brass Key',
    visible: () => G.flags.beesFed && !G.flags.keyTaken,
    act() { G.flags.keyTaken = true; G.give('key'); sfx.pickup(); G.spark(888, 330);
      G.say('Pim', 'The Brass Key. Slightly sticky. Entirely worth it.'); } }),
  HS({ id: 'winch', scene: 'canopy', x: 298, y: 302, w: 112, h: 142, wx: 368, wy: 542, label: 'Dome Winch',
    act() { const f = G.flags;
      if (f.domeOpen) G.say('Pim', 'The dome stands open, drinking the sky.');
      else G.say('Pim', 'The dome winch, padlocked since the old keeper left. One brass key would turn this frown upside down.'); },
    use(item) {
      if (item === 'key') { G.flags.domeOpen = true; sfx.good(); G.spark(352, 360);
        G.say('Pim', 'The key turns like a sunrise. Gears sigh, glass slides — the dome is open!');
        if (!G.flags.watered) G.say('Pim', 'Now the Bloom only needs its drink.');
        return true; }
      return false;
    } }),
  HS({ id: 'telescope', scene: 'canopy', x: 94, y: 378, w: 116, h: 104, wx: 188, wy: 542, label: 'Brass Telescope',
    act() { G.say('Pim', 'Through the telescope: one sleepy town, three chimneys, and a cat on a roof, supervising everything. Some things never change, dawn or no dawn.'); } }),
];
function darkLine() { G.say('Pim', 'I pat the darkness hopefully. The darkness does not pat back. I need light — fireflies, ideally in jar form.'); }
function goScene(name, px, py) { G.scene = name; G.pim.x = px; G.pim.y = py; G.pim.tx = px; G.pim.ty = py; G.pim.walking = false; G.pim.after = null; G.hover = null; }

const WRONG = {
  jar_empty: 'Pouring an empty jar on it achieves a dry kind of nothing.',
  jar_fireflies: 'The fireflies press against the glass, curious. Not helpful, but supportive.',
  crank: 'I wave the crank at it. Somewhere, a pump feels nothing at all.',
  honeycomb: 'Tempting, but that trade is reserved for bees.',
  key: 'The key turns in my hand, hopefully. Not every lock is this one, though.',
  can_empty: 'I mime watering. The garden remains unfooled.',
  can_full: 'Precious cargo. I will save this water for the one who needs it.',
};
function hotspotAt(x, y) {
  for (const h of hotspots) {
    if (h.scene !== G.scene) continue;
    if (h.visible && !h.visible()) continue;
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
function runHotspot(h) {
  const item = G.selected;
  if (item && h.use) {
    if (h.use(item)) { return; }
    G.say('Pim', WRONG[item] ?? 'That does not go there.'); sfx.use(); return;
  }
  if (item && !h.use) { G.say('Pim', WRONG[item] ?? 'That does not go there.'); return; }
  h.act();
}
function walkTo(x, y, after) {
  const p = G.pim;
  p.tx = Math.max(50, Math.min(1230, x)); p.ty = Math.max(500, Math.min(560, y));
  p.after = after ?? null; p.walking = true;
  p.face = p.tx >= p.x ? 1 : -1;
}

// -------------------------------------------------------------------- input
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (e) => {
  const { x, y } = toGame(e);
  G.hover = (!G.dialogue && !G.title && !G.ended && y < PLAY_H) ? hotspotAt(x, y) : null;
  canvas.style.cursor = G.hover ? 'pointer' : 'default';
});
canvas.addEventListener('click', (e) => {
  G.stats.clicks++;
  const { x, y } = toGame(e);
  if (G.title) {
    G.title = false; sfx.click();
    G.say('', 'Dawn is an hour away. If the Heart Bloom has not drunk and basked by sunrise, the conservatory sleeps forever.');
    G.say('Pim', 'Then we had better get to work. Water, sunlight, and one very patient flower.');
    return;
  }
  if (G.ended) {
    if (x >= W / 2 - 92 && x <= W / 2 + 92 && y >= 386 && y <= 432) location.search = '';
    return;
  }
  if (G.dialogue) { sfx.click(); G.nextLine(); return; }
  // inventory slots
  if (y >= PLAY_H + 32 && y <= PLAY_H + 90) {
    const i = Math.floor((x - 872) / 66);
    if (i >= 0 && i < G.inventory.length && x - 872 - i * 66 <= 58) {
      const id = G.inventory[i];
      G.selected = G.selected === id ? null : id;
      sfx.click();
      return;
    }
  }
  if (y >= PLAY_H) return;
  const h = hotspotAt(x, y);
  if (h) { sfx.click(); walkTo(h.wx, h.wy, () => runHotspot(h)); }
  else { G.selected = null; walkTo(x, Math.max(505, y + 60), null); }
});

// ------------------------------------------------------------- shot setups
function applyShot(name) {
  const f = G.flags;
  if (name === 'start') {
    G.say('', 'Dawn is an hour away. If the Heart Bloom has not drunk and basked by sunrise, the conservatory sleeps forever.');
  } else if (name === 'play') {
    f.jarTaken = true; f.crankTaken = true; f.shedDone = true; f.metMoss = true;
    G.give('jar_fireflies'); G.give('crank');
    G.pim.x = 430; G.pim.y = 538; G.pim.tx = 430; G.pim.ty = 538;
    G.say('Moss', 'A pump without a crank is a song without a singer. Fit it, little keeper.');
    G.hover = hotspots.find((h) => h.id === 'pump');
  } else if (name === 'end') {
    f.watered = true; f.domeOpen = true; f.pumpFixed = true; f.beesFed = true; f.keyTaken = true; f.endSeq = true;
    G.bloomOpen = 1;
    G.give('key');
    G.pim.x = 505; G.pim.y = 536; G.pim.tx = 505; G.pim.ty = 536; G.pim.face = 1;
    G.say('Pim', 'It worked. The Heart Bloom is awake — and so is the whole garden.');
  }
}
if (SHOT) applyShot(SHOT);

// ---------------------------------------------------------------- self-test
if (params.get('debug') === '1') window.__game = { G, hotspots, runHotspot, goScene };
if (TEST) {
  window.__game = { G, hotspots, runHotspot, goScene };
  setTimeout(() => {
    const use = (id, item) => { G.selected = item ?? null; G.queue = []; G.dialogue = null; runHotspot(hotspots.find((h) => h.id === id)); G.queue = []; G.dialogue = null; G.selected = null; };
    const act = (id) => use(id, null);
    try {
      act('jar'); act('can');
      use('fireflies', 'jar_empty');
      goScene('shed', 130, 535); act('crank'); act('crate');
      goScene('canopy', 1180, 540); use('hive', 'honeycomb'); act('key'); use('winch', 'key');
      goScene('greenhouse', 300, 540); use('pump', 'crank'); use('pump', 'can_empty'); use('bloom', 'can_full');
      for (let i = 0; i < 6; i++) { G.queue = []; G.dialogue = null; G.nextLine(); }
      const ok = G.flags.watered && G.flags.domeOpen && G.flags.pumpFixed && G.flags.beesFed && G.bloomOpen >= 0;
      setTimeout(() => {
        document.title = (G.ended || G.flags.endSeq) && ok ? 'TEST PASS' : 'TEST FAIL';
        const d = document.createElement('div'); d.id = 'test-result';
        d.textContent = document.title + ' flags=' + JSON.stringify(G.flags);
        document.body.appendChild(d);
      }, 3200);
    } catch (err) {
      document.title = 'TEST ERROR ' + err.message;
    }
  }, 300);
}

// --------------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.t += dt;
  if (!G.title && !G.ended) G.stats.seconds = (now - G.startedAt) / 1000;
  const p = G.pim;
  if (p.walking) {
    const dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx, dy);
    const step = 300 * dt;
    p.phase += dt * 11;
    if (dist <= step) { p.x = p.tx; p.y = p.ty; p.walking = false; const a = p.after; p.after = null; if (a) a(); }
    else { p.x += (dx / dist) * step; p.y += (dy / dist) * step; p.face = dx >= 0 ? 1 : -1; }
  }
  const target = (G.flags.watered && G.flags.domeOpen) ? 1 : 0;
  if (G.bloomOpen < target) G.bloomOpen = Math.min(target, G.bloomOpen + dt * 0.25);
  for (const s of G.sparkles) s.age += dt;
  G.sparkles = G.sparkles.filter((s) => s.age < 0.9);
  drawScene(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
