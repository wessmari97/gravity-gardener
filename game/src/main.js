// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens — star map, play, gallery — with a how-to overlay on
// top of any of them.
//
// ?seed=N fixes the worlds. ?shot=cover|starmap|then-now|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { COMET_ORDER, COMET_TYPES, MISSION_TARGET, PLANET, SKIFF, STEP } from './config.js';
import { createWorld, bloomOf } from './world.js';
import { createInput } from './input.js';
import { createRenderer, LAYOUT, panelButtonRect, typeButtonRect, upgradeRowRect } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const SKIFF_GRAB = 130;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const staged = stageShot(name, world);
  const screen = staged.screen;
  const ui = { howto: staged.howto, cover: staged.cover === true, mouse: { x: 0, y: 0 }, drag: null, aimAngle: null, aimPower: 0 };
  let painted = 0;
  function paint() {
    drawScreen(screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Paint one frame of `screen` from the live state. */
function drawScreen(screen, ui) {
  const state = world.state;
  const r = renderer;
  r.drawBackground(state.time);
  if (screen === 'map') {
    r.drawTopBar(state);
    r.drawMap(state, ui);
  } else if (screen === 'gallery') {
    r.drawTopBar(state);
    r.drawGallery(state);
  } else {
    const w = world.world();
    const bloom = bloomOf(w);
    if (state.slider.on) {
      const splitX = PLANET.x - PLANET.r + state.slider.x * PLANET.r * 2;
      r.drawPlanet(w, 0, { x0: -1000, x1: splitX });
      r.drawPlanet(w, bloom, { x0: splitX, x1: 10000 });
      // The slider seam, its handle and its labels.
      r.ctx.strokeStyle = '#f5ead2';
      r.ctx.lineWidth = 3;
      r.ctx.beginPath();
      r.ctx.moveTo(splitX, PLANET.y - PLANET.r - 14);
      r.ctx.lineTo(splitX, PLANET.y + PLANET.r + 14);
      r.ctx.stroke();
      r.ctx.fillStyle = '#e8b64c';
      r.ctx.beginPath();
      r.ctx.arc(splitX, PLANET.y, 16, 0, Math.PI * 2);
      r.ctx.fill();
      r.ctx.fillStyle = '#2b2118';
      r.ctx.font = '700 15px Georgia, serif';
      r.ctx.textAlign = 'center';
      r.ctx.fillText('◂ ▸', splitX, PLANET.y + 5);
      r.ctx.font = '700 13px Georgia, serif';
      r.ctx.fillStyle = '#f5ead2';
      r.ctx.fillText('THEN — dead', splitX - 70, PLANET.y - PLANET.r - 22);
      r.ctx.fillText('NOW — living', splitX + 70, PLANET.y - PLANET.r - 22);
    } else {
      r.drawPlanet(w, bloom, null);
    }
    r.drawSkiff(state, ui);
    r.drawAim(state, ui);
    r.drawComets(state);
    r.drawTopBar(state);
    r.drawWorldCard(state);
    r.drawLogCard(state);
    r.drawUpgradeCard(state);
    r.drawPanelButtons(state);
    r.drawTypeBar(state);
    r.drawWarnBar(world.warnings());
    r.drawFusionFlash(state);
    r.drawBanner(state);
    if (ui.cover) r.drawCoverCallout();
  }
  if (ui.howto) r.drawHowto();
}

function runGame() {
  const input = createInput(canvas);
  let screen = 'map';
  let howto = false;
  let galleryAt = null;
  let galleryShown = false;
  let dragKind = null; // 'aim' | 'slider' | null, decided when a drag starts

  function ui() {
    return {
      howto,
      mouse: input.mouse,
      drag: input.drag,
      aimAngle: aim.angle,
      aimPower: aim.power,
    };
  }
  const aim = { angle: null, power: 0 };

  function selectWorld(index) {
    world.state.current = index;
    world.state.comets = [];
    world.state.slider.on = false;
    screen = 'play';
    const w = world.world();
    announce(`${w.def.name}. ${w.def.challenge}`);
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (howto) {
        howto = false;
        continue;
      }
      if (screen === 'map') {
        for (const node of LAYOUT.mapNodes) {
          if (Math.hypot(click.x - node.x, click.y - node.y) < node.r + 10) {
            selectWorld(node.index);
            break;
          }
        }
        continue;
      }
      if (screen === 'gallery') {
        for (const b of LAYOUT.galleryButtons) {
          if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
            if (b.id === 'keep') screen = 'map';
            else {
              world.reset();
              screen = 'map';
              galleryShown = false;
              galleryAt = null;
            }
            break;
          }
        }
        continue;
      }
      // Play screen: buttons first, then the slingshot.
      let handled = false;
      COMET_ORDER.forEach((key, i) => {
        const r = typeButtonRect(i);
        if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
          world.state.selected = key;
          announce(`${COMET_TYPES[key].name} comet selected. ${COMET_TYPES[key].blurb}`);
          handled = true;
        }
      });
      if (handled) continue;
      for (let i = 0; i < 3; i += 1) {
        const r = upgradeRowRect(i);
        if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
          const keys = ['bay', 'potency', 'power'];
          if (world.buyUpgrade(keys[i])) announce(`Upgrade bought: ${keys[i]}.`);
          else announce('Not enough life energy yet — bloom a world first.');
          handled = true;
        }
      }
      if (handled) continue;
      for (let i = 0; i < 3; i += 1) {
        const r = panelButtonRect(i);
        if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
          if (i === 0) {
            world.state.slider.on = !world.state.slider.on;
            announce(world.state.slider.on ? 'Then / Now slider on — drag the seam.' : 'Slider off.');
          } else if (i === 1) howto = true;
          else screen = 'map';
          handled = true;
        }
      }
      if (handled) continue;
      // A drag that started at the skiff and pulled far enough is a throw.
      if (click.drag) {
        const d = click.drag;
        const fromSkiff = Math.hypot(d.sx - SKIFF.x, d.sy - SKIFF.y) < SKIFF_GRAB;
        const pull = Math.hypot(d.x - SKIFF.x, d.y - SKIFF.y);
        if (fromSkiff && pull > 25) {
          const angle = Math.atan2(d.y - SKIFF.y, d.x - SKIFF.x);
          const power = Math.max(120, Math.min(world.maxSpeed(), pull / 1.2));
          if (world.launchComet(world.state.selected, angle, power)) {
            announce(`${COMET_TYPES[world.state.selected].name} comet away.`);
          } else {
            announce(`Comet bay is full — wait for the comets in flight to land.`);
          }
        }
      }
    }
  }

  function handleKeys() {
    for (const key of input.takeKeys()) {
      if (key === 'h') {
        howto = !howto;
        continue;
      }
      if (howto) {
        howto = false;
        continue;
      }
      if (key >= '1' && key <= '4') {
        world.state.selected = COMET_ORDER[Number(key) - 1];
        announce(`${COMET_TYPES[world.state.selected].name} comet selected.`);
      } else if (key === 't' && screen === 'play') {
        world.state.slider.on = !world.state.slider.on;
      } else if (key === 'm') {
        screen = 'map';
      } else if (key === 'escape' && screen === 'play') {
        screen = 'map';
      }
    }
  }

  function updateDrag() {
    aim.angle = null;
    aim.power = 0;
    const drag = input.drag;
    if (!drag || screen !== 'play' || howto) {
      dragKind = null;
      return;
    }
    if (dragKind === null) {
      const splitX = PLANET.x - PLANET.r + world.state.slider.x * PLANET.r * 2;
      const nearSlider = world.state.slider.on
        && Math.abs(drag.sx - splitX) < 24
        && Math.abs(drag.sy - PLANET.y) < PLANET.r + 20;
      const nearSkiff = Math.hypot(drag.sx - SKIFF.x, drag.sy - SKIFF.y) < SKIFF_GRAB;
      dragKind = nearSlider ? 'slider' : nearSkiff ? 'aim' : null;
    }
    if (dragKind === 'slider') {
      world.state.slider.x = Math.max(0.05, Math.min(0.95, (drag.x - (PLANET.x - PLANET.r)) / (PLANET.r * 2)));
    } else if (dragKind === 'aim') {
      aim.angle = Math.atan2(drag.y - SKIFF.y, drag.x - SKIFF.x);
      aim.power = Math.max(120, Math.min(world.maxSpeed(), Math.hypot(drag.x - SKIFF.x, drag.y - SKIFF.y) / 1.2));
    }
  }

  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    handleClicks();
    updateDrag();
    while (accumulator >= STEP) {
      if (screen === 'play') {
        const events = world.step(STEP);
        for (const event of events) {
          if (event.kind === 'bloom') {
            announce(`${event.world} blooms!`);
            if (world.missionDone() && !galleryShown) {
              galleryAt = world.state.time + 3;
              galleryShown = true;
            }
          } else if (event.kind === 'fusion') {
            announce(`Fusion! ${event.label}.`);
          }
        }
        if (galleryAt !== null && world.state.time >= galleryAt) {
          screen = 'gallery';
          galleryAt = null;
          announce('Mission complete. The Living Galaxy Gallery.');
        }
      }
      accumulator -= STEP;
    }
    drawScreen(screen, ui());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) input.keysDown.clear();
  });

  announce('Gravity Gardener. Choose a world on the star chart, then drag from the skiff to throw comets.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
