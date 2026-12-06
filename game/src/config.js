// Every tuning number, colour and line of dialogue in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to fit the window, so no rule below depends on
// the screen size. The inventory bar is the bottom 72 pixels; the walking floor sits just above
// it, and the dialogue box floats over the lower third of the scene.

export const FIELD = { width: 1280, height: 720, groundY: 596, barY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pim's walking speed across the floor, in logical pixels per second. */
export const WALK_SPEED = 260;

/** How close Pim must stand to a hotspot before its action runs. */
export const REACH = 90;

/** One hour until sunrise: the story clock, in minutes, shown in the corner. */
export const SUNRISE_MINUTES = 60;

export const PALETTE = {
  backdrop: '#0d1a12',
  // Greenhouse: deep green glass, warm lamplight, pale dawn sky through the dome.
  skyDawn: '#f7c873',
  skyNight: '#1d3a2f',
  glass: '#2e6b4f',
  glassLight: '#7fc79b',
  wall: '#1e4d33',
  floor: '#3a2c1e',
  floorLight: '#5a4630',
  soil: '#4a3220',
  leaf: '#3f9e57',
  leafDark: '#2a7a40',
  petal: '#e86a8a',
  petalOpen: '#ff8fab',
  gold: '#f2c94c',
  brass: '#c9a227',
  text: '#f4efe4',
  muted: '#b9c4ae',
  panel: '#12291c',
  panelEdge: '#7fc79b',
  danger: '#e5534b',
  // Shed: near-black until the firefly jar lights it.
  dark: '#05070a',
  darkWall: '#0d1117',
  // Canopy: open sky, honey gold, brass winch.
  skyCanopy: '#8ec9e8',
  cloud: '#e8f4fa',
  wood: '#8a6b45',
  honey: '#e8a020',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Item definitions: id, display name and the short label under its icon. */
export const ITEMS = {
  jar: { name: 'Empty Jar', label: 'Empty Jar' },
  jarLight: { name: 'Jar of Fireflies', label: 'Firefly Jar' },
  can: { name: 'Watering Can', label: 'Watering Can' },
  canFull: { name: 'Full Watering Can', label: 'Full Can' },
  crank: { name: 'Brass Crank', label: 'Crank' },
  honey: { name: 'Honeycomb', label: 'Honeycomb' },
  key: { name: 'Brass Key', label: 'Brass Key' },
};

/** What Moss the tortoise says. He is 61 dawns old and has seen every sunrise. */
export const MOSS_LINES = [
  'Moss: Sixty-one dawns I have watched this glasshouse, little gardener.',
  'Moss: The Heart Bloom must drink before the sun climbs over the dome.',
  'Moss: First, light. The fireflies dance by the west ferns — catch them in your jar.',
  'Moss: Then the pump, the bees, the winch. One thing at a time. Go on.',
];

/** The opening narration, shown above the scene until the player moves. */
export const INTRO_LINE = 'One hour until sunrise. The Heart Bloom is thirsty, and the dome is shut.';

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'clockwork-conservatory.best-minutes';
