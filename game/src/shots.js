// The screenshot scenes behind ?shot=cover|start|play|win. Each one sets the
// real world state directly — the same state a player reaches by playing —
// then the boot paints it, so every screenshot is a true render of the
// game's own code.
import { COMET_BLAZE_AT, LINES, PITCH, SCREEN_PLAY, SCREEN_WIN } from './config.js';

/** Stage the named scene on `world`. */
export function stageShot(name, world) {
  const state = world.state;
  const { ball, players } = world;
  world.start();
  const you = players.filter((p) => p.team === 'you');
  const cpu = players.filter((p) => p.team === 'cpu');
  const cy = PITCH.y + PITCH.h / 2;

  if (name === 'start') {
    // Kick-off: 0–0, the clock at 00:00, the forward about to kick off.
    state.banner = LINES.kickoff;
    state.bannerKind = 'info';
    return;
  }
  if (name === 'play') {
    // Mid-match build-up: you lead 1–0, the comet half-fed, your forward
    // dribbling past a defender toward the Crimson goal.
    state.score = { you: 1, cpu: 0 };
    state.elapsed = 45 * 60;
    state.heat = 0.42;
    const me = you[4];
    me.x = PITCH.x + PITCH.w * 0.62;
    me.y = cy - 60;
    me.face = 0;
    state.controlled = me;
    world.giveBall(me);
    const defender = cpu[3];
    defender.x = me.x + 70;
    defender.y = me.y + 40;
    const mate = you[3];
    mate.x = me.x + 130;
    mate.y = me.y - 110;
    state.banner = '';
    return;
  }
  if (name === 'win') {
    // Full time, won: the whistle has gone, Azure 3–1, golden-goal heroics.
    state.score = { you: 3, cpu: 1 };
    state.elapsed = 90 * 60;
    state.screen = SCREEN_WIN;
    state.result = LINES.fullTimeWin;
    state.banner = '';
    return;
  }
  // cover (and any other name): the richest frame — the comet blazing, your
  // striker one touch from a double-points goal, 2–1 up, 78:12 on the clock.
  state.score = { you: 2, cpu: 1 };
  state.elapsed = 78 * 60 + 12; // 78:12 on the clock (1 frame = 1 match second)
  state.heat = COMET_BLAZE_AT + 0.2;
  state.crowd = 0.9;
  const me = you[4];
  me.x = PITCH.x + PITCH.w * 0.78;
  me.y = cy + 30;
  me.face = -0.3;
  state.controlled = me;
  world.giveBall(me);
  ball.vx = 0;
  ball.vy = 0;
  const keeper = cpu[0];
  keeper.x = PITCH.x + PITCH.w - 40;
  keeper.y = cy - 20;
  const defender = cpu[3];
  defender.x = me.x + 60;
  defender.y = me.y - 70;
  const mate = you[3];
  mate.x = me.x - 40;
  mate.y = me.y + 130;
  state.banner = LINES.cometReady;
  state.bannerKind = 'info';
  state.screen = SCREEN_PLAY;
}
