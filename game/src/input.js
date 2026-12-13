// Pointer and keyboard input for the game: where the pointer is, and the clicks and key presses
// waiting to be read. Each is handed over once, through take().

export function createInput(canvas, toWorld) {
  const state = { x: -1, y: -1, inside: false };
  const events = [];

  canvas.addEventListener('pointermove', (event) => {
    const point = toWorld(event.clientX, event.clientY);
    state.x = point.x;
    state.y = point.y;
    state.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    state.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toWorld(event.clientX, event.clientY);
    state.x = point.x;
    state.y = point.y;
    state.inside = true;
    events.push({ kind: 'click', x: point.x, y: point.y });
  });
  window.addEventListener('keydown', (event) => {
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    if (!event.repeat) events.push({ kind: 'key', code: event.code });
  });
  window.addEventListener('blur', () => {
    state.inside = false;
  });

  return { state, take: () => events.splice(0) };
}
