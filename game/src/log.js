// The Gardener's Log: every entry is a short haiku-like line written from a
// real event that just happened in the game, never from a script. The log is
// the game's journal — and its memory of what was found on each world.
const LINES = {
  'first-rain': [
    'First rain in 9,000 years — {w} drinks the sky.',
    'Clouds gather, break, and fall — {w} tastes rain at last.',
  ],
  'first-life': [
    'A green shoot opens where only dust slept.',
    'Something alive, at last — a leaf on {w}.',
  ],
  bloom: [
    '{w} breathes again — gardens under alien stars.',
    'The world is awake. {w} blooms, and I wept a little.',
    '{w} wakes green — rivers run where dust lay.',
  ],
  'fusion-ocean': ['Ice kisses seed — an ocean blooms below.'],
  'fusion-climate': ['Fire and frost agree — the air turns mild.'],
  'fusion-crust': ['Crystal roots hum — the ground holds power now.'],
  'fusion-glacier': ['A white shelf calves into a newborn sea.'],
  'fusion-verdant': ['Sunlight feeds the green — the fields explode.'],
  'fusion-reef': ['A reef of light grows where the rock was bare.'],
  'fusion-twin': ['Two become one — a heavy comet, twice the gift.'],
  overheat: [
    'Too much sun! {w} sweats; the gardens wilt.',
    'The heat bites — I must cool {w} or lose it.',
  ],
  freeze: [
    'The cold bites deep — {w} shivers in frost.',
    'Frost creeps back. {w} needs warmth, not more ice.',
  ],
  unstable: ['The sky unravels — {w} needs crystal to hold.'],
  missed: ['A comet wanders off, lost to the dark.'],
  'seed-dry': ['Seeds on dust just blow away. Water first.'],
  crystal: ['Crystal roots hum — the ground holds steady.'],
  launch: [],
};

/** A log that keeps the newest lines first and remembers one haiku per world. */
export function createLog() {
  return {
    lines: [],
    byWorld: {},
    used: {},
    sol: 0,
    add(kind, worldName, rng) {
      const bank = LINES[kind];
      if (!bank || bank.length === 0) return null;
      // The gallery shows one remembered line per world, so the same
      // template must not repeat across worlds: track which bank variant
      // each kind already used and walk from a random start to the first
      // unused one. (Comparing finished lines cannot work — the world name
      // inside them always differs.) One rng draw per call either way, so
      // the seeded run stays deterministic.
      const used = (this.used[kind] ??= new Set());
      const start = Math.floor(rng.next() * bank.length);
      let at = start;
      for (let i = 0; i < bank.length; i += 1) {
        at = (start + i) % bank.length;
        if (!used.has(at)) break;
      }
      used.add(at);
      const text = bank[at].replaceAll('{w}', worldName);
      this.sol += 1;
      const entry = { sol: this.sol, kind, text, world: worldName };
      this.lines.unshift(entry);
      if (this.lines.length > 40) this.lines.length = 40;
      if (kind === 'bloom' || kind === 'first-life' || kind === 'first-rain') {
        this.byWorld[worldName] = text;
      }
      return entry;
    },
  };
}
