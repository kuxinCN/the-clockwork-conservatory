// The self-test behind ?test=1: play the full solution through the same public actions a
// player uses, check every link of the puzzle chain, and report the result in the page title.
// It runs synchronously (the world is stepped, not animated), so the test finishes in one frame
// and the end screen is what the browser shows afterwards.

import { STEP } from './config.js';
import { SCENE_CANOPY, SCENE_GREENHOUSE, SCENE_SHED } from './world.js';

/** Step the world until Pim finishes walking (or a step cap, so a bug cannot hang the test). */
function settle(world, maxSteps) {
  for (let index = 0; index < (maxSteps ?? 6000); index += 1) {
    world.step(STEP);
    if (world.state.pim.targetX === null && world.state.pending === null) return true;
  }
  return false;
}

function check(world, label, condition, failures) {
  if (!condition) failures.push(label);
}

/**
 * Play the whole game and return the list of failed checks (empty when everything passed).
 * The checks name the link that broke, so a failure points at the puzzle step, not the test.
 */
export function runSelfTest(world) {
  const failures = [];
  world.reset();
  // NB: reset() replaces state.flags with a fresh object, so read it only after the reset.
  const flags = world.state.flags;

  // Moss must talk: four lines, then the dialogue closes.
  world.useHotspot('moss');
  check(world, 'Moss opens a dialogue', world.state.dialogue !== null && world.state.dialogue.lines.length === 4, failures);
  while (world.state.dialogue !== null) world.advanceDialogue();
  check(world, 'Moss dialogue closes', world.state.dialogue === null, failures);

  // Link 1: catch the fireflies; the jar must light the shed.
  world.clickHotspot('fireflies');
  check(world, 'walk to the fireflies', settle(world), failures);
  check(world, 'fireflies caught into the jar', flags.jarLight && world.has('jarLight'), failures);
  world.enterScene(SCENE_SHED);
  check(world, 'firefly jar lights the shed', flags.shedLit, failures);

  // Link 2: the crank, the pump, the full can.
  world.clickHotspot('crank');
  check(world, 'walk to the shelf', settle(world), failures);
  check(world, 'crank found in the lit shed', world.has('crank'), failures);
  world.enterScene(SCENE_GREENHOUSE);
  world.clickHotspot('pump');
  check(world, 'walk to the pump', settle(world), failures);
  check(world, 'crank fitted to the pump', flags.crankInstalled, failures);
  world.clickHotspot('pump');
  check(world, 'walk back to the pump', settle(world), failures);
  check(world, 'watering can filled', flags.canFull && world.has('canFull'), failures);

  // Link 4, first half: water the Heart Bloom.
  world.clickHotspot('bloom');
  check(world, 'walk to the Heart Bloom', settle(world), failures);
  check(world, 'Heart Bloom watered', flags.bloomWatered, failures);

  // Link 3: honeycomb for the brass key.
  world.enterScene(SCENE_CANOPY);
  world.clickHotspot('hive');
  check(world, 'walk to the hive', settle(world), failures);
  check(world, 'honeycomb taken', world.has('honey'), failures);
  world.clickHotspot('bees');
  check(world, 'walk to the bees', settle(world), failures);
  check(world, 'bees trade honey for the brass key', flags.hasKey && world.has('key'), failures);

  // Link 4, second half: the winch, the dome, the sunrise.
  world.clickHotspot('winch');
  check(world, 'walk to the winch', settle(world), failures);
  check(world, 'dome opened and game won', flags.domeOpen && flags.won, failures);
  return failures;
}

/** Run the test and put the verdict in the page title, where a screenshot can read it. */
export function runSelfTestAndTitle(world) {
  const failures = runSelfTest(world);
  if (failures.length === 0) {
    document.title = 'TEST PASS — The Clockwork Conservatory';
  } else {
    document.title = `TEST FAIL — ${failures.join('; ')}`;
  }
  window.__testDone = true;
  window.__testFailures = failures;
  return failures;
}
