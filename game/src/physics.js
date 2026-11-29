// Tumbleyard — the physics core: verlet points, distance constraints
// (rods, ropes, springs), circle and segment collisions, ground and walls.
// No DOM here: the world owns the arrays, this module only moves them.
import { WORLD } from './config.js';

/** A verlet point: (x, y) now, (ox, oy) a step ago; pinned points never move. */
export function makePoint(x, y, pinned = false) {
  // Every point carries a small collision radius so box corners and plank
  // ends rest on segments instead of slipping through them.
  return { x, y, ox: x, oy: y, pinned, radius: 6 };
}

/**
 * A distance constraint between points a and b.
 * rod: holds its length exactly. rope: only pulls, never pushes.
 * spring: pulls toward its length with `stiffness` (0..1) each pass.
 */
export function makeConstraint(a, b, rest, type = 'rod', stiffness = 1) {
  return { a, b, rest, type, stiffness };
}

/** A solid circle riding on one point (balls, wheels, bomb blasts). */
export function makeCircle(point, radius) {
  return { p: point, r: radius };
}

/** A solid edge between two points (plank and box sides) for collisions. */
export function makeSegment(a, b) {
  return { a, b };
}

export function createPhysics() {
  const points = [];
  const constraints = [];
  const circles = [];
  const segments = [];

  function addPoint(x, y, pinned = false) {
    const p = makePoint(x, y, pinned);
    points.push(p);
    return p;
  }

  function addConstraint(a, b, rest, type = 'rod', stiffness = 1) {
    const c = makeConstraint(a, b, rest, type, stiffness);
    constraints.push(c);
    return c;
  }

  function addCircle(point, radius) {
    const c = makeCircle(point, radius);
    point.radius = radius;
    circles.push(c);
    return c;
  }

  function addSegment(a, b) {
    const s = makeSegment(a, b);
    segments.push(s);
    return s;
  }

  function removePoint(point) {
    const at = points.indexOf(point);
    if (at !== -1) points.splice(at, 1);
    for (let i = constraints.length - 1; i >= 0; i -= 1) {
      if (constraints[i].a === point || constraints[i].b === point) constraints.splice(i, 1);
    }
    for (let i = circles.length - 1; i >= 0; i -= 1) {
      if (circles[i].p === point) circles.splice(i, 1);
    }
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      if (segments[i].a === point || segments[i].b === point) segments.splice(i, 1);
    }
  }

  function integrate(dt, gravity) {
    const g = gravity * dt * dt;
    for (const p of points) {
      if (p.pinned) continue;
      const nx = p.x + (p.x - p.ox) * 0.999 + 0;
      const ny = p.y + (p.y - p.oy) * 0.999 + g;
      p.ox = p.x;
      p.oy = p.y;
      p.x = nx;
      p.y = ny;
    }
  }

  function solveConstraints() {
    for (let pass = 0; pass < WORLD.constraintIterations; pass += 1) {
      for (const c of constraints) {
        const dx = c.b.x - c.a.x;
        const dy = c.b.y - c.a.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0) continue;
        if (c.type === 'rope' && dist <= c.rest) continue;
        const diff = (dist - c.rest) / dist;
        const k = c.type === 'spring' ? c.stiffness * 0.5 : 0.5;
        const wa = c.a.pinned ? 0 : 1;
        const wb = c.b.pinned ? 0 : 1;
        const sum = wa + wb;
        if (sum === 0) continue;
        const fa = (wa / sum) * diff * k * 2;
        const fb = (wb / sum) * diff * k * 2;
        c.a.x += dx * fa;
        c.a.y += dy * fa;
        c.b.x -= dx * fb;
        c.b.y -= dy * fb;
      }
    }
  }

  function collideCircles() {
    for (let i = 0; i < circles.length; i += 1) {
      for (let j = i + 1; j < circles.length; j += 1) {
        const a = circles[i];
        const b = circles[j];
        const dx = b.p.x - a.p.x;
        const dy = b.p.y - a.p.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d / 2;
        const wa = a.p.pinned ? 0 : 1;
        const wb = b.p.pinned ? 0 : 1;
        const sum = wa + wb;
        if (sum === 0) continue;
        a.p.x -= dx * push * (wa / sum) * 2;
        a.p.y -= dy * push * (wa / sum) * 2;
        b.p.x += dx * push * (wb / sum) * 2;
        b.p.y += dy * push * (wb / sum) * 2;
      }
    }
  }

  function collidePointSegment(p) {
    for (const s of segments) {
      const ax = s.a.x;
      const ay = s.a.y;
      const bx = s.b.x;
      const by = s.b.y;
      const abx = bx - ax;
      const aby = by - ay;
      const len2 = abx * abx + aby * aby;
      if (len2 === 0) continue;
      let t = ((p.x - ax) * abx + (p.y - ay) * aby) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + abx * t;
      const cy = ay + aby * t;
      let dx = p.x - cx;
      let dy = p.y - cy;
      let d = Math.hypot(dx, dy);
      if (d === 0) {
        // Exactly on the segment: push back the way it came.
        dx = 0;
        dy = p.y - p.oy >= 0 ? -1 : 1;
        d = 1;
      }
      const r = p.radius ?? 0;
      if (d >= r) continue;
      const push = (r - d) / d;
      if (!p.pinned) {
        p.x += dx * push;
        p.y += dy * push;
      }
    }
  }

  function collideBounds() {
    for (const p of points) {
      const r = p.radius ?? 0;
      if (p.x < r) {
        p.x = r;
        p.ox = p.x;
      }
      if (p.x > WORLD.width - r) {
        p.x = WORLD.width - r;
        p.ox = p.x;
      }
      if (p.y < r) {
        p.y = r;
        p.oy = p.y;
      }
      if (p.y > WORLD.groundY - r) {
        p.y = WORLD.groundY - r;
        // Ground friction: scrub some horizontal motion on contact.
        p.ox = p.x - (p.x - p.ox) * 0.6;
      }
    }
    for (const c of circles) {
      const p = c.p;
      if (p.y > WORLD.groundY - c.r) {
        p.y = WORLD.groundY - c.r;
        p.ox = p.x - (p.x - p.ox) * 0.55;
      }
    }
  }

  function step(dt, gravity) {
    integrate(dt, gravity);
    solveConstraints();
    collideCircles();
    for (const p of points) collidePointSegment(p);
    collideBounds();
  }

  /**
   * A radial blast: shove every point inside `radius` away from (x, y).
   * `power` is the kick in px/step at the centre, fading to 0 at the edge,
   * so a point can never be flung harder than `power` no matter how close.
   */
  function explode(x, y, radius, power) {
    for (const p of points) {
      if (p.pinned) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius || d === 0) continue;
      const fall = 1 - d / radius;
      const kick = (power * fall) / d;
      p.ox -= dx * kick;
      p.oy -= dy * kick;
    }
  }

  return {
    points,
    constraints,
    circles,
    segments,
    addPoint,
    addConstraint,
    addCircle,
    addSegment,
    removePoint,
    step,
    explode,
  };
}
