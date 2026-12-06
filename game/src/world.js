// The game's rules and state, with no drawing and no browser in it: the three scenes, their
// hotspots, Pim's walk, the inventory (including combining and using items on hotspots), the
// dialogue with Moss, and the four-link puzzle chain that ends with the Heart Bloom in the sun.
// step() advances one fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens or audio.
//
// The chain, in order — each link's product is the next link's tool:
//   1. Empty jar + fireflies (greenhouse) -> jar of fireflies; the jar lights the potting shed.
//   2. Brass crank (found in the lit shed) + silent pump -> the pump works; fill the watering can.
//   3. Honeycomb (from the hive, canopy) + bees -> the brass key.
//   4. Full can + Heart Bloom -> watered; brass key + winch (canopy) -> the dome opens, sunrise, won.

import { FIELD, INTRO_LINE, MOSS_LINES, REACH, STEP, SUNRISE_MINUTES, WALK_SPEED } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_USE = 2;
export const EVENT_TALK = 4;
export const EVENT_WIN = 8;
export const EVENT_ERROR = 16;

export const SCENE_GREENHOUSE = 'greenhouse';
export const SCENE_SHED = 'shed';
export const SCENE_CANOPY = 'canopy';

/** A hotspot: a labelled rectangle in a scene, with where Pim stands to use it. */
function hotspot(id, scene, x, y, width, height, label, standX) {
  return { id, scene, x, y, width, height, label, standX: standX ?? x + width / 2 };
}

export const HOTSPOTS = [
  // Greenhouse
  hotspot('fireflies', SCENE_GREENHOUSE, 150, 330, 190, 130, 'Fireflies', 245),
  hotspot('moss', SCENE_GREENHOUSE, 880, 470, 150, 130, 'Moss the tortoise', 955),
  hotspot('pump', SCENE_GREENHOUSE, 1040, 380, 130, 220, 'Silent water pump', 1105),
  hotspot('bloom', SCENE_GREENHOUSE, 560, 240, 160, 360, 'Heart Bloom', 640),
  hotspot('shedDoor', SCENE_GREENHOUSE, 30, 400, 110, 200, 'Potting shed door', 85),
  hotspot('stairs', SCENE_GREENHOUSE, 1180, 380, 100, 220, 'Stairs to the canopy', 1215),
  // Potting shed
  hotspot('crank', SCENE_SHED, 640, 330, 130, 90, 'Something on the shelf', 705),
  hotspot('shedExit', SCENE_SHED, 30, 400, 110, 200, 'Back to the greenhouse', 85),
  hotspot('tools', SCENE_SHED, 900, 380, 200, 160, 'Old garden tools', 1000),
  // Canopy
  hotspot('hive', SCENE_CANOPY, 220, 190, 170, 150, 'Beehive', 305),
  hotspot('bees', SCENE_CANOPY, 560, 230, 190, 140, 'Bees guarding a key', 655),
  hotspot('winch', SCENE_CANOPY, 1000, 300, 130, 260, 'Dome winch', 1065),
  hotspot('canopyExit', SCENE_CANOPY, 30, 400, 110, 200, 'Stairs down', 85),
];

/** Where Pim stands when a scene is entered. */
const ENTRY_X = {
  [SCENE_GREENHOUSE]: 640,
  [SCENE_SHED]: 200,
  [SCENE_CANOPY]: 200,
};

