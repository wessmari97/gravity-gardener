// Gravity Gardener — all the numbers and tables the game runs on.
// One job: hold the tuning, the worlds, the comet types, the fusion recipes,
// the upgrades and the mission, so the rules in world.js read like a recipe book.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The planet the gardener works on, and the skiff that launches the comets.
export const PLANET = { x: 450, y: 420, r: 150 };
export const SKIFF = { x: 150, y: 640 };
export const GRAVITY = 1.1e7;
export const MAX_ACCEL = 620;
export const MISS_RADIUS = 980;

// Four comet types. Each one moves one or two dials on the world it hits.
export const COMET_TYPES = {
  ice: {
    key: 'ice', name: 'Ice', short: 'ICE', color: '#8fd8ff', dark: '#2f7fb8',
    keyLabel: '1', blurb: 'Water +14 · cools −8°',
    effect: { water: 14, temp: -8, stability: -2 },
  },
  solar: {
    key: 'solar', name: 'Solar', short: 'SOLAR', color: '#ffd166', dark: '#c78d1d',
    keyLabel: '2', blurb: 'Energy +14 · warms +8°',
    effect: { energy: 14, temp: 8 },
  },
  bio: {
    key: 'bio', name: 'Bio', short: 'BIO', color: '#8fe388', dark: '#3d8b37',
    keyLabel: '3', blurb: 'Life +12 (needs water ≥ 20)',
    effect: { life: 12 },
  },
  crystal: {
    key: 'crystal', name: 'Crystal', short: 'CRYSTAL', color: '#e3a7ff', dark: '#8b4fc0',
    keyLabel: '4', blurb: 'Structure +12 · steadies air +10',
    effect: { structure: 12, stability: 10 },
  },
};
export const COMET_ORDER = ['ice', 'solar', 'bio', 'crystal'];

// Two comets that meet mid-flight fuse into something neither could do alone.
// The key is the two types sorted alphabetically, joined with '+'.
export const FUSIONS = {
  'ice+solar': {
    key: 'climate', name: 'Balanced Climate', color: '#a8e6c9',
    blurb: 'Water +8 · Energy +8 · pulls the temperature toward mild',
    effect: { water: 8, energy: 8, stability: 6, tempToward: 50, tempPull: 10 },
  },
  'bio+ice': {
    key: 'ocean', name: 'Ocean Bloom', color: '#5ec8e8',
    blurb: 'Water +12 · Life +14 — seas where there was dust',
    effect: { water: 12, life: 14 },
  },
  'crystal+solar': {
    key: 'crust', name: 'Energy Crust', color: '#f2c14e',
    blurb: 'Energy +12 · Structure +12 — the ground hums with power',
    effect: { energy: 12, structure: 12 },
  },
  'crystal+ice': {
    key: 'glacier', name: 'Glacier Shelf', color: '#bfe9ff',
    blurb: 'Water +10 · steadies air +8 · cools −4°',
    effect: { water: 10, stability: 8, temp: -4 },
  },
  'bio+solar': {
    key: 'verdant', name: 'Verdant Burst', color: '#7fe07f',
    blurb: 'Life +16 · Energy +6 — light feeds the green',
    effect: { life: 16, energy: 6 },
  },
  'bio+crystal': {
    key: 'reef', name: 'Living Reef', color: '#e08fd8',
    blurb: 'Life +10 · Structure +10 · steadies air +6',
    effect: { life: 10, structure: 10, stability: 6 },
  },
};
// Two of the same kind merge into one heavy comet that hits half again as hard.
export const TWIN_MULTIPLIER = 1.5;

