// Gravity Gardener — everything the eye sees. One job: paint the state onto
// the canvas. Watercolor storybook planets on deep indigo space, cream paper
// panels, and every number labelled with what it means and why it matters.
import { COMET_ORDER, COMET_TYPES, FUSIONS, MISSION_TARGET, PLANET, SKIFF, UPGRADES, VIEW_H, VIEW_W, WAITING_LINES, WORLDS } from './config.js';
import { bloomOf } from './world.js';
import { createRandom } from './random.js';

const CREAM = '#f5ead2';
const INK = '#2b2118';
const GOLD = '#e8b64c';
const INDIGO = '#17143a';
const PANEL = 'rgba(245, 234, 210, 0.96)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapLines(ctx, str, maxW) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function wrapText(ctx, str, x, y, maxW, lineHeight, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const lines = wrapLines(ctx, str, maxW);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return lines.length;
}

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(43,33,24,0.18)') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.01) {
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

// Fixed geometry every screen shares, exported so main.js can hit-test clicks.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: VIEW_W, h: 58 },
  typeBar: { x: 16, y: 728, w: 872, h: 60 },
  warnBar: { x: 16, y: 692, w: 872, h: 30 },
  panel: { x: 906, y: 66, w: 358, h: 724 },
  mapNodes: WORLDS.map((def) => ({ x: def.map.x, y: def.map.y, r: 52, index: WORLDS.indexOf(def) })),
  galleryButtons: [
    { id: 'keep', label: 'Keep Gardening', x: 440, y: 716, w: 180, h: 44 },
    { id: 'again', label: 'Play Again', x: 660, y: 716, w: 180, h: 44 },
  ],
};

export function typeButtonRect(i) {
  const b = LAYOUT.typeBar;
  const w = (b.w - 12 * 3) / 4;
  return { x: b.x + i * (w + 12), y: b.y, w, h: b.h };
}

export function upgradeRowRect(i) {
  return { x: 922, y: 492 + i * 64, w: 326, h: 56 };
}

export function panelButtonRect(i) {
  return { x: 922 + i * 112, y: 742, w: 102, h: 40 };
}

function cometColor(type) {
  if (COMET_TYPES[type]) return COMET_TYPES[type].color;
  for (const fusion of Object.values(FUSIONS)) {
    if (fusion.key === type) return fusion.color;
  }
  if (type.startsWith('twin-')) return COMET_TYPES[type.slice(5)].color;
  return '#ffffff';
}

