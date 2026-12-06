// Pointer input: clicks and hover, translated from window pixels into the 1280x720 playfield.
// The loop asks takeClick() once a frame, so a click between two frames is never lost. Hover is
// read live each frame for the hotspot highlight. The inventory bar, the dialogue box and the
// scene each get their own hit test, in that order.

import { FIELD } from './config.js';
import { HOTSPOTS } from './world.js';

export function createInput(canvas, world) {
  let click = null;
  let hover = { x: -1, y: -1 };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  function hotspotAt(state, x, y) {
    for (const spot of HOTSPOTS) {
      if (spot.scene !== state.scene) continue;
      if (x >= spot.x && x <= spot.x + spot.width && y >= spot.y && y <= spot.y + spot.height) return spot;
    }
    return null;
  }

  /** The inventory slot under (x, y), or null. Mirrors the renderer's slot layout exactly. */
  function inventoryAt(state, x, y) {
    if (y < FIELD.barY + 8 || y > FIELD.barY + 64) return null;
    const slotSize = 56;
    const gap = 10;
    for (let index = 0; index < state.inventory.length; index += 1) {
      const slotX = 110 + index * (slotSize + gap);
      if (x >= slotX && x <= slotX + slotSize) return state.inventory[index];
    }
    return null;
  }

  /** The dialogue box's rectangle, so a click inside it advances the talk. Mirrors the renderer's box. */
  function dialogueBox(state) {
    if (state.dialogue === null) return null;
    return { x: 140, y: 64, width: FIELD.width - 280, height: 200 };
  }

  canvas.addEventListener('pointerdown', (event) => {
    click = toField(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toField(event);
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1 };
  });

  return {
    /** The click since the last call, in playfield coordinates, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },

    /** The hotspot under the pointer right now, for the highlight (null when none). */
    hoverHotspot(state) {
      if (state.dialogue !== null) return null;
      const spot = hotspotAt(state, hover.x, hover.y);
      return spot === null ? null : spot.id;
    },

    /**
     * Route one click: dialogue first, then the inventory bar, then a hotspot, then the floor.
     * Returns the world's event flags for the action it ran (0 when the click only walked).
     */
    routeClick(state, point) {
      const { x, y } = point;
      if (state.dialogue !== null) {
        const box = dialogueBox(state);
        if (box !== null && x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height) {
          world.advanceDialogue();
          return 0;
        }
        // A click outside the box while talking just waits: the talk must finish first.
        return 0;
      }
      const item = inventoryAt(state, x, y);
      if (item !== null) return world.clickInventory(item);
      const spot = hotspotAt(state, x, y);
      if (spot !== null) return world.clickHotspot(spot.id);
      if (y < FIELD.barY) world.clickFloor(x);
      return 0;
    },
  };
}
