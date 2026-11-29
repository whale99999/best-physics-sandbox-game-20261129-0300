// Tumbleyard — mouse and keyboard: toolbar clicks, drag-to-place tools,
// grabbing parts, and the control bar (gravity, time, pause, reset, clear,
// launch). It only reports what the player did; main.js decides the rest.
import { GRAVITIES, LAYOUT, TIME_SCALES, TOOLS, toolRect } from './config.js';

export const ACTION_PAUSE = 1;
export const ACTION_RESET = 2;
export const ACTION_CLEAR = 4;
export const ACTION_LAUNCH = 8;
export const ACTION_CONFIRM = 16;

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function createInput(canvas, hooks) {
  let tool = 'drag';
  let gravityIndex = 1;
  let timeIndex = 2;
  let paused = false;
  let dragging = null; // { point, dx, dy } while a part is held
  let drawStart = null; // { x, y } while a drag-to-place tool is aimed
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function bottomControls() {
    const bar = LAYOUT.bottomBar;
    const controls = [];
    let x = bar.x;
    for (let i = 0; i < GRAVITIES.length; i += 1) {
      controls.push({ id: `gravity:${i}`, label: GRAVITIES[i].label, x, y: bar.y, w: 84, h: bar.h });
      x += 84 + 8;
    }
    x += 16;
    for (let i = 0; i < TIME_SCALES.length; i += 1) {
      controls.push({ id: `time:${i}`, label: `${TIME_SCALES[i]}x`, x, y: bar.y, w: 64, h: bar.h });
      x += 64 + 8;
    }
    x += 16;
    const buttons = [
      { id: 'pause', label: 'Pause' },
      { id: 'reset', label: 'Reset' },
      { id: 'clear', label: 'Clear' },
      { id: 'launch', label: 'LAUNCH!' },
    ];
    for (const b of buttons) {
      controls.push({ id: b.id, label: b.label, x, y: bar.y, w: 92, h: bar.h });
      x += 92 + 8;
    }
    return controls;
  }

  function hitControl(x, y) {
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inside(toolRect(i), x, y)) return { kind: 'tool', id: TOOLS[i].id };
    }
    for (const c of bottomControls()) {
      if (inside(c, x, y)) return { kind: 'control', id: c.id };
    }
    return null;
  }

  function onDown(event) {
    const p = canvasPos(event);
    mouse = { x: p.x, y: p.y, down: true };
    const hit = hitControl(p.x, p.y);
    if (hit) {
      if (hit.kind === 'tool') {
        tool = hit.id;
      } else if (hit.id === 'pause') {
        paused = !paused;
        actions |= ACTION_PAUSE;
      } else if (hit.id === 'reset') actions |= ACTION_RESET;
      else if (hit.id === 'clear') actions |= ACTION_CLEAR;
      else if (hit.id === 'launch') actions |= ACTION_LAUNCH;
      else if (hit.id.startsWith('gravity:')) gravityIndex = Number(hit.id.split(':')[1]);
      else if (hit.id.startsWith('time:')) timeIndex = Number(hit.id.split(':')[1]);
      return;
    }
    if (tool === 'drag') {
      const point = hooks.world.pointAt(p.x, p.y, 36);
      if (point) dragging = { point, dx: point.x - p.x, dy: point.y - p.y };
    } else if (tool === 'box' || tool === 'ball' || tool === 'wheel') {
      hooks.spawn(tool, p.x, p.y);
    } else if (tool === 'bomb') {
      hooks.world.explodeAt(p.x, p.y);
    } else if (tool === 'erase') {
      const body = hooks.world.bodyAt(p.x, p.y, 40);
      if (body) hooks.world.removeBody(body);
    } else {
      drawStart = { x: p.x, y: p.y };
    }
    // Any click in the play area also confirms: it starts the game from
    // the title screen (a lone mouse.down flag would already be gone by
    // the next animation frame).
    actions |= ACTION_CONFIRM;
  }

  function onMove(event) {
    const p = canvasPos(event);
    mouse = { x: p.x, y: p.y, down: mouse.down };
    if (dragging) {
      dragging.point.x = p.x + dragging.dx;
      dragging.point.y = p.y + dragging.dy;
      dragging.point.ox = dragging.point.x;
      dragging.point.oy = dragging.point.y;
    }
  }

  function onUp(event) {
    const p = canvasPos(event);
    mouse = { x: p.x, y: p.y, down: false };
    if (dragging) {
      dragging = null;
      return;
    }
    if (drawStart) {
      hooks.spawn(tool, drawStart.x, drawStart.y, p.x, p.y);
      drawStart = null;
    }
  }

  function onKey(event) {
    const toolByKey = TOOLS.find((t) => t.key === event.key);
    if (toolByKey) tool = toolByKey.id;
    else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key.toLowerCase() === 'p') {
      paused = !paused;
      actions |= ACTION_PAUSE;
    } else if (event.key.toLowerCase() === 'r') actions |= ACTION_RESET;
    else if (event.key.toLowerCase() === 'l') actions |= ACTION_LAUNCH;
  }

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', onKey);

  return {
    get tool() { return tool; },
    get gravity() { return GRAVITIES[gravityIndex].g; },
    get gravityLabel() { return GRAVITIES[gravityIndex].label; },
    get timeScale() { return TIME_SCALES[timeIndex]; },
    get timeLabel() { return `${TIME_SCALES[timeIndex]}x`; },
    get paused() { return paused; },
    set paused(value) { paused = value; },
    get drawStart() { return drawStart; },
    get mouse() { return mouse; },
    get dragging() { return dragging; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
