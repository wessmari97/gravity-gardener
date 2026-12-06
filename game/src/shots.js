// The screenshot scenes behind ?shot=cover|howto|then-now|end. Each one plays
// the real rules forward from a fresh world for a fixed script of launches,
// steered by fixed aims, so the frame is what a short game really looks like
// and the same seed always gives the same frame. Nothing here is a mockup:
// every resource figure, log line and bloom percentage on screen was earned
// by a comet that flew, fused or hit under gravity.
import { SKIFF, STEP } from './config.js';
import { bloomOf } from './world.js';

// Launch plans that bloom each world, worked out against the real rules:
// Solar warms, Ice waters and cools, Bio seeds only where water stands,
// Crystal steadies thin air. Order matters — Frostmere must be warmed
// before it is iced, Cinder cooled before it is seeded.
export const BLOOM_PLANS = [
  // Frostmere: warm, ice, warm again, then seed.
  [
    { type: 'solar', speed: 300 }, { type: 'solar', speed: 300 },
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'solar', speed: 300 }, { type: 'solar', speed: 300 }, { type: 'solar', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
  ],
  // Cinder: four Ice to cool the scorch, then seed.
  [
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
  ],
  // Dusthollow: water first, then warmth, then seed.
  [
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'solar', speed: 300 }, { type: 'solar', speed: 300 }, { type: 'solar', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
  ],
  // Vexmarsh: crystal steadies the air, ice waters, solar warms, then seed.
  [
    { type: 'crystal', speed: 300 }, { type: 'crystal', speed: 300 }, { type: 'crystal', speed: 300 },
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'solar', speed: 300 }, { type: 'solar', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
  ],
  // Skerritt: water, a little warmth, crystal for the air, then seed.
  [
    { type: 'ice', speed: 300 }, { type: 'ice', speed: 300 },
    { type: 'solar', speed: 300 },
    { type: 'crystal', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
    { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 }, { type: 'bio', speed: 300 },
  ],
];

const LAUNCH_GAP = 1.7; // seconds between scripted launches
const MAX_SECONDS = 90;

/** Run a launch plan on the current world until every comet has resolved. */
export function runPlan(world, plan) {
  let time = 0;
  let next = 0;
  let launched = 0;
  while (time < MAX_SECONDS) {
    if (next < plan.length && time >= next * LAUNCH_GAP) {
      const item = plan[next];
      if (world.launchComet(item.type, world.aimAtPlanet(), item.speed)) launched += 1;
      next += 1;
    }
    world.step(STEP);
    time += STEP;
    if (next >= plan.length && world.state.comets.length === 0) break;
  }
  return launched;
}

/**
 * Stage a mid-flight fusion: an Ice comet first, then a Solar comet aimed at
 * the point the Ice will reach, so the faster Solar catches it in open
 * space and the two become a Balanced Climate comet. Returns true when the
 * fusion fired; the caller decides how long the fused comet then flies.
 */
export function stageFusionPair(world) {
  world.launchComet('ice', world.aimAtPlanet(), 250);
  for (let i = 0; i < 15; i += 1) world.step(STEP);
  const ice = world.state.comets.find((c) => c.type === 'ice');
  if (!ice) return false;
  const lead = 0.45; // seconds ahead of the Ice comet to aim for
  const tx = ice.x + ice.vx * lead;
  const ty = ice.y + ice.vy * lead;
  const dx = tx - SKIFF.x;
  const dy = ty - SKIFF.y;
  world.launchComet('solar', Math.atan2(dy, dx), Math.hypot(dx, dy) / lead);
  let time = 0;
  let fusedAt = null;
  while (time < 6) {
    const events = world.step(STEP);
    if (events.some((e) => e.kind === 'fusion-made')) fusedAt = time;
    time += STEP;
    if (fusedAt !== null && time > fusedAt + 0.2) break;
    if (world.state.comets.length === 0) break;
  }
  return fusedAt !== null;
}

/** Step the world until every comet in flight has resolved. */
function settle(world) {
  for (let i = 0; i < 240; i += 1) {
    world.step(STEP);
    if (world.state.comets.length === 0) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: Frostmere mid-transformation, an Ice and a Solar comet fusing,
 * under the cover's teaching strip. starmap: the star chart itself — one
 * world bloomed, one growing, three still dead, every problem labelled.
 * then-now: a blooming world under the split-view slider. end: the gallery
 * after three worlds bloom.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'howto') {
    return { screen: 'play', howto: true };
  }
  if (name === 'starmap') {
    world.state.current = 0;
    runPlan(world, BLOOM_PLANS[0]);
    world.state.current = 1;
    runPlan(world, BLOOM_PLANS[1].slice(0, 6));
    world.state.current = 0;
    return { screen: 'map', howto: false };
  }
  if (name === 'end') {
    for (let index = 0; index < 3; index += 1) {
      world.state.current = index;
      runPlan(world, BLOOM_PLANS[index]);
    }
    // One fusion on the last world, so the gallery shows a fusion it used.
    world.state.current = 2;
    stageFusionPair(world);
    for (let i = 0; i < 120; i += 1) {
      world.step(STEP);
      if (world.state.comets.length === 0) break;
    }
    return { screen: 'gallery', howto: false };
  }
  if (name === 'then-now') {
    // All but the last three Bio comets, then one real fusion, then the
    // seeds that finish the bloom — so the log beside the slider tells the
    // whole story (fusion included) and the bloom banner is still fresh.
    const plan = BLOOM_PLANS[0];
    runPlan(world, plan.slice(0, plan.length - 3));
    stageFusionPair(world);
    settle(world);
    runPlan(world, plan.slice(plan.length - 3));
    world.state.slider = { on: true, x: 0.45 };
    return { screen: 'play', howto: false };
  }
  // cover: a primer that leaves Frostmere half-grown (first rain, first
  // life, a freeze warning and a crystal note in the log), then the fusion
  // pair mid-flight.
  const primer = BLOOM_PLANS[0].slice(0, 8);
  runPlan(world, primer);
  world.launchComet('crystal', world.aimAtPlanet(), 300);
  for (let i = 0; i < 120; i += 1) {
    world.step(STEP);
    if (world.state.comets.length === 0) break;
  }
  stageFusionPair(world);
  return { screen: 'play', howto: false, cover: true };
}

/** Small helper for the test harness: how bloomed is the current world. */
export function currentBloom(world) {
  return bloomOf(world.world());
}
