// Boot and the one loop: clicks are routed every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between three screens: title, play and the sunrise ending.
//
// ?seed=N fixes the fireflies, petals and sparkles. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. ?test=1 plays the whole solution through the real actions and writes the verdict
// (TEST PASS or TEST FAIL, naming the broken link) into the page title.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_PICKUP, EVENT_TALK, EVENT_USE, EVENT_WIN } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { runSelfTestAndTitle } from './selftest.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const test = params.get('test') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runTest() {
  const failures = runSelfTestAndTitle(world);
  const screen = world.state.flags.won ? SCREEN_END : SCREEN_PLAY;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
  if (failures.length > 0) status.textContent = `Self-test failed: ${failures.join('; ')}`;
  else status.textContent = 'Self-test passed. The Heart Bloom wakes before sunrise.';
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each event.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. One hour until sunrise.');
  }

  function endGame() {
    screen = SCREEN_END;
    const minutesUsed = 60 - world.state.minutesLeft;
    if (best === 0 || minutesUsed < best) {
      best = minutesUsed;
      saveBest(best);
    }
    announce(`The Heart Bloom wakes. Finished with ${Math.ceil(world.state.minutesLeft)} minutes to spare.`);
  }

  function handleClick() {
    const point = input.takeClick();
    if (point === null) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      audio.click();
      startGame();
      return;
    }
    if (screen === SCREEN_END) {
      audio.click();
      startGame();
      return;
    }
    const events = input.routeClick(world.state, point);
    if (events & EVENT_PICKUP) audio.pickup();
    else if (events & EVENT_USE) audio.pour();
    else if (events & EVENT_TALK) audio.talk();
    else if (events & EVENT_WIN) audio.chime();
    else audio.click();
    if (events & EVENT_WIN) endGame();
    else if (world.state.flags.won) endGame();
  }

  function step() {
    const events = world.step(STEP);
    if (events & EVENT_PICKUP) audio.pickup();
    else if (events & EVENT_USE) audio.pour();
    else if (events & EVENT_TALK) audio.talk();
    else if (events & EVENT_WIN) audio.chime();
    if (events & EVENT_WIN) endGame();
    else if (world.state.flags.won) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    handleClick();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title and ending screens still animate (fireflies, sun rays), so their clock runs too.
      world.state.elapsed += dt;
    }
    renderer.draw(world.state, screen, input.hoverHotspot(world.state));
  }

  // Leaving the tab stops the clock rather than letting the hour run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = performance.now();
  });

  announce('The Clockwork Conservatory. Click anywhere to begin.');
  requestAnimationFrame(frame);
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

if (shot) runShot(shot);
else if (test) runTest();
else runGame();
