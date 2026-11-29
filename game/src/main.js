// Tumbleyard — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps scaled by the time control, and the
// renderer paints what is there. The game moves between three screens:
// title, play and paused.
//
// ?seed=N fixes the random stream. ?shot=build|collapse|launch|result
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, MAX_PARTS, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CLEAR, ACTION_CONFIRM, ACTION_LAUNCH, ACTION_PAUSE, ACTION_RESET, createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
const STEP = WORLD.step;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** The stub input the screenshot scenes draw their toolbar and HUD with. */
const shotInput = {
  tool: 'drag',
  gravityLabel: 'Earth',
  timeLabel: '1x',
  paused: false,
  drawStart: null,
  mouse: { x: 0, y: 0, down: false },
  dragging: null,
};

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
    // Storage can be off (private windows): the best score lasts one visit.
  }
}

/** LAUNCH: fling every wheel — and the cart built around it — up the ramp. */
function launchVehicles() {
  const wheels = world.bodies.filter((b) => b.kind === 'wheel');
  for (const wheel of wheels) {
    const wc = world.centre(wheel);
    for (const body of world.bodies) {
      if (body.kind === 'target' || body.kind === 'platform') continue;
      const c = world.centre(body);
      if (Math.hypot(c.x - wc.x, c.y - wc.y) < 170) {
        for (const p of body.points) {
          p.ox = p.x - 380 * STEP;
          p.oy = p.y + 520 * STEP;
        }
      }
    }
    world.burst(wc.x, wc.y + 20, '#f2c14e', 14, 300);
  }
}

/** The shot camera: screenshots frame the action tighter than live play. */
const SHOT_CAMERA = { scale: 1.15, cx: 620, cy: 480 };

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, shotInput, scene.screen, scene.best, 0, SHOT_CAMERA);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    world,
    spawn(tool, x1, y1, x2, y2) {
      if (world.built >= MAX_PARTS) return;
      if (tool === 'box') world.spawnBox(x1, y1);
      else if (tool === 'ball') world.spawnBall(x1, y1);
      else if (tool === 'wheel') world.spawnWheel(x1, y1);
      else if (tool === 'plank') world.spawnPlank(x1, y1, x2, y2);
      else if (tool === 'rope') world.spawnRope(x1, y1, x2, y2);
      else if (tool === 'spring') world.spawnSpring(x1, y1, x2, y2);
    },
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Knock the star crates off their perches.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_RESET) {
      world.reset();
      if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      announce('Yard reset.');
    }
    if (actions & ACTION_CLEAR) {
      world.clearAll();
      if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      announce('Yard cleared. Build something.');
    }
    if (actions & ACTION_LAUNCH) {
      launchVehicles();
      announce('Launch!');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME) * input.timeScale;
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        world.step(STEP, input.gravity);
        elapsed += STEP;
        accumulator -= STEP;
      }
      if (world.score > best) {
        best = world.score;
        saveBest(best);
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, input, screen, best, elapsed);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Tumbleyard. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
