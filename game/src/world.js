// Tumbleyard — the world: what the player builds, the targets to knock
// down, the score, particles and the demo scenes the screenshots stage.
// Bodies are groups of physics points with a kind and a colour, so the
// renderer can draw each one as the thing it is.
import { TARGET_SCORE, WORLD } from './config.js';
import { createPhysics } from './physics.js';
import { pick, range } from './random.js';

const BOX_COLORS = ['#c98f4e', '#7d8aa0', '#e2574c', '#4c8de2', '#5da85f'];
const BALL_COLORS = ['#e2574c', '#4c8de2', '#f2c14e', '#5da85f'];

export function createWorld(random) {
  const physics = createPhysics();
  let bodies = [];
  let targets = [];
  let particles = [];
  let floats = [];
  let welds = [];
  let score = 0;
  let built = 0;
  let nextId = 1;
  let shake = 0;

  function registerBody(kind, points, extra = {}) {
    const body = { id: nextId, kind, points, ...extra };
    nextId += 1;
    bodies.push(body);
    built += 1;
    return body;
  }

  function spawnBox(x, y, w = 54, h = 54, color = null) {
    const hw = w / 2;
    const hh = h / 2;
    const p = [
      physics.addPoint(x - hw, y - hh),
      physics.addPoint(x + hw, y - hh),
      physics.addPoint(x + hw, y + hh),
      physics.addPoint(x - hw, y + hh),
    ];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0]];
    for (const [a, b] of edges) {
      physics.addConstraint(p[a], p[b], Math.hypot(p[b].x - p[a].x, p[b].y - p[a].y), 'rod');
      physics.addSegment(p[a], p[b]);
    }
    physics.addConstraint(p[0], p[2], Math.hypot(w, h), 'rod');
    physics.addConstraint(p[1], p[3], Math.hypot(w, h), 'rod');
    return registerBody('box', p, { color: color ?? pick(random, BOX_COLORS), w, h });
  }

  function spawnBall(x, y, r = 26, color = null) {
    const p = physics.addPoint(x, y);
    physics.addCircle(p, r);
    return registerBody('ball', [p], { color: color ?? pick(random, BALL_COLORS), r });
  }

  function spawnWheel(x, y, r = 30) {
    const p = physics.addPoint(x, y);
    physics.addCircle(p, r);
    const body = registerBody('wheel', [p], { color: '#2e3440', r });
    body.spin = 0;
    return body;
  }

  function spawnPlank(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 24) return null;
    const a = physics.addPoint(x1, y1);
    const b = physics.addPoint(x2, y2);
    physics.addConstraint(a, b, len, 'rod');
    physics.addSegment(a, b);
    // A plank is a beam, not a line: give it a little width in the drawing.
    return registerBody('plank', [a, b], { color: '#c98f4e', len });
  }

  function spawnRope(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 30) return null;
    const links = Math.max(3, Math.round(len / 26));
    const pts = [];
    for (let i = 0; i <= links; i += 1) {
      const t = i / links;
      const pinned = i === 0;
      pts.push(physics.addPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, pinned));
    }
    for (let i = 0; i < links; i += 1) {
      physics.addConstraint(pts[i], pts[i + 1], len / links, 'rope');
    }
    return registerBody('rope', pts, { color: '#8a6d3b' });
  }

  function spawnSpring(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 30) return null;
    const a = physics.addPoint(x1, y1, true);
    const b = physics.addPoint(x2, y2);
    physics.addConstraint(a, b, len, 'spring', 0.12);
    return registerBody('spring', [a, b], { color: '#e2574c', len });
  }

  function spawnTarget(x, y) {
    const body = spawnBox(x, y, 58, 58, '#f2c14e');
    body.kind = 'target';
    body.scored = false;
    targets.push(body);
    return body;
  }

  /** A fixed platform (pinned plank) for targets to sit on. */
  function spawnPlatform(x, y, w) {
    const a = physics.addPoint(x - w / 2, y, true);
    const b = physics.addPoint(x + w / 2, y, true);
    physics.addConstraint(a, b, w, 'rod');
    physics.addSegment(a, b);
    return registerBody('platform', [a, b], { color: '#8a6b4f', len: w });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = range(random, speed * 0.3, speed);
      particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - speed * 0.4,
        life: range(random, 0.4, 0.9),
        max: 0.9,
        color,
        size: range(random, 2, 6),
      });
    }
  }

  /** Link two points with a constraint at their current distance. */
  function connectPoints(pa, pb, type = 'rod', stiffness = 1) {
    const c = physics.addConstraint(pa, pb, Math.hypot(pb.x - pa.x, pb.y - pa.y), type, stiffness);
    if (type === 'rod') welds.push({ a: pa, b: pb });
    return c;
  }

  function explodeAt(x, y, power = 12) {
    physics.explode(x, y, 190, power);
    burst(x, y, '#f2c14e', 26, 420);
    burst(x, y, '#e2574c', 18, 320);
    burst(x, y, '#5a5a5a', 12, 180);
    shake = 10;
    floats.push({ x, y: y - 30, text: 'BOOM!', life: 1.4, color: '#e2574c' });
  }

  function removeBody(body) {
    for (const p of body.points) physics.removePoint(p);
    bodies = bodies.filter((b) => b !== body);
    targets = targets.filter((t) => t !== body);
  }

  function bodyAt(x, y, radius = 34) {
    let best = null;
    let bestD = Infinity;
    for (const body of bodies) {
      for (const p of body.points) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < radius && d < bestD) {
          bestD = d;
          best = body;
        }
      }
    }
    return best;
  }

  function pointAt(x, y, radius = 30) {
    let best = null;
    let bestD = Infinity;
    for (const p of physics.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < radius && d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function clearAll() {
    for (const body of [...bodies]) removeBody(body);
    particles = [];
    floats = [];
    welds = [];
    score = 0;
    built = 0;
  }

  function reset() {
    clearAll();
    // The opening yard: two platforms with star crates to knock down.
    spawnPlatform(300, 560, 260);
    spawnPlatform(980, 470, 260);
    spawnTarget(250, 520);
    spawnTarget(320, 520);
    spawnTarget(980, 430);
    spawnTarget(1040, 430);
    spawnBox(620, 660, 60, 60);
    spawnBall(700, 660, 28);
  }

  function step(dt, gravity) {
    physics.step(dt, gravity);
    // Wheels spin as they roll.
    for (const body of bodies) {
      if (body.kind !== 'wheel') continue;
      const p = body.points[0];
      body.spin = (body.spin ?? 0) + ((p.x - p.ox) / (body.r || 30));
    }
    // Targets score when knocked off their platform onto the ground.
    for (const t of targets) {
      if (t.scored) continue;
      const cx = (t.points[0].x + t.points[2].x) / 2;
      const cy = (t.points[0].y + t.points[2].y) / 2;
      if (cy > WORLD.groundY - 70) {
        t.scored = true;
        score += TARGET_SCORE;
        burst(cx, cy, '#f2c14e', 30, 380);
        burst(cx, cy, '#fff3b0', 16, 260);
        floats.push({ x: cx, y: cy - 40, text: `+${TARGET_SCORE}`, life: 1.8, color: '#f2c14e' });
      }
    }
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    }
    particles = particles.filter((p) => p.life > 0);
    for (const f of floats) f.life -= dt;
    floats = floats.filter((f) => f.life > 0);
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
  }

  function centre(body) {
    let x = 0;
    let y = 0;
    for (const p of body.points) {
      x += p.x;
      y += p.y;
    }
    return { x: x / body.points.length, y: y / body.points.length };
  }

  return {
    physics,
    get bodies() { return bodies; },
    get targets() { return targets; },
    get particles() { return particles; },
    get floats() { return floats; },
    get welds() { return welds; },
    get score() { return score; },
    get built() { return built; },
    get shake() { return shake; },
    spawnBox,
    spawnBall,
    spawnWheel,
    spawnPlank,
    spawnRope,
    spawnSpring,
    spawnTarget,
    spawnPlatform,
    connectPoints,
    explodeAt,
    removeBody,
    bodyAt,
    pointAt,
    clearAll,
    reset,
    step,
    centre,
  };
}
