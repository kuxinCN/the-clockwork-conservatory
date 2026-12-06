// The screenshot scenes behind ?shot=start|play|end. Each one sets the world to a fixed state
// through the same public actions a player uses (walk, use, enter), then freezes the clock, so
// the frame is what a real game really looks like and the same seed always gives the same frame.
//
//   start: the greenhouse at the opening — Pim beside Moss, Moss mid-sentence, satchel holding
//          the empty jar and the empty watering can.
//   play:  mid-puzzle in the canopy — the shed lit, the crank on the pump, the can full, the
//          honeycomb in the satchel, the bees still guarding the brass key.
//   end:   the sunrise ending — the bloom watered, the dome open, the sun up.

import { STEP } from './config.js';
import { SCENE_CANOPY, SCENE_GREENHOUSE } from './world.js';
import { SCREEN_END, SCREEN_PLAY } from './render.js';

/** The frozen clock each shot renders with: no animation drift between two paints. */
const SHOT_TIME = 1.25;

/** Step the world until Pim finishes walking (or a step cap, so a bug cannot hang the shot). */
function settle(world, maxSteps) {
  for (let index = 0; index < (maxSteps ?? 6000); index += 1) {
    world.step(STEP);
    if (world.state.pim.targetX === null && world.state.pending === null) return;
  }
}

/** Walk to a hotspot and use it, waiting until the walk finishes. */
function goUse(world, id) {
  world.clickHotspot(id);
  settle(world);
}

/** Put Pim somewhere without walking, for a composed frame. */
function place(world, x) {
  world.state.pim.x = x;
  world.state.pim.targetX = null;
  world.state.pim.walking = false;
  world.state.pending = null;
}

function freeze(world) {
  world.state.elapsed = SHOT_TIME;
  world.state.minutesLeft = 60 - SHOT_TIME / 60;
  world.state.messageTimer = 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Link 1: catch the fireflies; entering the shed with the jar lights it.
    goUse(world, 'fireflies');
    world.enterScene('shed');
    // Link 2: take the crank, fit it to the pump, fill the can.
    goUse(world, 'crank');
    world.enterScene(SCENE_GREENHOUSE);
    goUse(world, 'pump');
    goUse(world, 'pump');
    // Link 3, half done: take the honeycomb from the hive, but do not feed the bees yet.
    world.enterScene(SCENE_CANOPY);
    goUse(world, 'hive');
    place(world, 480);
    world.state.message = 'The bees guard a brass key. They look hungry for honey.';
    world.state.messageTimer = 0;
    freeze(world);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The whole chain, played through the same actions, then the sunrise frame.
    goUse(world, 'fireflies');
    world.enterScene('shed');
    goUse(world, 'crank');
    world.enterScene(SCENE_GREENHOUSE);
    goUse(world, 'pump');
    goUse(world, 'pump');
    goUse(world, 'bloom');
    world.enterScene(SCENE_CANOPY);
    goUse(world, 'hive');
    goUse(world, 'bees');
    goUse(world, 'winch');
    place(world, 760);
    world.state.scene = SCENE_GREENHOUSE;
    world.state.message = '';
    world.state.messageTimer = 0;
    freeze(world);
    return { screen: SCREEN_END };
  }
  // start: the opening frame, played (not the title screen) so the dialogue and satchel show.
  place(world, 820);
  world.state.pim.facing = 1;
  world.state.dialogue = {
    lines: [
      'Moss: Sixty-one dawns I have watched this glasshouse, little gardener.',
      'Moss: The Heart Bloom must drink before the sun climbs over the dome.',
      'Moss: First, light. The fireflies dance by the west ferns — catch them in your jar.',
      'Moss: Then the pump, the bees, the winch. One thing at a time. Go on.',
    ],
    index: 0,
  };
  world.state.message = '';
  world.state.messageTimer = 0;
  freeze(world);
  return { screen: SCREEN_PLAY };
}
