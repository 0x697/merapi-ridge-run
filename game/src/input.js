// Keyboard + mouse. Arrow keys fly the aeroplane, W/S work the
// throttle, F cycles the flaps, C swaps chase and cockpit, P pauses.
// The mouse clicks the menu buttons and drags the view a little.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    pitchUp: false,
    pitchDown: false,
    rollLeft: false,
    rollRight: false,
    throttleUp: false,
    throttleDown: false,
    brake: false,
    flapsPressed: false,
    lookX: 0,
    lookY: 0,
  };
  let dragging = false;
  let dragX = 0;
  let dragY = 0;

  function sync() {
    state.pitchUp = keys.has('ArrowUp');
    state.pitchDown = keys.has('ArrowDown');
    state.rollLeft = keys.has('ArrowLeft');
    state.rollRight = keys.has('ArrowRight');
    state.throttleUp = keys.has('KeyW');
    state.throttleDown = keys.has('KeyS');
    state.brake = keys.has('KeyB');
  }

  const onKeyDown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyF' && !e.repeat) state.flapsPressed = true;
    keys.add(e.code);
    sync();
  };
  const onKeyUp = (e) => {
    keys.delete(e.code);
    sync();
  };
  const onMouseDown = (e) => {
    dragging = true;
    dragX = e.clientX;
    dragY = e.clientY;
  };
  const onMouseMove = (e) => {
    if (!dragging) return;
    state.lookX = Math.max(-1, Math.min(1, state.lookX + (e.clientX - dragX) * 0.004));
    state.lookY = Math.max(-1, Math.min(1, state.lookY + (e.clientY - dragY) * 0.004));
    dragX = e.clientX;
    dragY = e.clientY;
  };
  const onMouseUp = () => {
    dragging = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  return {
    state,
    // Single-press keys are consumed by the loop each frame.
    consumeFlaps() {
      const v = state.flapsPressed;
      state.flapsPressed = false;
      return v;
    },
    isDown(code) {
      return keys.has(code);
    },
    wasPressed(code) {
      return false; // kept simple: main.js polls isDown with edge tracking
    },
  };
}
