// Tumbleyard — shared constants: world size, palette, tools and tuning.
// One job: every number the rest of the game agrees on lives here.
export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 712,
  gravity: 1500,
  step: 1 / 60,
  constraintIterations: 5,
};

export const PALETTE = {
  skyTop: '#7ec8e3',
  skyBottom: '#eaf6ff',
  hillFar: '#a8d8b9',
  hillNear: '#7cc08a',
  ground: '#8a6b4f',
  groundTop: '#a9855f',
  groundGrass: '#5da85f',
  wood: '#c98f4e',
  woodDark: '#a06a32',
  woodLight: '#e0aa6b',
  metal: '#7d8aa0',
  metalDark: '#55627a',
  metalLight: '#aab8cc',
  ball: '#e2574c',
  ball2: '#4c8de2',
  wheel: '#2e3440',
  wheelHub: '#f2c14e',
  rope: '#8a6d3b',
  spring: '#e2574c',
  target: '#f2c14e',
  targetStar: '#fff3b0',
  bomb: '#2e3440',
  ink: '#22303c',
  panel: 'rgba(20, 32, 44, 0.88)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  accent: '#f2c14e',
  good: '#5da85f',
  danger: '#e2574c',
};

// The build toolbar, in order. `kind` is what the world spawns on click/drag.
export const TOOLS = [
  { id: 'drag', label: 'Drag', hint: 'Grab & move parts', key: '1' },
  { id: 'box', label: 'Box', hint: 'Click to drop a crate', key: '2' },
  { id: 'ball', label: 'Ball', hint: 'Click to drop a ball', key: '3' },
  { id: 'plank', label: 'Plank', hint: 'Drag to place a beam', key: '4' },
  { id: 'rope', label: 'Rope', hint: 'Drag between two points', key: '5' },
  { id: 'spring', label: 'Spring', hint: 'Drag to link a spring', key: '6' },
  { id: 'wheel', label: 'Wheel', hint: 'Click to drop a wheel', key: '7' },
  { id: 'bomb', label: 'Bomb', hint: 'Click to detonate', key: '8' },
  { id: 'erase', label: 'Erase', hint: 'Click a part to remove it', key: '9' },
];

export const GRAVITIES = [
  { id: 'moon', label: 'Moon', g: 500 },
  { id: 'earth', label: 'Earth', g: 1500 },
  { id: 'jupiter', label: 'Jupiter', g: 3200 },
];

export const TIME_SCALES = [0.25, 0.5, 1, 2];

export const TARGET_SCORE = 100;
export const MAX_PARTS = 220;
export const BEST_KEY = 'tumbleyard-best';

// Screen layout both the renderer draws and the input layer hit-tests.
export const LAYOUT = {
  toolbar: { x: 16, y: 12, h: 54, buttonW: 92, gap: 8 },
  score: { x: 1000, y: 12, w: 264, h: 54 },
  bottomBar: { x: 16, y: 736, h: 48 },
  controlW: 92,
};

export function toolRect(index) {
  const t = LAYOUT.toolbar;
  return {
    x: t.x + index * (t.buttonW + t.gap),
    y: t.y,
    w: t.buttonW,
    h: t.h,
  };
}
