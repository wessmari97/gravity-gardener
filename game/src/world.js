// Gravity Gardener — the rules. One job: hold the state of all five worlds,
// fly the comets under gravity, fuse them, apply what they hit, and decide
// when a world blooms. No drawing and no input in here.
import {
  BASE_BIO_LIFE, BASE_MAX_COMETS, BASE_MAX_SPEED, BLOOM_REWARD, BLOOM_RULE,
  COMET_TYPES, FUSIONS, GRAVITY, MAX_ACCEL, MILESTONE_REWARD, MISSION_TARGET,
  MISS_RADIUS, PLANET, SKIFF, TWIN_MULTIPLIER, UPGRADES, WORLDS,
} from './config.js';
import { createLog } from './log.js';
import { createRandom } from './random.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** The two comet types, sorted, name the fusion they make. */
export function fusionKey(a, b) {
  return [a, b].sort().join('+');
}

/** How bloomed a world is, 0 to 1, from its dials. */
export function bloomOf(w) {
  const tempScore = 1 - Math.abs(w.temp - 50) / 50;
  return clamp(0.35 * (w.water / 100) + 0.4 * (w.life / 100) + 0.15 * (w.energy / 100) + 0.1 * tempScore, 0, 1);
}

function freshWorld(def, rng) {
  const blobs = [];
  for (let i = 0; i < 26; i += 1) {
    blobs.push({
      angle: rng.next() * Math.PI * 2,
      dist: 0.15 + rng.next() * 0.75,
      size: 14 + rng.next() * 42,
      kind: i % 3,
    });
  }
  return {
    def,
    ...def.start,
    bloomed: false,
    combos: [],
    blobs,
    milestones: {},
  };
}

