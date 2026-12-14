// City updates are expensive. Rain and snow can reuse the last completed
// scene between idle redraws, while camera motion needs fresh geometry.
let drag;
let lastTime = 0, lastFrame = 0, raf = 0, timer = 0;
let deadline = 0, cityDeadline = 0, frames = 0, meterStart = performance.now();

function motionEnabled() {
  return display.motion && !reduced.matches;
}

function scheduleFrame() {
  if (document.hidden || raf) return;
  clearTimeout(timer);
  raf = requestAnimationFrame(frame);
}

function refreshMeter() {
  if (document.hidden || !display.meter) return;
  const now = performance.now();
  const fps = Math.round(1000 * frames / (now - meterStart));
  $('meter').textContent = fps + ' FPS  ·  ' + canvas.width + '×' + canvas.height;
  frames = 0;
  meterStart = now;
}
setInterval(refreshMeter, 1000);

function frame(now) {
  raf = 0;
  if (document.hidden || !data || !width || !height) return;

  // Keep indexing active behind modal tools. Only explicit changes need
  // to repaint the obscured city. Closing either tool invalidates the view.
  const covered = (editor.open && !deskWidth) || arcade.open;
  if (covered && !dirty) return;
  const animate = motionEnabled();
  const rideActive = !covered && rideIsMoving();
  const runEffect = !covered && animate && now < flashEnd;
  const active = dirty || rideActive || runEffect;
  const idleHz = Number(display.idle);
  if (!active && (!animate || !idleHz)) return;

  const weatherLoop = world && climate?.weather && animate && idleHz > 0;
  const paced = active || weatherLoop;
  const interval = display.fps === 'Display' ? 0 : 1000 / Number(display.fps);
  if (paced && interval && now + 0.4 < deadline) {
    scheduleFrame();
    return;
  }

  if (animate) lastTime = now / 1000;
  if (rideActive) {
    const seconds = Math.min(0.1, (now - lastFrame) / 1000);
    rideDistance += seconds * 1.48 * Number(display.rideSpeed);
  }
  if (active || !weatherLoop || now + 0.4 >= cityDeadline) {
    draw(lastTime);
    const step = 1000 / Math.max(1, idleHz);
    cityDeadline = (!active && cityDeadline && now - cityDeadline < step ? cityDeadline : now) + step;
  } else {
    presentSky(lastTime);
  }
  if (world && display.meter) frames++;
  if (active) {
    if (display.minimap) drawMap();
    positionCallout();
  }

  // Preserve fractional timing on displays whose refresh rate is not a
  // multiple of the requested FPS. Never try to catch up after a long pause.
  deadline = (paced && deadline && now - deadline < interval ? deadline : now) + interval;
  dirty = false;
  lastFrame = now;
  if (covered) return;
  if (rideActive || weatherLoop || runEffect) {
    if (interval > 19) timer = setTimeout(scheduleFrame, Math.max(0, deadline - performance.now() - 12));
    else scheduleFrame();
  } else if (animate && world && city.length && idleHz) {
    timer = setTimeout(scheduleFrame, Math.max(interval, 1000 / idleHz) - 3);
  }
}

function invalidate() {
  dirty = true;
  scheduleFrame();
}

function resetMeter() {
  frames = 0;
  meterStart = performance.now();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(timer);
  } else {
    resetMeter();
    invalidate();
    refreshProject();
  }
});
const resizer = new ResizeObserver(() => {
  resizeCanvas();
  invalidate();
});
resizer.observe(canvas);
resizer.observe($('viewport'));
