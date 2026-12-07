// Ball and player physics: steering, dribbling, kicks, bounces and goals.
// Pure numbers in, pure numbers out — no DOM, so node can test it.
import {
  BALL_FRICTION, BALL_R, BALL_STOP, GOAL_DEPTH, GOAL_HALF, PITCH, PLAYER_R,
  TEAM_CPU, TEAM_YOU,
} from './config.js';

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Clamp a value into a range. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/** Move a player toward (tx, ty) at `speed`, without leaving the pitch. */
export function steer(player, tx, ty, speed) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const s = Math.min(speed, d);
  player.x = clamp(player.x + (dx / d) * s, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
  player.y = clamp(player.y + (dy / d) * s, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  player.face = Math.atan2(dy, dx);
}

/**
 * Step the loose ball one frame. Returns 'you' | 'cpu' when it crosses a
 * goal line inside the mouth, otherwise null. The ball bounces off the
 * touchlines and off the goal-line outside the mouth; the nets swallow it.
 */
export function stepBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= BALL_FRICTION;
  ball.vy *= BALL_FRICTION;
  if (Math.hypot(ball.vx, ball.vy) < BALL_STOP) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Top and bottom touchlines bounce.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy);
  }
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_HALF;
  // Left goal line: Crimson attack this end, so a ball crossing it in the
  // mouth scores for Crimson; the right line scores for Azure.
  if (ball.x < PITCH.x - GOAL_DEPTH) {
    if (inMouth) return TEAM_CPU;
    ball.x = PITCH.x - GOAL_DEPTH;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH) {
    if (inMouth) return TEAM_YOU;
    ball.x = PITCH.x + PITCH.w + GOAL_DEPTH;
    ball.vx = -Math.abs(ball.vx);
  }
  // Goal posts: the mouth's edges stop the ball outside the net.
  if (!inMouth) {
    if (ball.x < PITCH.x + BALL_R && Math.abs(ball.y - (cy - GOAL_HALF)) < BALL_R + 3) {
      ball.x = PITCH.x + BALL_R;
      ball.vx = Math.abs(ball.vx);
    }
    if (ball.x < PITCH.x + BALL_R && Math.abs(ball.y - (cy + GOAL_HALF)) < BALL_R + 3) {
      ball.x = PITCH.x + BALL_R;
      ball.vx = Math.abs(ball.vx);
    }
    if (ball.x > PITCH.x + PITCH.w - BALL_R && Math.abs(ball.y - (cy - GOAL_HALF)) < BALL_R + 3) {
      ball.x = PITCH.x + PITCH.w - BALL_R;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.x > PITCH.x + PITCH.w - BALL_R && Math.abs(ball.y - (cy + GOAL_HALF)) < BALL_R + 3) {
      ball.x = PITCH.x + PITCH.w - BALL_R;
      ball.vx = -Math.abs(ball.vx);
    }
  }
  return null;
}

/**
 * A kick: the ball leaves `from` toward (tx, ty) at `speed`, fed by the
 * comet — hotter balls fly faster. Returns the new heat.
 */
export function kick(ball, from, tx, ty, speed, heat, suddenDeath) {
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  const boost = 1 + heat * 0.5;
  const mult = suddenDeath ? 1.5 : 1;
  ball.vx = (dx / d) * speed * boost * mult;
  ball.vy = (dy / d) * speed * boost * mult;
  ball.x = from.x + (dx / d) * (PLAYER_R + BALL_R + 2);
  ball.y = from.y + (dy / d) * (PLAYER_R + BALL_R + 2);
  ball.owner = null;
  return heat;
}

/** Keep two players from standing inside each other. */
export function separate(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
