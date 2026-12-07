// Keyboard and mouse: WASD/arrows to run, Shift to sprint, Space (hold to
// charge) to shoot, X or click to pass toward the click, R to restart.
import { PITCH, STAGE_HEIGHT, STAGE_WIDTH } from './config.js';

export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas, world) {
  const keys = new Set();
  let shootHeld = false;
  let shootReleased = false;
  let passPoint = null;
  let clickPoint = null;

  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * STAGE_HEIGHT,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ') shootHeld = true;
    if (event.key.toLowerCase() === 'x') passPoint = { x: -1, y: -1, key: true };
    if (event.key.toLowerCase() === 'r') world.start();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    if (event.key === ' ') {
      shootHeld = false;
      shootReleased = true;
    }
  });
  canvas.addEventListener('mousedown', (event) => {
    clickPoint = toStage(event);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function moveVector() {
    let mx = 0;
    let my = 0;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
    return { mx, my };
  }

  return {
    /** The frame's input, consumed once per step. */
    take() {
      const { mx, my } = moveVector();
      const pass = passPoint;
      const click = clickPoint;
      passPoint = null;
      clickPoint = null;
      const released = shootReleased;
      shootReleased = false;
      // A click passes toward the click; the X key passes upfield.
      let passTarget = null;
      if (click) passTarget = click;
      else if (pass && pass.key) {
        const me = world.state.controlled;
        passTarget = me ? { x: me.x + (me.team === 'you' ? 400 : -400), y: me.y } : null;
      }
      return {
        mx,
        my,
        sprint: keys.has('shift'),
        shootHeld,
        shootReleased: released,
        pass: passTarget,
        click,
      };
    },
    mouse() {
      return null;
    },
  };
}
