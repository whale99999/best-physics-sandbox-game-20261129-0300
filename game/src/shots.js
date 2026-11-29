// Tumbleyard — the staged screenshot scenes behind ?shot=build|collapse|
// launch|result. Each one builds with the real world API, then plays the
// real rules forward a fixed number of steps, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { WORLD } from './config.js';
import { SCREEN_PLAY } from './render.js';

const STEP = WORLD.step;

/** Give every point of a body the same velocity (verlet: shift old pos). */
function launchBody(body, vx, vy) {
  for (const p of body.points) {
    p.ox = p.x - vx * STEP;
    p.oy = p.y - vy * STEP;
  }
}

function buildYard(world) {
  world.reset();
}

/** Cover: a bridge, a tower, a wheeled cart and a swinging rope ball. */
function stageBuild(world) {
  buildYard(world);
  // A plank bridge between the two platforms, welded end to end so it
  // holds its shape, and pinned to the platforms at both ends.
  const p1 = world.spawnPlank(430, 560, 560, 545);
  const p2 = world.spawnPlank(560, 545, 690, 545);
  const p3 = world.spawnPlank(690, 545, 850, 470);
  const leftPlatform = world.bodies.find((b) => b.kind === 'platform');
  const rightPlatform = world.bodies.filter((b) => b.kind === 'platform')[1];
  world.connectPoints(leftPlatform.points[1], p1.points[0]);
  world.connectPoints(p1.points[1], p2.points[0]);
  world.connectPoints(p2.points[1], p3.points[0]);
  world.connectPoints(p3.points[1], rightPlatform.points[0]);
  // A little tower standing on the bridge.
  world.spawnBox(600, 500, 52, 52);
  world.spawnBox(600, 448, 52, 52);
  world.spawnPlank(548, 420, 652, 420);
  // A wheeled cart rolling toward the bridge, wheels welded to its chassis.
  const wheelA = world.spawnWheel(150, 680, 30);
  const wheelB = world.spawnWheel(230, 680, 30);
  const chassis = world.spawnPlank(150, 640, 230, 640);
  const crate = world.spawnBox(190, 600, 56, 44);
  world.connectPoints(wheelA.points[0], chassis.points[0]);
  world.connectPoints(wheelB.points[0], chassis.points[1]);
  world.connectPoints(chassis.points[0], crate.points[3]);
  world.connectPoints(chassis.points[1], crate.points[2]);
  launchBody(wheelA, 60, 0);
  launchBody(wheelB, 60, 0);
  launchBody(chassis, 60, 0);
  launchBody(crate, 60, 0);
  // A rope with a wrecking ball, swinging from a high anchor.
  const rope = world.spawnRope(1050, 120, 1050, 300);
  const ball = world.spawnBall(1050, 330, 30);
  world.connectPoints(rope.points[rope.points.length - 1], ball.points[0], 'rope');
  launchBody(ball, 160, 0);
  // A spring holding a crate above the right platform.
  const spring = world.spawnSpring(980, 200, 980, 330);
  const hanging = world.spawnBox(980, 360, 54, 54);
  world.connectPoints(spring.points[1], hanging.points[0]);
  world.connectPoints(spring.points[1], hanging.points[1]);
  for (let i = 0; i < 90; i += 1) world.step(STEP, WORLD.gravity);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** A tower mid-collapse, a bomb just gone off at its foot. */
function stageCollapse(world) {
  buildYard(world);
  const baseX = 640;
  for (let row = 0; row < 5; row += 1) {
    const y = 660 - row * 54;
    world.spawnBox(baseX - 28, y, 52, 52);
    world.spawnBox(baseX + 28, y, 52, 52);
    if (row % 2 === 0) world.spawnPlank(baseX - 60, y - 28, baseX + 60, y - 28);
  }
  world.spawnBall(baseX, 380, 26);
  world.explodeAt(baseX, 690, 9);
  for (let i = 0; i < 68; i += 1) world.step(STEP, WORLD.gravity);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** A wheeled cart mid-flight off a ramp, just after LAUNCH. */
function stageLaunch(world) {
  buildYard(world);
  // A launch ramp on the left.
  world.spawnPlank(120, 690, 320, 560);
  world.spawnPlank(320, 560, 420, 560);
  world.spawnPlatform(420, 560, 60);
  // The cart, caught just after leaving the ramp, wheels welded on.
  const wheelA = world.spawnWheel(300, 500, 30);
  const wheelB = world.spawnWheel(380, 500, 30);
  const chassis = world.spawnPlank(300, 460, 380, 460);
  const crate = world.spawnBox(340, 420, 56, 44);
  world.connectPoints(wheelA.points[0], chassis.points[0]);
  world.connectPoints(wheelB.points[0], chassis.points[1]);
  world.connectPoints(chassis.points[0], crate.points[3]);
  world.connectPoints(chassis.points[1], crate.points[2]);
  for (const b of [wheelA, wheelB, chassis, crate]) launchBody(b, 430, -560);
  // A bomb burst below the ramp for drama.
  world.explodeAt(220, 640);
  for (let i = 0; i < 48; i += 1) world.step(STEP, WORLD.gravity);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The payoff: star crates knocked down, score up, floats in the air. */
function stageResult(world) {
  buildYard(world);
  // All four crates down on the ground: they score on the first step.
  for (const t of [...world.targets]) world.removeBody(t);
  world.spawnTarget(440, 686);
  world.spawnTarget(520, 686);
  world.spawnTarget(600, 686);
  world.spawnTarget(680, 686);
  // The bridge and cart stand as the build that did it, welded so it holds.
  const p1 = world.spawnPlank(430, 560, 560, 545);
  const p2 = world.spawnPlank(560, 545, 690, 545);
  const p3 = world.spawnPlank(690, 545, 850, 470);
  const leftPlatform = world.bodies.find((b) => b.kind === 'platform');
  const rightPlatform = world.bodies.filter((b) => b.kind === 'platform')[1];
  world.connectPoints(leftPlatform.points[1], p1.points[0]);
  world.connectPoints(p1.points[1], p2.points[0]);
  world.connectPoints(p2.points[1], p3.points[0]);
  world.connectPoints(p3.points[1], rightPlatform.points[0]);
  const wheelA = world.spawnWheel(200, 680, 30);
  const wheelB = world.spawnWheel(280, 680, 30);
  const chassis = world.spawnPlank(200, 640, 280, 640);
  const cartBox = world.spawnBox(240, 600, 56, 44);
  world.connectPoints(wheelA.points[0], chassis.points[0]);
  world.connectPoints(wheelB.points[0], chassis.points[1]);
  world.connectPoints(chassis.points[0], cartBox.points[3]);
  world.connectPoints(chassis.points[1], cartBox.points[2]);
  launchBody(wheelA, 40, 0);
  launchBody(wheelB, 40, 0);
  launchBody(chassis, 40, 0);
  launchBody(cartBox, 40, 0);
  for (let i = 0; i < 60; i += 1) world.step(STEP, WORLD.gravity);
  return { screen: SCREEN_PLAY, best: world.score };
}

/**
 * Set `world` to the named scene (build, collapse, launch or result; any
 * other name is build) and return the screen to draw and the score to show.
 */
export function stageShot(name, world) {
  if (name === 'collapse') return stageCollapse(world);
  if (name === 'launch') return stageLaunch(world);
  if (name === 'result') return stageResult(world);
  return stageBuild(world);
}
