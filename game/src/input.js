// input.js — keyboard + mouse state for ECHO ARENA.
// One object owns every key and the pointer, so the game loop and the echo
// recorder both read the same snapshot each tick.
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    dash: false,
    burst: false,
    pause: false,
    restart: false,
    mute: false,
    confirm: false,
    digit: 0,
    mouseX: 480,
    mouseY: 320,
    mouseDown: false,
    mouseRight: false,
    keysDown: {},
  };
}

const KEY_MAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'fire',
  ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyQ: 'burst',
  KeyP: 'pause', Escape: 'pause',
  KeyR: 'restart',
  KeyM: 'mute',
  Enter: 'confirm',
};

// Snapshot of the controls that the echo recorder stores each tick.
export function snapshotControls(input) {
  return {
    up: input.up, down: input.down, left: input.left, right: input.right,
    fire: input.fire || input.mouseDown,
    dash: input.dash || input.mouseRight,
    mx: input.mouseX, my: input.mouseY,
  };
}

export function attachInput(input, keyTarget, mouseTarget) {
  const keys = keyTarget || mouseTarget;
  const mouse = mouseTarget || keyTarget;
  keys.addEventListener('keydown', (event) => {
    const field = KEY_MAP[event.code];
    if (field) {
      if (field === 'pause' || field === 'restart' || field === 'mute' || field === 'confirm' || field === 'burst') {
        if (!event.repeat) input[field] = true;
      } else {
        input[field] = true;
      }
      if (field === 'fire' || field === 'up' || field === 'down' || field === 'left' || field === 'right') event.preventDefault();
    }
    if (event.code === 'Digit1') input.digit = 1;
    if (event.code === 'Digit2') input.digit = 2;
    if (event.code === 'Digit3') input.digit = 3;
    input.keysDown[event.code] = true;
  });
  keys.addEventListener('keyup', (event) => {
    const field = KEY_MAP[event.code];
    if (field && field !== 'pause' && field !== 'restart' && field !== 'mute' && field !== 'confirm' && field !== 'burst') {
      input[field] = false;
    }
    delete input.keysDown[event.code];
  });
  mouse.addEventListener('mousemove', (event) => {
    const rect = mouse.getBoundingClientRect ? mouse.getBoundingClientRect() : null;
    const scaleX = rect ? mouse.width / rect.width : 1;
    const scaleY = rect ? mouse.height / rect.height : 1;
    input.mouseX = (event.clientX - (rect ? rect.left : 0)) * scaleX;
    input.mouseY = (event.clientY - (rect ? rect.top : 0)) * scaleY;
  });
  mouse.addEventListener('mousedown', (event) => {
    if (event.button === 0) { input.mouseDown = true; input.fire = true; }
    if (event.button === 2) { input.mouseRight = true; input.dash = true; }
  });
  mouse.addEventListener('mouseup', (event) => {
    if (event.button === 0) { input.mouseDown = false; input.fire = false; }
    if (event.button === 2) { input.mouseRight = false; input.dash = false; }
  });
  mouse.addEventListener('contextmenu', (event) => event.preventDefault());
  keys.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.fire = input.mouseDown = false;
    input.dash = input.mouseRight = false;
  });
}

// Edge-triggered flags are consumed once per tick so a single press never fires twice.
export function consumeEdges(input) {
  const edges = {
    pause: input.pause, restart: input.restart, mute: input.mute,
    confirm: input.confirm, burst: input.burst, digit: input.digit,
  };
  input.pause = input.restart = input.mute = input.confirm = input.burst = false;
  input.digit = 0;
  return edges;
}

