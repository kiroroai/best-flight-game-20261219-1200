// Keyboard and mouse input. Keys set targets, the flight model smooths
// them. Menu screens get every key and click through hooks, so the
// hangar, refit bench and logbook are flown with the same hands.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = { pitch: 0, roll: 0, throttleDelta: 0, mousePitch: 0, mouseRoll: 0 };
  let dragging = false, dragX = 0, dragY = 0, downX = 0, downY = 0;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (hooks.onKey && hooks.onKey(k)) return;
    if (k === ' ') hooks.onDrop();
    if (k === 'enter') hooks.onStart();
    if (k === 'r') hooks.onReset();
    if (k === 'p') hooks.onPause();
    if (k === 'm') hooks.onMute();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; dragX = e.clientX; dragY = e.clientY;
    downX = e.clientX; downY = e.clientY;
    hooks.onStart();
  });
  window.addEventListener('pointerup', (e) => {
    const wasDrag = Math.hypot(e.clientX - downX, e.clientY - downY) > 7;
    dragging = false; input.mousePitch = 0; input.mouseRoll = 0;
    if (!wasDrag && hooks.onClick) hooks.onClick(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    input.mouseRoll = Math.max(-1, Math.min(1, (e.clientX - dragX) / 130));
    input.mousePitch = Math.max(-1, Math.min(1, (dragY - e.clientY) / 130));
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    hooks.onThrottleWheel(e.deltaY < 0 ? 0.06 : -0.06);
  }, { passive: false });

  input.poll = () => {
    const up = keys.has('w') || keys.has('arrowup');
    const down = keys.has('s') || keys.has('arrowdown');
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    input.pitch = (up ? 1 : 0) - (down ? 1 : 0) + input.mousePitch;
    input.roll = (right ? 1 : 0) - (left ? 1 : 0) + input.mouseRoll;
    input.pitch = Math.max(-1, Math.min(1, input.pitch));
    input.roll = Math.max(-1, Math.min(1, input.roll));
    const faster = keys.has('shift');
    const slower = keys.has('control') || keys.has('c');
    input.throttleDelta = (faster ? 0.55 : 0) - (slower ? 0.55 : 0);
    return input;
  };
  return input;
}
