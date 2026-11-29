// Tumbleyard — the renderer: sky, hills and ground, every body drawn as
// the thing it is (wood grain, metal shine, rope, spring zigzag, star
// crates), particles, the toolbar and HUD, and the title/pause overlays.
import { GRAVITIES, LAYOUT, PALETTE, TIME_SCALES, TOOLS, WORLD, toolRect } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, WORLD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD.width, WORLD.groundY);
    // Sun and slow clouds.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(1120, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((time * 6 + i * 420) % 1500) - 120;
      const cy = 70 + i * 55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 50, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, WORLD.groundY);
    ctx.quadraticCurveTo(320, 560, 640, WORLD.groundY);
    ctx.quadraticCurveTo(960, 600, 1280, WORLD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, WORLD.groundY);
    ctx.quadraticCurveTo(240, 640, 520, WORLD.groundY);
    ctx.quadraticCurveTo(900, 660, 1280, WORLD.groundY);
    ctx.closePath();
    ctx.fill();
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
    ctx.fillStyle = PALETTE.groundGrass;
    ctx.fillRect(0, WORLD.groundY, WORLD.width, 10);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, WORLD.groundY + 10, WORLD.width, 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let x = 40; x < WORLD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, WORLD.groundY + 22);
      ctx.lineTo(x + 14, WORLD.groundY + 52);
      ctx.stroke();
    }
  }

  function drawBody(body) {
    const pts = body.points;
    if (body.kind === 'box' || body.kind === 'target') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = body.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.stroke();
      if (body.kind === 'target') {
        const cx = (pts[0].x + pts[2].x) / 2;
        const cy = (pts[0].y + pts[2].y) / 2;
        drawStar(cx, cy, 16, 7, PALETTE.targetStar);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+100', cx, cy + 30);
      } else {
        // Wood grain: a diagonal and two nail dots.
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.stroke();
      }
      ctx.restore();
    } else if (body.kind === 'ball') {
      const p = pts[0];
      const grad = ctx.createRadialGradient(p.x - 8, p.y - 10, 4, p.x, p.y, body.r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, body.color);
      grad.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, body.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.stroke();
    } else if (body.kind === 'wheel') {
      const p = pts[0];
      ctx.fillStyle = PALETTE.wheel;
      ctx.beginPath();
      ctx.arc(p.x, p.y, body.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1b2430';
      ctx.stroke();
      ctx.strokeStyle = PALETTE.wheelHub;
      ctx.lineWidth = 5;
      const spin = (body.spin ?? 0);
      for (let i = 0; i < 3; i += 1) {
        const a = spin + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(a) * (body.r - 6), p.y + Math.sin(a) * (body.r - 6));
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.wheelHub;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (body.kind === 'plank' || body.kind === 'platform') {
      const a = pts[0];
      const b = pts[1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      const nx = (-dy / len) * 7;
      const ny = (dx / len) * 7;
      ctx.fillStyle = body.color;
      ctx.beginPath();
      ctx.moveTo(a.x + nx, a.y + ny);
      ctx.lineTo(b.x + nx, b.y + ny);
      ctx.lineTo(b.x - nx, b.y - ny);
      ctx.lineTo(a.x - nx, a.y - ny);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else if (body.kind === 'rope') {
      ctx.strokeStyle = body.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      // The anchor the rope hangs from, and the weight on its end.
      ctx.fillStyle = '#2e3440';
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 6, 0, Math.PI * 2);
      ctx.fill();
      const end = pts[pts.length - 1];
      ctx.fillStyle = '#e2574c';
      ctx.beginPath();
      ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (body.kind === 'spring') {
      const a = pts[0];
      const b = pts[1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      ctx.strokeStyle = body.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const coils = 7;
      for (let i = 1; i < coils; i += 1) {
        const t = i / coils;
        const off = (i % 2 === 0 ? 1 : -1) * 10;
        ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
      }
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#2e3440';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStar(cx, cy, rOuter, rInner, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.stroke();
  }

  function drawToolbar(input) {
    ctx.save();
    for (let i = 0; i < TOOLS.length; i += 1) {
      const r = toolRect(i);
      const active = input.tool === TOOLS[i].id;
      ctx.fillStyle = active ? PALETTE.accent : PALETTE.panel;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.lineWidth = active ? 3 : 1;
      ctx.strokeStyle = active ? '#22303c' : PALETTE.panelEdge;
      ctx.stroke();
      ctx.fillStyle = active ? '#22303c' : '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(TOOLS[i].label, r.x + r.w / 2, r.y + 24);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = active ? 'rgba(34,48,60,0.75)' : 'rgba(255,255,255,0.6)';
      ctx.fillText(`[${TOOLS[i].key}]`, r.x + r.w / 2, r.y + 42);
    }
    ctx.restore();
  }

  function drawScore(world, best) {
    const s = LAYOUT.score;
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, s.x, s.y, s.w, s.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Score  ${world.score}`, s.x + 14, s.y + 24);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    const left = world.targets.filter((t) => !t.scored).length;
    ctx.fillText(`Targets left: ${left}   Best: ${best}   Parts: ${world.built}`, s.x + 14, s.y + 43);
    ctx.restore();
  }

  function drawBottomBar(input) {
    const bar = LAYOUT.bottomBar;
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, bar.x, bar.y, WORLD.width - 32, bar.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    let x = bar.x + 10;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('Gravity', x, bar.y + 29);
    x += 62;
    for (let i = 0; i < GRAVITIES.length; i += 1) {
      const active = input.gravityLabel === GRAVITIES[i].label;
      ctx.fillStyle = active ? PALETTE.accent : 'rgba(255,255,255,0.12)';
      roundRect(ctx, x, bar.y + 8, 84, 32, 8);
      ctx.fill();
      ctx.fillStyle = active ? '#22303c' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(GRAVITIES[i].label, x + 42, bar.y + 29);
      x += 92;
    }
    x += 8;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'left';
    ctx.fillText('Time', x, bar.y + 29);
    x += 44;
    for (let i = 0; i < TIME_SCALES.length; i += 1) {
      const active = input.timeLabel === `${TIME_SCALES[i]}x`;
      ctx.fillStyle = active ? PALETTE.accent : 'rgba(255,255,255,0.12)';
      roundRect(ctx, x, bar.y + 8, 64, 32, 8);
      ctx.fill();
      ctx.fillStyle = active ? '#22303c' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(`${TIME_SCALES[i]}x`, x + 32, bar.y + 29);
      x += 72;
    }
    x += 8;
    const buttons = [
      { label: input.paused ? 'Resume' : 'Pause', hot: input.paused },
      { label: 'Reset', hot: false },
      { label: 'Clear', hot: false },
      { label: 'LAUNCH!', hot: true },
    ];
    for (const b of buttons) {
      ctx.fillStyle = b.hot ? PALETTE.accent : 'rgba(255,255,255,0.12)';
      roundRect(ctx, x, bar.y + 8, 92, 32, 8);
      ctx.fill();
      ctx.fillStyle = b.hot ? '#22303c' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = b.label === 'LAUNCH!' ? 'bold 13px sans-serif' : '12px sans-serif';
      ctx.fillText(b.label, x + 46, bar.y + 29);
      x += 100;
    }
    ctx.restore();
  }

  function drawHint(input) {
    const tool = TOOLS.find((t) => t.id === input.tool);
    const text = `${tool.label}: ${tool.hint}  —  Space starts, P pauses, R resets, L launches, 1–9 switch tools`;
    ctx.save();
    ctx.font = '13px sans-serif';
    const w = ctx.measureText(text).width + 24;
    ctx.fillStyle = 'rgba(20, 32, 44, 0.55)';
    roundRect(ctx, WORLD.width / 2 - w / 2, 688, w, 24, 12);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, WORLD.width / 2, 705);
    ctx.restore();
  }

  function drawAim(input) {
    if (!input.drawStart) return;
    const a = input.drawStart;
    const b = input.mouse;
    ctx.save();
    ctx.strokeStyle = 'rgba(34,48,60,0.7)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(34,48,60,0.7)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(Math.hypot(b.x - a.x, b.y - a.y))} px`, b.x + 10, b.y - 8);
    ctx.restore();
  }

  /** Weld bolts: the joints that hold built things together, drawn so a
   * bridge joint or a wheel axle reads as attached, not floating. */
  function drawWelds(world) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 48, 60, 0.55)';
    ctx.lineWidth = 3;
    for (const w of world.welds) {
      ctx.beginPath();
      ctx.moveTo(w.a.x, w.a.y);
      ctx.lineTo(w.b.x, w.b.y);
      ctx.stroke();
      ctx.fillStyle = '#2e3440';
      ctx.beginPath();
      ctx.arc((w.a.x + w.b.x) / 2, (w.a.y + w.b.y) / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(34, 48, 60, 0.85)';
      ctx.strokeText(f.text, f.x, f.y - (1.8 - f.life) * 40);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - (1.8 - f.life) * 40);
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(world) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,32,44,0.55)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('TUMBLEYARD', WORLD.width / 2, 300);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('Build it. Break it. Launch it.', WORLD.width / 2, 340);
    ctx.fillStyle = '#ffffff';
    ctx.font = '17px sans-serif';
    ctx.fillText('A physics sandbox: stack boxes, string ropes, roll wheels,', WORLD.width / 2, 400);
    ctx.fillText('then knock every golden star crate off its perch.', WORLD.width / 2, 426);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('Click or press Space to start', WORLD.width / 2, 490);
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(20,32,44,0.45)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', WORLD.width / 2, 380);
    ctx.font = '17px sans-serif';
    ctx.fillText('Space or the Pause button resumes', WORLD.width / 2, 416);
    ctx.restore();
  }

  function draw(world, input, screen, best, time, camera = null) {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    // A shot camera frames the action tighter (screenshots only): the
    // world layer scales around its centre while the toolbar, score and
    // bottom bar stay put, so the sky stops eating half the frame.
    if (camera) {
      ctx.translate(camera.cx, camera.cy);
      ctx.scale(camera.scale, camera.scale);
      ctx.translate(-camera.cx, -camera.cy);
    }
    drawBackground(time);
    for (const body of world.bodies) drawBody(body);
    drawWelds(world);
    drawParticles(world);
    ctx.restore();
    drawToolbar(input);
    drawScore(world, best);
    drawBottomBar(input);
    drawHint(input);
    if (screen === SCREEN_PLAY) drawAim(input);
    if (screen === SCREEN_TITLE) drawTitle(world);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
