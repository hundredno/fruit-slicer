// Fixed 60 Hz simulation step with render interpolation.
export const STEP_MS = 1000 / 60;

export function startLoop({ update, render, timeScale }) {
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    let dt = now - last;
    last = now;
    if (dt > 250) dt = 250;
    acc += dt * (timeScale ? timeScale() : 1);
    let steps = 0;
    while (acc >= STEP_MS && steps < 5) {
      update();
      acc -= STEP_MS;
      steps++;
    }
    if (steps === 5) acc = 0;
    render(acc / STEP_MS, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
