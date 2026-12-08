// Keyboard and mouse state, translated into canvas coordinates.
export function createInput(canvas, handlers) {
  const keys = new Set();
  const mouse = { x: 900, y: 360, down: false, rightDown: false };
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    toCanvas(event); handlers.firstGesture();
    if (event.button === 0) { mouse.down = true; handlers.passPressed(mouse); }
    if (event.button === 2) { mouse.rightDown = true; handlers.shotChargeStarted(); }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.down = false;
    if (event.button === 2 && mouse.rightDown) { mouse.rightDown = false; handlers.shotReleased(mouse); }
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key); handlers.firstGesture();
    if (key === ' ') handlers.shotChargeStarted();
    if (key === 'f' || key === 'j') handlers.tacklePressed();
    if (key === 'q' || key === 'e' || key === 'tab') { event.preventDefault(); handlers.switchPressed(); }
    if (key === 'p' || key === 'escape') handlers.pausePressed();
    if (key === 'r') handlers.restartPressed();
    if (key === 'enter') handlers.confirmPressed();
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === ' ') handlers.shotReleased(mouse);
  });
  return {
    mouse,
    moveVector() {
      let x = 0; let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
    },
    sprinting() { return keys.has('shift'); },
  };
}