function cometName(type) {
  if (COMET_TYPES[type]) return COMET_TYPES[type].name;
  for (const fusion of Object.values(FUSIONS)) {
    if (fusion.key === type) return fusion.name;
  }
  if (type.startsWith('twin-')) return `Twin ${COMET_TYPES[type.slice(5)].name}`;
  return type;
}

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  const decor = createRandom(20261204);
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({ x: decor.next() * VIEW_W, y: decor.next() * VIEW_H, r: 0.6 + decor.next() * 1.7, tw: decor.next() * 6.28 });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: decor.next() * VIEW_W, y: decor.next() * VIEW_H,
      r: 140 + decor.next() * 220,
      color: decor.pick(['#3b2a6b', '#1f4a5e', '#5e2a4a', '#2a3a6b']),
    });
  }

  function drawBackground(time) {
    ctx.fillStyle = INDIGO;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const n of nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(23,20,58,0)');
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of stars) {
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 0.8 + s.tw);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The planet, painted watercolor-style. `bloom` 0 = dead, 1 = fully alive. */
  function drawPlanet(w, bloom, clip) {
    const { x, y, r } = PLANET;
    ctx.save();
    if (clip) {
      ctx.beginPath();
      ctx.rect(clip.x0, 0, clip.x1 - clip.x0, VIEW_H);
      ctx.clip();
    }
    // Dead rock first.
    const dead = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    dead.addColorStop(0, w.def.dead[2]);
    dead.addColorStop(0.55, w.def.dead[0]);
    dead.addColorStop(1, w.def.dead[1]);
    ctx.fillStyle = dead;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Cracks and dust of the dead world, fading as it heals.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    for (const b of w.blobs) {
      const bx = x + Math.cos(b.angle) * b.dist * r;
      const by = y + Math.sin(b.angle) * b.dist * r;
      ctx.globalAlpha = (1 - bloom) * 0.55;
      ctx.fillStyle = b.kind === 0 ? '#3a2c20' : '#4a3a28';
      ctx.beginPath();
      ctx.ellipse(bx, by, b.size, b.size * 0.55, b.angle, 0, Math.PI * 2);
      ctx.fill();
    }
    // Oceans, green and clouds of the living world, growing with the bloom.
    for (const b of w.blobs) {
      const bx = x + Math.cos(b.angle) * b.dist * r;
      const by = y + Math.sin(b.angle) * b.dist * r;
      if (b.kind === 0) {
        ctx.globalAlpha = bloom * 0.85;
        ctx.fillStyle = w.def.living[0];
        ctx.beginPath();
        ctx.ellipse(bx, by, b.size * (0.7 + bloom * 0.5), b.size * 0.45, b.angle, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 1) {
        ctx.globalAlpha = bloom * 0.85;
        ctx.fillStyle = w.def.living[1];
        ctx.beginPath();
        ctx.ellipse(bx, by, b.size * 0.8, b.size * 0.5, b.angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (bloom > 0.25) {
      ctx.globalAlpha = (bloom - 0.25) * 0.55;
      ctx.fillStyle = '#ffffff';
      for (const b of w.blobs) {
        if (b.kind !== 2) continue;
        const bx = x + Math.cos(b.angle) * b.dist * r;
        const by = y - r * 0.5 + Math.sin(b.angle) * r * 0.4;
        ctx.beginPath();
        ctx.ellipse(bx, by, b.size * 0.9, b.size * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // City lights when life is strong.
    if (w.life > 60) {
      ctx.globalAlpha = (w.life - 60) / 40;
      ctx.fillStyle = '#ffe9a0';
      for (let i = 0; i < 14; i += 1) {
        const b = w.blobs[i];
        const lx = x + Math.cos(b.angle + 1.3) * b.dist * r * 0.9;
        const ly = y + Math.sin(b.angle + 1.3) * b.dist * r * 0.9;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.restore();
    // Atmosphere rim.
    ctx.strokeStyle = bloom > 0.5 ? 'rgba(143,216,255,0.85)' : 'rgba(232,182,76,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.stroke();
    // Name plate under the planet.
    text(ctx, w.def.name.toUpperCase(), x, y + r + 34, '700 24px Georgia, serif', CREAM, 'center');
    text(ctx, w.bloomed ? '★ BLOOMED — a living world ★' : `Bloom ${Math.round(bloom * 100)}% — ${w.def.tag}`, x, y + r + 58, '15px Georgia, serif', w.bloomed ? '#8fe388' : GOLD, 'center');
  }

  /** The gardener's skiff — a little ship that throws the comets. */
  function drawSkiff(state, ui) {
    const bob = Math.sin(state.time * 2) * 4;
    const angle = ui.aimAngle !== null && ui.aimAngle !== undefined ? ui.aimAngle : -0.6;
    ctx.save();
    ctx.translate(SKIFF.x, SKIFF.y + bob);
    ctx.rotate(angle);
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8fd8ff';
    ctx.beginPath();
    ctx.arc(4, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, 'THE SKIFF — drag to aim, release to throw', SKIFF.x, SKIFF.y + 34 + bob, '13px Georgia, serif', CREAM, 'center');
  }

  function drawComets(state) {
    for (const comet of state.comets) {
      ctx.strokeStyle = cometColor(comet.type);
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.beginPath();
      comet.trail.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
      const size = comet.fused ? 13 : 10;
      ctx.shadowColor = cometColor(comet.type);
      ctx.shadowBlur = 16;
      ctx.fillStyle = cometColor(comet.type);
      ctx.beginPath();
      ctx.arc(comet.x, comet.y, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(comet.x - 3, comet.y - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (comet.fused) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, size + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      text(ctx, cometName(comet.type), comet.x, comet.y - size - 8, '700 12px Georgia, serif', '#ffffff', 'center');
    }
  }

  /** The dotted gravity preview while the player pulls the slingshot. */
  function drawAim(state, ui) {
    if (!ui.drag || ui.aimAngle === null || ui.aimAngle === undefined) return;
    const speed = ui.aimPower;
    let px = SKIFF.x;
    let py = SKIFF.y;
    let vx = Math.cos(ui.aimAngle) * speed;
    let vy = Math.sin(ui.aimAngle) * speed;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 70; i += 1) {
      const dx = PLANET.x - px;
      const dy = PLANET.y - py;
      const dist = Math.max(30, Math.hypot(dx, dy));
      const accel = Math.min(1.1e7 / (dist * dist), 620);
      vx += (dx / dist) * accel * (1 / 60);
      vy += (dy / dist) * accel * (1 / 60);
      px += vx * (1 / 60);
      py += vy * (1 / 60);
      if (i % 3 === 0) {
        ctx.globalAlpha = 0.9 - (i / 70) * 0.6;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Math.hypot(px - PLANET.x, py - PLANET.y) < PLANET.r) break;
    }
    ctx.globalAlpha = 1;
    text(ctx, `Power ${Math.round(speed)} — ${cometName(state.selected)} comet`, SKIFF.x + 120, SKIFF.y - 60, '700 15px Georgia, serif', GOLD, 'center');
  }

  /**
   * The cover's teaching strip, drawn only for the cover screenshot: the
   * twist in one line, the whole game as three numbered steps, and one
   * fusion worked out in numbers — the recipe and payoff the staged frame
   * below it is showing live (an Ice and a Solar comet, fused mid-flight).
   */
  function drawCoverCallout() {
    const fusion = FUSIONS['ice+solar'];
    ctx.fillStyle = 'rgba(10,8,30,0.9)';
    rr(ctx, 16, 66, 872, 92, 10);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    rr(ctx, 16, 66, 872, 92, 10);
    ctx.stroke();
    text(ctx, '✦ THE TWIST — comets fuse mid-flight', 32, 96, '700 22px Georgia, serif', GOLD);
    text(ctx, '1  SLING a comet from the skiff   ·   2  FUSE two comets in mid-air   ·   3  WATCH the dead world bloom', 32, 124, '15px Georgia, serif', CREAM);
    text(ctx, `Ice + Solar = ${fusion.name}: ${fusion.blurb}`, 32, 148, '700 14px Georgia, serif', fusion.color);
  }

  return {
    ctx, drawBackground, drawPlanet, drawSkiff, drawComets, drawAim,
    drawTopBar, drawWorldCard, drawLogCard, drawUpgradeCard, drawPanelButtons,
    drawTypeBar, drawWarnBar, drawFusionFlash, drawBanner, drawMap, drawGallery, drawHowto, drawCoverCallout,
  };

  // ---- Top bar, panels and screens (defined below, hoisted by closure) ----
  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(10, 8, 30, 0.92)';
    ctx.fillRect(0, 0, VIEW_W, 58);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 58, VIEW_W, 2);
    text(ctx, '🌱 GRAVITY GARDENER', 18, 26, '700 22px Georgia, serif', CREAM);
    const done = state.worlds.filter((w) => w.bloomed).length;
    text(ctx, `MISSION — Bloom ${MISSION_TARGET} worlds before the light fades  ·  ${done} of ${MISSION_TARGET} bloomed`, 18, 47, '14px Georgia, serif', GOLD);
    for (let i = 0; i < MISSION_TARGET; i += 1) {
      ctx.fillStyle = i < done ? '#8fe388' : 'rgba(245,234,210,0.25)';
      ctx.beginPath();
      ctx.arc(560 + i * 22, 42, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    const w = state.worlds[state.current];
    const chips = [
      { label: 'WATER', value: `${Math.round(w.water)}`, why: 'oceans' },
      { label: 'LIFE', value: `${Math.round(w.life)}`, why: 'green' },
      { label: 'ENERGY', value: `${Math.round(w.energy)}`, why: 'warmth' },
      { label: 'TEMP', value: `${Math.round(w.temp)}°`, why: 'mild is 35–65°' },
      { label: '✦ LIFE ENERGY', value: `${state.energy}`, why: 'buys upgrades' },
    ];
    let x = 660;
    for (const chip of chips) {
      text(ctx, chip.label, x, 22, '11px Georgia, serif', 'rgba(245,234,210,0.65)');
      text(ctx, chip.value, x, 46, '700 20px Georgia, serif', CREAM);
      x += 118;
    }
  }

  function drawWorldCard(state) {
    const p = LAYOUT.panel;
    const w = state.worlds[state.current];
    const bloom = bloomOf(w);
    ctx.fillStyle = PANEL;
    rr(ctx, p.x, p.y, p.w, 128, 14);
    ctx.fill();
    text(ctx, w.def.name.toUpperCase(), p.x + 16, p.y + 28, '700 20px Georgia, serif', INK);
    text(ctx, w.def.tag, p.x + 16, p.y + 48, '12px Georgia, serif', '#7a5a2a');
    wrapText(ctx, w.def.challenge, p.x + 16, p.y + 68, p.w - 32, 17, '14px Georgia, serif', INK);
    bar(ctx, p.x + 16, p.y + 104, p.w - 32, 12, bloom, '#4fae62');
    text(ctx, `Bloom ${Math.round(bloom * 100)}% — needs Life ≥ 65, Water ≥ 45, mild temp, steady air`, p.x + 16, p.y + 122, '12px Georgia, serif', INK);
  }

  function drawLogCard(state) {
    const p = LAYOUT.panel;
    const y0 = p.y + 140;
    ctx.fillStyle = PANEL;
    rr(ctx, p.x, y0, p.w, 232, 14);
    ctx.fill();
    text(ctx, "GARDENER'S LOG — a journal, not a score", p.x + 16, y0 + 26, '700 16px Georgia, serif', INK);
    text(ctx, 'Every line below was written by something that just happened.', p.x + 16, y0 + 46, '12px Georgia, serif', '#7a5a2a');
    const lines = state.log.lines.slice(0, 5);
    if (lines.length === 0) {
      text(ctx, 'Nothing yet — throw a comet and the log will write itself.', p.x + 16, y0 + 80, 'italic 14px Georgia, serif', '#5a4a38');
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x, y0, p.w, 232);
    ctx.clip();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let y = y0 + 72;
    for (const entry of lines) {
      ctx.font = '14px Georgia, serif';
      const wrapped = wrapLines(ctx, `Sol ${entry.sol} — ${entry.text}`, p.w - 48);
      ctx.fillStyle = '#8a6a2a';
      ctx.fillText(`Sol ${entry.sol}`, p.x + 16, y);
      ctx.fillStyle = INK;
      const first = wrapped[0].replace(/^Sol \d+ — /, '');
      ctx.fillText(first, p.x + 66, y);
      for (let i = 1; i < wrapped.length; i += 1) {
        y += 17;
        ctx.fillText(wrapped[i], p.x + 66, y);
      }
      y += 21;
    }
    ctx.restore();
  }

  function drawUpgradeCard(state) {
    const p = LAYOUT.panel;
    const y0 = p.y + 384;
    ctx.fillStyle = PANEL;
    rr(ctx, p.x, y0, p.w, 272, 14);
    ctx.fill();
    text(ctx, 'UPGRADES — bought with ✦ life energy', p.x + 16, y0 + 26, '700 16px Georgia, serif', INK);
    UPGRADES.forEach((def, i) => {
      const r = upgradeRowRect(i);
      const level = state.upgrades[def.key];
      const maxed = level >= 2;
      const cost = maxed ? null : def.costs[level];
      ctx.fillStyle = maxed ? 'rgba(79,174,98,0.18)' : 'rgba(43,33,24,0.08)';
      rr(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      text(ctx, def.name, r.x + 12, r.y + 20, '700 15px Georgia, serif', INK);
      text(ctx, def.levels[level], r.x + 12, r.y + 40, '13px Georgia, serif', '#5a4a38');
      for (let s = 0; s < 2; s += 1) {
        ctx.fillStyle = s < level ? '#4fae62' : 'rgba(43,33,24,0.25)';
        ctx.beginPath();
        ctx.arc(r.x + 200 + s * 18, r.y + 16, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (maxed) {
        text(ctx, 'MAX', r.x + r.w - 52, r.y + 32, '700 14px Georgia, serif', '#4fae62');
      } else {
        const afford = state.energy >= cost;
        ctx.fillStyle = afford ? GOLD : 'rgba(43,33,24,0.25)';
        rr(ctx, r.x + r.w - 92, r.y + 12, 80, 32, 8);
        ctx.fill();
        text(ctx, `BUY ${cost}✦`, r.x + r.w - 52, r.y + 33, '700 13px Georgia, serif', afford ? INK : '#8a7a6a', 'center');
      }
    });
    text(ctx, 'Upgrades stay with you across all five worlds.', p.x + 16, y0 + 254, '12px Georgia, serif', '#7a5a2a');
  }

  function drawPanelButtons(state) {
    const labels = ['★ THEN / NOW', '? HOW TO', '✦ STAR MAP'];
    labels.forEach((label, i) => {
      const r = panelButtonRect(i);
      const active = i === 0 && state.slider.on;
      ctx.fillStyle = active ? GOLD : 'rgba(245,234,210,0.16)';
      rr(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.5;
      rr(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.stroke();
      text(ctx, label, r.x + r.w / 2, r.y + 26, '700 13px Georgia, serif', active ? INK : CREAM, 'center');
    });
  }

  function drawTypeBar(state) {
    const b = LAYOUT.typeBar;
    COMET_ORDER.forEach((key, i) => {
      const def = COMET_TYPES[key];
      const r = typeButtonRect(i);
      const selected = state.selected === key;
      // Nearly opaque, so the starfield behind the bar cannot show through
      // the buttons and speckle a letter — a star once sat on the Crystal
      // card's "S" and read as a black square at thumbnail size.
      ctx.fillStyle = selected ? def.color : 'rgba(28,24,46,0.94)';
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3;
        rr(ctx, r.x, r.y, r.w, r.h, 12);
        ctx.stroke();
      }
      ctx.fillStyle = selected ? INK : def.color;
      ctx.beginPath();
      ctx.arc(r.x + 24, r.y + 22, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${def.name}  [${def.keyLabel}]`, r.x + 42, r.y + 27, '700 16px Georgia, serif', selected ? INK : CREAM);
      text(ctx, def.blurb, r.x + 42, r.y + 48, '13px Georgia, serif', selected ? 'rgba(43,33,24,0.75)' : 'rgba(245,234,210,0.7)');
    });
  }

  function drawWarnBar(warns) {
    const b = LAYOUT.warnBar;
    const first = warns[0];
    if (!first) return;
    ctx.fillStyle = first.level === 'bad' ? 'rgba(198,64,48,0.92)' : first.level === 'warn' ? 'rgba(232,182,76,0.92)' : 'rgba(79,174,98,0.92)';
    rr(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    text(ctx, `⚠ ${first.text}`, b.x + 14, b.y + 20, '700 14px Georgia, serif', first.level === 'good' ? INK : '#ffffff');
  }

  function drawFusionFlash(state) {
    if (!state.fusionFlash) return;
    const cx = 450;
    const cy = 210;
    ctx.fillStyle = 'rgba(10,8,30,0.85)';
    rr(ctx, cx - 250, cy - 34, 500, 68, 14);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    rr(ctx, cx - 250, cy - 34, 500, 68, 14);
    ctx.stroke();
    text(ctx, `✦ FUSION — ${state.fusionFlash.label} ✦`, cx, cy - 6, '700 22px Georgia, serif', GOLD, 'center');
    text(ctx, 'Two comets became one — a brand-new effect', cx, cy + 20, '14px Georgia, serif', CREAM, 'center');
  }

  function drawBanner(state) {
    if (!state.banner) return;
    ctx.fillStyle = 'rgba(79,174,98,0.95)';
    rr(ctx, 250, 66, 400, 40, 12);
    ctx.fill();
    text(ctx, state.banner, 450, 92, '700 17px Georgia, serif', '#ffffff', 'center');
  }

  function drawMap(state, ui) {
    text(ctx, 'THE STAR CHART — five worlds, five problems', 40, 110, '700 28px Georgia, serif', CREAM);
    text(ctx, `Mission: bloom ${MISSION_TARGET} worlds · ${state.worlds.filter((w) => w.bloomed).length} bloomed · ✦ ${state.energy} life energy`, 40, 140, '16px Georgia, serif', GOLD);
    // Dotted routes between the worlds, in chart order.
    ctx.strokeStyle = 'rgba(232,182,76,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    WORLDS.forEach((def, i) => {
      if (i === 0) ctx.moveTo(def.map.x, def.map.y);
      else ctx.lineTo(def.map.x, def.map.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    WORLDS.forEach((def, i) => {
      const w = state.worlds[i];
      const bloom = bloomOf(w);
      const node = LAYOUT.mapNodes[i];
      const hovered = ui.mouse && Math.hypot(ui.mouse.x - node.x, ui.mouse.y - node.y) < node.r + 8;
      ctx.save();
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r + (hovered ? 6 : 0), 0, Math.PI * 2);
      ctx.clip();
      const g = ctx.createRadialGradient(node.x - 14, node.y - 16, 4, node.x, node.y, node.r + 6);
      g.addColorStop(0, w.bloomed ? def.living[2] : def.dead[2]);
      g.addColorStop(0.6, w.bloomed ? def.living[0] : def.dead[0]);
      g.addColorStop(1, w.bloomed ? def.living[1] : def.dead[1]);
      ctx.fillStyle = g;
      ctx.fillRect(node.x - node.r - 8, node.y - node.r - 8, (node.r + 8) * 2, (node.r + 8) * 2);
      ctx.globalAlpha = bloom * 0.8;
      ctx.fillStyle = def.living[0];
      ctx.beginPath();
      ctx.ellipse(node.x - 10, node.y + 12, 30, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
      ctx.strokeStyle = w.bloomed ? '#8fe388' : GOLD;
      ctx.lineWidth = hovered ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r + (hovered ? 6 : 0), 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, def.name.toUpperCase(), node.x, node.y + node.r + 24, '700 18px Georgia, serif', CREAM, 'center');
      text(ctx, w.bloomed ? '★ BLOOMED' : bloom > 0.05 ? `Bloom ${Math.round(bloom * 100)}%` : 'Dead — needs you', node.x, node.y + node.r + 46, '14px Georgia, serif', w.bloomed ? '#8fe388' : GOLD, 'center');
      text(ctx, def.tag, node.x, node.y + node.r + 66, '12px Georgia, serif', 'rgba(245,234,210,0.65)', 'center');
      text(ctx, def.problem, node.x, node.y + node.r + 86, '700 13px Georgia, serif', 'rgba(245,234,210,0.9)', 'center');
    });
    text(ctx, 'Click a world to garden it  ·  Drag comets from the skiff  ·  Fuse them mid-flight for new effects', 640, 740, '15px Georgia, serif', CREAM, 'center');
    text(ctx, 'Then / Now slider (T) shows any world dead beside living — the change is the point.', 640, 766, '14px Georgia, serif', 'rgba(245,234,210,0.7)', 'center');
  }

  function drawGallery(state) {
    text(ctx, 'THE LIVING GALAXY GALLERY', 640, 110, '700 30px Georgia, serif', CREAM, 'center');
    const done = state.worlds.filter((w) => w.bloomed).length;
    text(ctx, done >= MISSION_TARGET
      ? `Mission complete — ${done} worlds bloom, and the galaxy remembers what you grew.`
      : `The galaxy so far — ${done} of ${MISSION_TARGET} worlds bloomed. Keep gardening to finish the mission.`, 640, 142, '16px Georgia, serif', GOLD, 'center');
    const cardW = 232;
    const gap = 16;
    const x0 = (VIEW_W - (cardW * 5 + gap * 4)) / 2;
    state.worlds.forEach((w, i) => {
      const x = x0 + i * (cardW + gap);
      const y = 168;
      const bloom = bloomOf(w);
      ctx.fillStyle = PANEL;
      rr(ctx, x, y, cardW, 500, 14);
      ctx.fill();
      // Mini planet.
      const px = x + cardW / 2;
      const py = y + 78;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 52, 0, Math.PI * 2);
      ctx.clip();
      const g = ctx.createRadialGradient(px - 18, py - 20, 6, px, py, 56);
      g.addColorStop(0, w.bloomed ? w.def.living[2] : w.def.dead[2]);
      g.addColorStop(0.6, w.bloomed ? w.def.living[0] : w.def.dead[0]);
      g.addColorStop(1, w.bloomed ? w.def.living[1] : w.def.dead[1]);
      ctx.fillStyle = g;
      ctx.fillRect(px - 56, py - 56, 112, 112);
      ctx.globalAlpha = bloom * 0.85;
      ctx.fillStyle = w.def.living[1];
      ctx.beginPath();
      ctx.ellipse(px - 8, py + 14, 30, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
      ctx.strokeStyle = w.bloomed ? '#4fae62' : GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 54, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, w.def.name.toUpperCase(), px, y + 168, '700 17px Georgia, serif', INK, 'center');
      text(ctx, w.bloomed ? '★ BLOOMED' : `Bloom ${Math.round(bloom * 100)}%`, px, y + 190, '14px Georgia, serif', w.bloomed ? '#3d8b37' : '#7a5a2a', 'center');
      const haiku = state.log.byWorld[w.def.name] || WAITING_LINES[w.def.key];
      ctx.font = 'italic 14px Georgia, serif';
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const lines = wrapLines(ctx, `“${haiku}”`, cardW - 32);
      lines.forEach((line, li) => ctx.fillText(line, x + 16, y + 216 + li * 18));
      const combos = w.combos.length > 0 ? [...new Set(w.combos)].join(', ') : 'No fusions yet';
      text(ctx, 'Comet fusions used:', x + 16, y + 320, '700 12px Georgia, serif', '#7a5a2a');
      wrapText(ctx, combos, x + 16, y + 340, cardW - 32, 17, '13px Georgia, serif', INK);
      bar(ctx, x + 16, y + 420, cardW - 32, 10, bloom, '#4fae62');
      text(ctx, `Water ${Math.round(w.water)} · Life ${Math.round(w.life)} · Energy ${Math.round(w.energy)}`, x + 16, y + 452, '12px Georgia, serif', INK);
    });
    text(ctx, `Comets thrown: ${state.launched}  ·  Life energy banked: ✦ ${state.energy}  ·  Log lines written: ${state.log.lines.length}`, 640, 700, '15px Georgia, serif', CREAM, 'center');
    LAYOUT.galleryButtons.forEach((b) => {
      ctx.fillStyle = GOLD;
      rr(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      text(ctx, b.label, b.x + b.w / 2, b.y + 28, '700 16px Georgia, serif', INK, 'center');
    });
  }

  function drawHowto() {
    ctx.fillStyle = 'rgba(10,8,30,0.82)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const x = 190;
    const y = 70;
    const w = 900;
    const h = 660;
    ctx.fillStyle = PANEL;
    rr(ctx, x, y, w, h, 18);
    ctx.fill();
    text(ctx, 'HOW TO GARDEN A GALAXY', x + 36, y + 46, '700 26px Georgia, serif', INK);
    text(ctx, 'Dead worlds wait. You are the gardener — throw comets, fuse them, and watch rock turn to garden.', x + 36, y + 72, '15px Georgia, serif', '#5a4a38');
    let cy = y + 108;
    text(ctx, 'THE JOB', x + 36, cy, '700 15px Georgia, serif', '#7a5a2a');
    wrapText(ctx, `Bloom ${MISSION_TARGET} of the 5 worlds: raise Life to 65, Water to 45, keep the temperature mild (35–65°) and the air steady (≥ 40). A bloomed world pays ✦ 25 life energy for upgrades.`, x + 36, cy + 22, w - 72, 19, '15px Georgia, serif', INK);
    cy += 92;
    text(ctx, 'THE COMETS — drag from the skiff, release to throw', x + 36, cy, '700 15px Georgia, serif', '#7a5a2a');
    cy += 24;
    COMET_ORDER.forEach((key) => {
      const def = COMET_TYPES[key];
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(x + 46, cy + 6, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${def.name} [${def.keyLabel}] — ${def.blurb}`, x + 64, cy + 11, '15px Georgia, serif', INK);
      cy += 26;
    });
    cy += 8;
    text(ctx, 'COMET ALCHEMY — two comets that touch mid-flight fuse into something new', x + 36, cy, '700 15px Georgia, serif', '#7a5a2a');
    cy += 24;
    const recipes = [
      'Ice + Solar = Balanced Climate — water, energy, mild air',
      'Ice + Bio = Ocean Bloom — seas where there was dust',
      'Solar + Crystal = Energy Crust — power in the ground',
      'Ice + Crystal = Glacier Shelf — water and steady skies',
      'Solar + Bio = Verdant Burst — light feeds the green',
      'Bio + Crystal = Living Reef — life rooted in stone',
    ];
    recipes.forEach((r) => {
      text(ctx, `✦ ${r}`, x + 36, cy, '15px Georgia, serif', INK);
      cy += 24;
    });
    cy += 8;
    text(ctx, 'RISKS — the gardener optimizes, not just collects', x + 36, cy, '700 15px Georgia, serif', '#7a5a2a');
    cy += 24;
    wrapText(ctx, 'Too much Solar overheats the world; too much Ice freezes it; thin air unravels without Crystal; a comet that misses the pull is lost to the dark. Bio seeds need water — sow on dust and they blow away.', x + 36, cy, w - 72, 19, '15px Georgia, serif', INK);
    cy += 66;
    text(ctx, 'CONTROLS — mouse drag: aim & throw  ·  1–4: pick a comet  ·  T: Then / Now slider  ·  M: star map  ·  H: this help', x + 36, cy, '700 14px Georgia, serif', '#7a5a2a');
    text(ctx, 'Press H or click anywhere to close.', x + 36, y + h - 24, 'italic 14px Georgia, serif', '#5a4a38');
  }
}
