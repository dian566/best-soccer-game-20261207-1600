// Boot and the one loop: input is read every frame, the world steps, and
// the renderer paints what is there. The game moves between four screens:
// title, play, win and lose.
//
// ?seed=N fixes the crowd and the bounce. ?shot=cover|start|play|win (with
// &seed=N) stages that scene instead of running the loop, paints it, and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, STAGE_HEIGHT, STAGE_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
// The bitmap is the stage itself (1280x800); CSS stretches it to the window.
canvas.width = STAGE_WIDTH;
canvas.height = STAGE_HEIGHT;
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas, random);
const audio = createAudio();
world.state.best = readBest();

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY);
  } catch {
    return null;
  }
}

function writeBest() {
  try {
    const text = `Azure ${world.state.score.you} — ${world.state.score.cpu} Crimson`;
    window.localStorage.setItem(BEST_KEY, text);
    world.state.best = text;
  } catch {
    // Private mode: the game plays on without a saved best.
  }
}

function announce(message) {
  status.textContent = message;
}

/** Paint the staged scene once, synchronously, so a screenshot never catches a blank frame. */
function runShot(name) {
  stageShot(name, world);
  renderer.draw(world.state, world.ball, world.players);
  renderer.draw(world.state, world.ball, world.players);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas, world);

  function drainEvents() {
    while (world.events.length > 0) {
      const event = world.events.shift();
      audio.play(event);
      if (event.type === 'goal') {
        announce(event.points === 2 ? 'Comet goal! Double points!' : 'Goal!');
      }
      if (event.type === 'sudden') announce('Sudden death — next goal wins!');
      if (event.type === 'whistle') announce(world.state.screen === SCREEN_PLAY ? 'Kick-off!' : 'Full time!');
    }
  }

  function frame() {
    const state = world.state;
    const taken = input.take();
    if (state.screen === SCREEN_TITLE) {
      if (taken.click || taken.shootReleased) {
        audio.unlock();
        world.start();
        announce('Playing. Ninety seconds — feed the comet.');
      }
    } else if (state.screen === SCREEN_WIN || state.screen === SCREEN_LOSE) {
      writeBest();
      if (taken.click || taken.shootReleased) {
        world.start();
        announce('Playing. Ninety seconds — feed the comet.');
      }
    } else if (state.screen === SCREEN_PLAY) {
      world.step(taken);
      drainEvents();
      if (taken.click) audio.unlock();
    }
    renderer.draw(state, world.ball, world.players);
    requestAnimationFrame(frame);
  }

  // Keyboard Enter also kicks off from the title screen.
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && world.state.screen === SCREEN_TITLE) {
      audio.unlock();
      world.start();
      announce('Playing. Ninety seconds — feed the comet.');
    }
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
