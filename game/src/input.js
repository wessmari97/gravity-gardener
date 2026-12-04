// Input: mouse and keyboard, nothing else. The game polls this once a frame:
// where the pointer is, whether a drag is in progress, which clicks landed
// since last frame, and which keys were pressed since last frame.
export function createInput(canvas) {
  const input = {
    mouse: { x: 0, y: 0, down: false },
    drag: null, // {sx, sy, x, y} while the player pulls the slingshot
    clicks: [],
    keys: [],
    keysDown: new Set(),
  };

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = point(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.drag = { sx: p.x, sy: p.y, x: p.x, y: p.y };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = point(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    if (input.drag) {
      input.drag.x = p.x;
      input.drag.y = p.y;
    }
  });
  function endDrag(event) {
    const p = point(event);
    if (input.drag) {
      input.drag.x = p.x;
      input.drag.y = p.y;
      input.clicks.push({ x: p.x, y: p.y, drag: input.drag });
      input.drag = null;
    }
    input.mouse.down = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.push(event.key.toLowerCase());
    input.keysDown.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keysDown.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keysDown.clear();
    input.drag = null;
    input.mouse.down = false;
  });

  input.takeClicks = () => {
    const out = input.clicks;
    input.clicks = [];
    return out;
  };
  input.takeKeys = () => {
    const out = input.keys;
    input.keys = [];
    return out;
  };
  return input;
}