export function createWorld(seed) {
  const state = {
    seed,
    rng: createRandom(seed),
    worlds: [],
    current: 0,
    comets: [],
    log: createLog(),
    energy: 0, // life energy, the currency upgrades are bought with
    upgrades: { bay: 0, potency: 0, power: 0 },
    selected: 'ice',
    slider: { on: false, x: 0.5 },
    fusionFlash: null,
    banner: null,
    bannerUntil: 0,
    time: 0,
    launched: 0,
  };

  function reset() {
    state.rng = createRandom(state.seed);
    state.worlds = WORLDS.map((def) => freshWorld(def, state.rng));
    state.current = 0;
    state.comets = [];
    state.log = createLog();
    state.energy = 0;
    state.upgrades = { bay: 0, potency: 0, power: 0 };
    state.selected = 'ice';
    state.slider = { on: false, x: 0.5 };
    state.fusionFlash = null;
    state.banner = null;
    state.time = 0;
    state.launched = 0;
  }

  reset();

  function world() {
    return state.worlds[state.current];
  }

  function maxComets() {
    return BASE_MAX_COMETS + state.upgrades.bay;
  }

  function maxSpeed() {
    return BASE_MAX_SPEED + state.upgrades.power * 60;
  }

  function bioLife() {
    return BASE_BIO_LIFE + state.upgrades.potency * 4;
  }

  function bloomedCount() {
    return state.worlds.filter((w) => w.bloomed).length;
  }

  function milestone(w, key) {
    if (w.milestones[key]) return false;
    w.milestones[key] = true;
    state.energy += MILESTONE_REWARD;
    return true;
  }

  /** Apply a comet's (or fusion's) effect to the world it hit. Returns log events. */
  function applyEffect(type, w, events) {
    const def = COMET_TYPES[type];
    let effect = def ? { ...def.effect } : null;
    let label = def ? def.name : type;
    let fusionName = null;
    if (!effect) {
      for (const fusion of Object.values(FUSIONS)) {
        if (fusion.key === type) {
          effect = { ...fusion.effect };
          label = fusion.name;
          fusionName = fusion.key;
          break;
        }
      }
    }
    if (!effect) return;
    if (type.startsWith('twin-')) {
      const base = COMET_TYPES[type.slice(5)];
      effect = {};
      for (const [k, v] of Object.entries(base.effect)) effect[k] = v * TWIN_MULTIPLIER;
      label = `Twin ${base.name}`;
    }
    if (type === 'bio') effect = { life: bioLife() };
    if (effect.tempToward !== undefined) {
      const diff = effect.tempToward - w.temp;
      effect.temp = clamp(diff, -effect.tempPull, effect.tempPull);
      delete effect.tempToward;
      delete effect.tempPull;
    }
    const before = { water: w.water, life: w.life };
    for (const [k, v] of Object.entries(effect)) {
      if (k in w) w[k] = clamp(w[k] + v, 0, 100);
    }
    // Bio seeds only take root where there is water to drink.
    if (type === 'bio' && before.water < 20) {
      w.life = before.life + 3;
      state.log.add('seed-dry', w.def.name, state.rng);
      events.push({ kind: 'seed-dry' });
    }
    if (fusionName) {
      w.combos.push(label);
      state.log.add(`fusion-${fusionName}`, w.def.name, state.rng);
      events.push({ kind: 'fusion', label });
      milestone(w, `fusion-${fusionName}`);
    }
    if (type === 'crystal' || type.startsWith('twin-crystal')) {
      state.log.add('crystal', w.def.name, state.rng);
    }
    if (before.water < 50 && w.water >= 50 && milestone(w, 'rain')) {
      state.log.add('first-rain', w.def.name, state.rng);
      events.push({ kind: 'first-rain' });
    }
    if (before.life <= 0 && w.life > 0 && milestone(w, 'life')) {
      state.log.add('first-life', w.def.name, state.rng);
      events.push({ kind: 'first-life' });
    }
    if (w.temp > 80) {
      state.log.add('overheat', w.def.name, state.rng);
      events.push({ kind: 'overheat' });
    } else if (w.temp < 20) {
      state.log.add('freeze', w.def.name, state.rng);
      events.push({ kind: 'freeze' });
    }
    if (w.stability < 30) {
      state.log.add('unstable', w.def.name, state.rng);
      events.push({ kind: 'unstable' });
    }
  }

  function checkBloom(w, events) {
    if (w.bloomed) return;
    if (w.life >= BLOOM_RULE.life && w.water >= BLOOM_RULE.water
      && w.temp >= BLOOM_RULE.tempMin && w.temp <= BLOOM_RULE.tempMax
      && w.stability >= BLOOM_RULE.stability) {
      w.bloomed = true;
      state.energy += BLOOM_REWARD;
      state.log.add('bloom', w.def.name, state.rng);
      events.push({ kind: 'bloom', world: w.def.name });
      state.banner = `${w.def.name} BLOOMS! +${BLOOM_REWARD} life energy`;
      state.bannerUntil = state.time + 3.5;
      if (bloomedCount() >= MISSION_TARGET) {
        state.banner = `MISSION COMPLETE — ${bloomedCount()} worlds bloom!`;
        state.bannerUntil = state.time + 5;
      }
    }
  }

  /** Launch a comet from the skiff. Angle in radians, speed in px/s. */
  function launchComet(type, angle, speed, events) {
    if (state.comets.length >= maxComets()) return false;
    const v = clamp(speed, 120, maxSpeed());
    state.comets.push({
      type, x: SKIFF.x, y: SKIFF.y,
      vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      age: 0, trail: [], fused: false,
    });
    state.launched += 1;
    if (events) events.push({ kind: 'launch', type });
    return true;
  }

  /** Aim straight at the planet's heart from the skiff. */
  function aimAtPlanet() {
    return Math.atan2(PLANET.y - SKIFF.y, PLANET.x - SKIFF.x);
  }

  function buyUpgrade(key) {
    const def = UPGRADES.find((u) => u.key === key);
    const level = state.upgrades[key];
    if (!def || level >= 2) return false;
    const cost = def.costs[level];
    if (state.energy < cost) return false;
    state.energy -= cost;
    state.upgrades[key] = level + 1;
    return true;
  }

  function step(dt) {
    const events = [];
    state.time += dt;
    if (state.fusionFlash && state.time > state.fusionFlash.until) state.fusionFlash = null;
    if (state.banner && state.time > state.bannerUntil) state.banner = null;
    const w = world();
    const cx = PLANET.x;
    const cy = PLANET.y;
    for (const comet of state.comets) {
      comet.age += dt;
      const dx = cx - comet.x;
      const dy = cy - comet.y;
      const dist = Math.max(30, Math.hypot(dx, dy));
      const accel = Math.min(GRAVITY / (dist * dist), MAX_ACCEL);
      comet.vx += (dx / dist) * accel * dt;
      comet.vy += (dy / dist) * accel * dt;
      comet.x += comet.vx * dt;
      comet.y += comet.vy * dt;
      comet.trail.push({ x: comet.x, y: comet.y });
      if (comet.trail.length > 26) comet.trail.shift();
      comet.hit = dist <= PLANET.r + 6;
      comet.lost = dist > MISS_RADIUS;
    }
    // Mid-flight fusions: two comets that touch become one new comet.
    for (let i = 0; i < state.comets.length; i += 1) {
      for (let j = i + 1; j < state.comets.length; j += 1) {
        const a = state.comets[i];
        const b = state.comets[j];
        if (a.age < 0.12 || b.age < 0.12 || a.done || b.done) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 26) continue;
        let fusedType;
        let label;
        if (a.type === b.type) {
          fusedType = `twin-${a.type}`;
          label = `Twin ${COMET_TYPES[a.type].name}`;
        } else {
          const fusion = FUSIONS[fusionKey(a.type, b.type)];
          fusedType = fusion.key;
          label = fusion.name;
        }
        state.comets.push({
          type: fusedType,
          x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
          vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2,
          age: 0.2, trail: [...a.trail, ...b.trail].slice(-20), fused: true,
        });
        a.done = true;
        b.done = true;
        state.fusionFlash = { label, until: state.time + 2.2 };
        events.push({ kind: 'fusion-made', label });
      }
    }
    const kept = [];
    for (const comet of state.comets) {
      if (comet.done) continue;
      if (comet.hit) {
        applyEffect(comet.type, w, events);
        events.push({ kind: 'impact', type: comet.type });
        checkBloom(w, events);
        continue;
      }
      if (comet.lost) {
        state.log.add('missed', w.def.name, state.rng);
        events.push({ kind: 'missed' });
        continue;
      }
      kept.push(comet);
    }
    state.comets = kept;
    return events;
  }

  /** Warnings on the current world, for the HUD: what is going wrong right now. */
  function warnings() {
    const w = world();
    const out = [];
    if (w.temp > 80) out.push({ level: 'bad', text: `OVERHEATING ${Math.round(w.temp)}° — cool it with Ice` });
    else if (w.temp < 20) out.push({ level: 'bad', text: `FREEZING ${Math.round(w.temp)}° — warm it with Solar` });
    if (w.stability < 30) out.push({ level: 'bad', text: `UNSTABLE AIR ${Math.round(w.stability)} — steady it with Crystal` });
    if (w.water < 15) out.push({ level: 'warn', text: `NO WATER — Bio seeds will not take root` });
    if (out.length === 0) out.push({ level: 'good', text: 'Conditions steady — keep gardening' });
    return out;
  }

  return {
    state, reset, world, step, launchComet, aimAtPlanet, buyUpgrade,
    maxComets, maxSpeed, bioLife, bloomedCount, bloomOf, warnings,
    missionDone: () => bloomedCount() >= MISSION_TARGET,
  };
}