// Five worlds, five different problems. A world blooms when life and water are
// high, the temperature is mild and the air holds steady.
export const BLOOM_RULE = { life: 65, water: 45, tempMin: 35, tempMax: 65, stability: 40 };
export const WORLDS = [
  {
    key: 'frostmere', name: 'Frostmere', tag: 'THE FROZEN WORLD',
    problem: 'Frozen solid — warm it before you seed it',
    challenge: 'Frozen solid — short on energy. Warm it before you seed it; too much ice deepens the freeze.',
    start: { water: 65, energy: 8, life: 0, temp: 12, stability: 70, structure: 30 },
    dead: ['#7a6a58', '#5d4f42', '#8a7a68'], living: ['#3f7fbf', '#4fae62', '#8fd8ff'],
    map: { x: 250, y: 300 },
  },
  {
    key: 'cinder', name: 'Cinder', tag: 'THE SCORCHED WORLD',
    problem: 'Scorched — cool it with ice first',
    challenge: 'Scorched — one more flare from overheating. Cool it with ice before anything can grow.',
    start: { water: 8, energy: 78, life: 0, temp: 82, stability: 55, structure: 45 },
    dead: ['#8a4a32', '#6b3524', '#a85f3d'], living: ['#c96a2e', '#4fae62', '#ffd166'],
    map: { x: 520, y: 210 },
  },
  {
    key: 'dusthollow', name: 'Dusthollow', tag: 'THE OCEANLESS WORLD',
    problem: 'No oceans at all — bring water first',
    challenge: 'No oceans at all. Bring water first — seeds sown on dust just blow away.',
    start: { water: 0, energy: 42, life: 6, temp: 48, stability: 60, structure: 50 },
    dead: ['#9a8258', '#7a6544', '#b09a6a'], living: ['#3f7fbf', '#6fbf4f', '#e8d27a'],
    map: { x: 800, y: 320 },
  },
  {
    key: 'vexmarsh', name: 'Vexmarsh', tag: 'THE TOXIC WORLD',
    problem: 'Toxic skies — crystal steadies the air',
    challenge: 'Toxic skies, the air itself unravels. Crystal steadies the atmosphere — then seed.',
    start: { water: 28, energy: 30, life: 0, temp: 45, stability: 22, structure: 35 },
    dead: ['#6a7a4a', '#4f5d38', '#7d8a55'], living: ['#4f9a8a', '#8fd07a', '#c9e8a0'],
    map: { x: 1010, y: 470 },
  },
  {
    key: 'skerritt', name: 'Skerritt', tag: 'THE VOLATILE WORLD',
    problem: 'Wild orbit — comets drift off course',
    challenge: 'A wild, wobbling orbit — comets drift off course. Aim true and mind the pull.',
    start: { water: 30, energy: 34, life: 12, temp: 50, stability: 40, structure: 40 },
    dead: ['#7a6a8a', '#5d5170', '#8d7a9e'], living: ['#5f6fd8', '#4fae8a', '#a8c8ff'],
    map: { x: 640, y: 560 },
  },
];

// The mission: bloom three worlds and the galaxy is saved.
export const MISSION_TARGET = 3;
export const BLOOM_REWARD = 25; // life energy paid when a world blooms
export const MILESTONE_REWARD = 5; // life energy paid for a first (rain, life, fusion)

// Upgrades, bought with life energy. Each has three levels: 0, 1, 2.
export const UPGRADES = [
  {
    key: 'bay', name: 'Comet Bay', unit: 'comets in flight',
    levels: ['Hold 2 comets', 'Hold 3 comets', 'Hold 4 comets'],
    costs: [30, 60],
    blurb: 'More comets up at once — fuse them mid-flight.',
  },
  {
    key: 'potency', name: 'Seed Potency', unit: 'life per Bio comet',
    levels: ['Bio +12 life', 'Bio +16 life', 'Bio +20 life'],
    costs: [25, 50],
    blurb: 'Stronger seeds — each Bio comet grows more green.',
  },
  {
    key: 'power', name: 'Slingshot Power', unit: 'launch speed',
    levels: ['Launch to 420', 'Launch to 480', 'Launch to 540'],
    costs: [20, 40],
    blurb: 'A harder throw — reach further, curve tighter.',
  },
];
export const BASE_MAX_COMETS = 2;
export const BASE_MAX_SPEED = 420;
export const BASE_BIO_LIFE = 12;

// The gallery line for a world the gardener has not reached yet — one per
// world, each its own, so no two cards in the gallery ever read the same.
export const WAITING_LINES = {
  frostmere: 'Ice-locked and silent — waiting for its first warm rain.',
  cinder: 'Ash over embers — waiting for a cooling rain.',
  dusthollow: 'Dry as bone — waiting for its first ocean.',
  vexmarsh: 'Toxic mist, untested — waiting for air that holds.',
  skerritt: 'Dark and drifting — waiting for one true aim.',
};
