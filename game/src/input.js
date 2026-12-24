// Keyboard and mouse input: movement keys, action key, map toggle, pointer steering.

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'sprint',
  KeyE: 'use',
  KeyM: 'map',
  Tab: 'map',
  Escape: 'back',
  Enter: 'confirm',
  KeyR: 'reset',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, down: false, clicked: false, dragX: 0, dragY: 0, dragged: false };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Tab' || event.code === 'Space' || event.repeat) event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  });

  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  });

  window.addEventListener('blur', () => held.clear());

  const setPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };

  canvas.addEventListener('pointerdown', (event) => {
    setPointer(event);
    pointer.down = true;
    pointer.clicked = true;
    pointer.dragX = 0;
    pointer.dragY = 0;
    pointer.dragged = false;
    canvas.setPointerCapture?.(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    const px = pointer.x;
    const py = pointer.y;
    setPointer(event);
    if (pointer.down) {
      pointer.dragX += pointer.x - px;
      pointer.dragY += pointer.y - py;
      if (Math.abs(pointer.dragX) + Math.abs(pointer.dragY) > 8) pointer.dragged = true;
    }
  });

  const release = () => {
    pointer.down = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    pointer,
    isDown: (action) => held.has(action),
    wasPressed: (action) => pressed.has(action),
    axis() {
      const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const y = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    takeClick() {
      if (!pointer.clicked) return null;
      pointer.clicked = false;
      return { x: pointer.x, y: pointer.y, dragged: pointer.dragged, dragX: pointer.dragX, dragY: pointer.dragY };
    },
    endFrame() {
      pressed.clear();
    },
  };
}