export function createWorld(random) {
  // Fireflies drift around the west ferns; their home positions come from the seed so a
  // screenshot with the same seed always shows the same dance.
  const fireflies = [];
  for (let index = 0; index < 9; index += 1) {
    fireflies.push({
      x: 170 + random() * 150,
      y: 350 + random() * 100,
      phase: random() * Math.PI * 2,
      speed: 0.6 + random() * 0.9,
    });
  }
  // Petals drifting down in the canopy, also seeded.
  const petals = [];
  for (let index = 0; index < 7; index += 1) {
    petals.push({ x: 150 + random() * 980, y: random() * 400, phase: random() * Math.PI * 2, speed: 12 + random() * 18 });
  }

  const state = {
    scene: SCENE_GREENHOUSE,
    pim: { x: 420, y: FIELD.groundY, targetX: null, facing: 1, walking: false },
    inventory: ['jar', 'can'],
    selected: null,
    flags: {
      jarLight: false,
      shedLit: false,
      crankFound: false,
      crankInstalled: false,
      canFull: false,
      honeyTaken: false,
      beesFed: false,
      hasKey: false,
      bloomWatered: false,
      domeOpen: false,
      won: false,
    },
    dialogue: null,
    message: INTRO_LINE,
    messageTimer: 6,
    elapsed: 0,
    minutesLeft: SUNRISE_MINUTES,
    fireflies,
    petals,
    /** The action Pim is walking toward; runs when he arrives. */
    pending: null,
  };

  function reset() {
    state.scene = SCENE_GREENHOUSE;
    state.pim.x = 420;
    state.pim.targetX = null;
    state.pim.facing = 1;
    state.pim.walking = false;
    state.inventory = ['jar', 'can'];
    state.selected = null;
    state.flags = {
      jarLight: false,
      shedLit: false,
      crankFound: false,
      crankInstalled: false,
      canFull: false,
      honeyTaken: false,
      beesFed: false,
      hasKey: false,
      bloomWatered: false,
      domeOpen: false,
      won: false,
    };
    state.dialogue = null;
    state.message = INTRO_LINE;
    state.messageTimer = 6;
    state.elapsed = 0;
    state.minutesLeft = SUNRISE_MINUTES;
    state.pending = null;
  }

  function say(message, seconds) {
    state.message = message;
    state.messageTimer = seconds ?? 4;
  }

  function has(item) {
    return state.inventory.includes(item);
  }

  function take(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function remove(item) {
    const index = state.inventory.indexOf(item);
    if (index !== -1) state.inventory.splice(index, 1);
  }

  function replace(oldItem, newItem) {
    remove(oldItem);
    take(newItem);
  }

  function openDialogue(lines) {
    state.dialogue = { lines, index: 0 };
  }

  /** Advance the dialogue one line; returns true while it is still open. */
  function advanceDialogue() {
    if (state.dialogue === null) return false;
    state.dialogue.index += 1;
    if (state.dialogue.index >= state.dialogue.lines.length) state.dialogue = null;
    return state.dialogue !== null;
  }

  function enterScene(scene) {
    state.scene = scene;
    state.pim.x = ENTRY_X[scene];
    state.pim.targetX = null;
    state.pim.walking = false;
    state.pending = null;
    state.selected = null;
    if (scene === SCENE_SHED) {
      // The firefly jar is the shed's lamp: carrying it in lights the room on entry.
      if (has('jarLight')) state.flags.shedLit = true;
      if (!state.flags.shedLit) {
        say('It is pitch dark in here. I need light.', 4);
      } else {
        say('The fireflies light the shed. Now I can see the shelves.', 4);
      }
    } else if (scene === SCENE_CANOPY) {
      say('Up on the glass roof. The hive hums, and the winch waits.', 4);
    }
  }

  /** The hotspot logic itself, run once Pim is standing close enough. */
  function useHotspot(id) {
    const flags = state.flags;
    switch (id) {
      case 'fireflies': {
        if (flags.jarLight) {
          say('The jar already glows. The fireflies can rest now.', 3);
          return EVENT_ERROR;
        }
        if (state.selected === 'jar' || has('jar')) {
          replace('jar', 'jarLight');
          flags.jarLight = true;
          state.selected = null;
          say('Caught! A jar full of light. This will light the dark shed.', 4);
          return EVENT_PICKUP;
        }
        say('Fireflies! I need something to catch them in.', 3);
        return EVENT_ERROR;
      }
      case 'moss': {
        openDialogue(MOSS_LINES);
        return EVENT_TALK;
      }
      case 'pump': {
        if (!flags.crankInstalled) {
          if (state.selected === 'crank' || has('crank')) {
            remove('crank');
            flags.crankInstalled = true;
            flags.crankFound = true;
            state.selected = null;
            say('The crank fits! The pump groans, then turns. Water at last.', 4);
            return EVENT_USE;
          }
          say('The pump is silent. Its crank is missing — lost somewhere in the shed.', 4);
          return EVENT_ERROR;
        }
        if (state.selected === 'can' || has('can')) {
          replace('can', 'canFull');
          flags.canFull = true;
          state.selected = null;
          say('Glug glug... the watering can is full.', 3);
          return EVENT_USE;
        }
        if (has('canFull')) {
          say('The can is already full. The Heart Bloom is waiting.', 3);
          return EVENT_ERROR;
        }
        say('The pump works now. I need the watering can to carry the water.', 3);
        return EVENT_ERROR;
      }
      case 'bloom': {
        if (flags.bloomWatered) {
          say('The Heart Bloom drank deeply. Now it needs the sun.', 3);
          return EVENT_ERROR;
        }
        if (state.selected === 'canFull' || has('canFull')) {
          replace('canFull', 'can');
          flags.bloomWatered = true;
          flags.canFull = false;
          state.selected = null;
          say('Water soaks into the soil. The Heart Bloom stirs... but the dome is still shut.', 4);
          return EVENT_USE;
        }
        say('The Heart Bloom is thirsty. Its petals are folded tight.', 3);
        return EVENT_ERROR;
      }
      case 'shedDoor': {
        enterScene(SCENE_SHED);
        return EVENT_USE;
      }
      case 'stairs': {
        enterScene(SCENE_CANOPY);
        return EVENT_USE;
      }
      case 'shedExit': {
        enterScene(SCENE_GREENHOUSE);
        return EVENT_USE;
      }
      case 'canopyExit': {
        enterScene(SCENE_GREENHOUSE);
        return EVENT_USE;
      }
      case 'crank': {
        if (!flags.shedLit) {
          say('Too dark to see anything. Something glints on a shelf...', 3);
          return EVENT_ERROR;
        }
        if (flags.crankFound) {
          say('The shelf is empty now. The crank is where it belongs — on the pump.', 3);
          return EVENT_ERROR;
        }
        take('crank');
        flags.crankFound = true;
        say('There it is — the lost brass crank!', 3);
        return EVENT_PICKUP;
      }
      case 'tools': {
        if (!flags.shedLit) {
          say('It is too dark to see the tools.', 3);
          return EVENT_ERROR;
        }
        say('Old trowels and twine. Nothing the pump needs.', 3);
        return EVENT_ERROR;
      }
      case 'hive': {
        if (flags.honeyTaken) {
          say('The hive is quiet now. The bees are waiting for their share.', 3);
          return EVENT_ERROR;
        }
        take('honey');
        flags.honeyTaken = true;
        say('A fat honeycomb, warm and dripping. The bees are watching me...', 4);
        return EVENT_PICKUP;
      }
      case 'bees': {
        if (flags.beesFed) {
          say('The bees hum contentedly around their honey.', 3);
          return EVENT_ERROR;
        }
        if (state.selected === 'honey' || has('honey')) {
          remove('honey');
          flags.beesFed = true;
          flags.hasKey = true;
          take('key');
          state.selected = null;
          say('The bees take the honey — and drop the brass key at my feet!', 4);
          return EVENT_PICKUP;
        }
        say('The bees guard a brass key. They look hungry for honey.', 3);
        return EVENT_ERROR;
      }
      case 'winch': {
        if (flags.domeOpen) {
          say('The dome stands open. Morning is coming.', 3);
          return EVENT_ERROR;
        }
        if (state.selected === 'key' || has('key')) {
          if (!flags.bloomWatered) {
            say('The winch turns, but the Heart Bloom is still thirsty. Water it first!', 4);
            return EVENT_ERROR;
          }
          remove('key');
          flags.domeOpen = true;
          flags.won = true;
          state.selected = null;
          say('The winch turns! The dome opens and the sunrise pours in!', 4);
          return EVENT_WIN;
        }
        say('The winch is locked. It needs a brass key.', 3);
        return EVENT_ERROR;
      }
      default:
        return EVENT_ERROR;
    }
  }

  /** A click on a hotspot: walk to it, then use it. Doors and exits work at once. */
  function clickHotspot(id) {
    const spot = HOTSPOTS.find((entry) => entry.id === id);
    if (!spot || spot.scene !== state.scene) return 0;
    if (state.dialogue !== null) return 0;
    if (id === 'shedDoor' || id === 'stairs' || id === 'shedExit' || id === 'canopyExit') {
      return useHotspot(id);
    }
    state.pending = { hotspot: id, standX: spot.standX };
    state.pim.targetX = spot.standX;
    return 0;
  }

  /** A click on open floor: just walk there. */
  function clickFloor(x) {
    if (state.dialogue !== null) return;
    state.pending = null;
    state.pim.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
  }

  /** Click an inventory slot: select the item, or combine it with the selected one. */
  function clickInventory(item) {
    if (state.dialogue !== null) return 0;
    if (state.selected === item) {
      state.selected = null;
      return 0;
    }
    if (state.selected !== null) {
      // No two items combine in this game; say so instead of failing silently.
      say(`The ${state.selected} and the ${item} do not fit together.`, 3);
      state.selected = null;
      return EVENT_ERROR;
    }
    state.selected = item;
    return 0;
  }

  /** One fixed step: walk, run a pending action on arrival, age the message and the clock. */
  function step(dt) {
    let events = 0;
    state.elapsed += dt;
    state.minutesLeft = Math.max(0, SUNRISE_MINUTES - state.elapsed / 60);
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }

    const pim = state.pim;
    if (pim.targetX !== null) {
      const distance = pim.targetX - pim.x;
      const stepDistance = WALK_SPEED * dt;
      if (Math.abs(distance) <= stepDistance) {
        pim.x = pim.targetX;
        pim.targetX = null;
        pim.walking = false;
      } else {
        pim.x += Math.sign(distance) * stepDistance;
        pim.facing = Math.sign(distance);
        pim.walking = true;
      }
    } else {
      pim.walking = false;
    }

    if (state.pending !== null && pim.targetX === null) {
      const pending = state.pending;
      state.pending = null;
      if (Math.abs(pim.x - pending.standX) <= REACH) events |= useHotspot(pending.hotspot);
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    clickHotspot,
    clickFloor,
    clickInventory,
    advanceDialogue,
    say,
    has,
    useHotspot,
    enterScene,
  };
}
