// The brains: teammates hold their shape and support, opponents press the
// carrier and shoot when they smell the goal, keepers guard their line.
// Pure decisions on the world state — no DOM, so node can test it.
import { PITCH, PLAYER_R, TEAM_CPU, TEAM_YOU, WALK_SPEED } from './config.js';
import { clamp, dist, steer } from './physics.js';

/** Where a player stands when the ball is at (bx, by): formation spot shifted toward the ball. */
function homeSpot(player, bx) {
  const attack = player.team === TEAM_YOU ? 1 : -1;
  const baseX = player.team === TEAM_YOU
    ? PITCH.x + player.homeX * PITCH.w
    : PITCH.x + PITCH.w - player.homeX * PITCH.w;
  const shift = (bx - (PITCH.x + PITCH.w / 2)) * 0.28 * attack;
  return {
    x: clamp(baseX + shift, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R),
    y: clamp(PITCH.y + player.homeY * PITCH.h, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R),
  };
}

/** The keeper's line: shuffles across the mouth, tracking the ball. */
function keeperSpot(player, ball) {
  const ownGoalX = player.team === TEAM_YOU ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  const cy = PITCH.y + PITCH.h / 2;
  const rush = dist(ball.x, ball.y, ownGoalX, cy) < 190;
  if (rush) return { x: ball.x, y: ball.y };
  return {
    x: ownGoalX,
    y: clamp(cy + (ball.y - cy) * 0.45, cy - 64, cy + 64),
  };
}

/**
 * One AI step for a single non-controlled player. `world` carries the ball,
 * the players and the callbacks the AI needs (shoot, pass, clear).
 */
export function aiStep(player, world) {
  const { ball, state } = world;
  const myGoalX = player.team === TEAM_YOU ? PITCH.x : PITCH.x + PITCH.w;
  const oppGoalX = player.team === TEAM_YOU ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;

  if (player.role === 'GK') {
    const spot = keeperSpot(player, ball);
    // A keeper smothers a slow ball that rolls into reach.
    if (ball.owner === null && dist(player.x, player.y, ball.x, ball.y) < PLAYER_R + 14) {
      world.giveBall(player);
      world.keeperClear(player);
      return;
    }
    steer(player, spot.x, spot.y, WALK_SPEED * 0.9);
    return;
  }

  // I have the ball: dribble upfield, shoot in range, pass when pressed.
  if (ball.owner === player) {
    const goalDist = dist(player.x, player.y, oppGoalX, cy);
    const nearestFoe = world.nearestOpponent(player, player.team);
    const pressed = nearestFoe && dist(player.x, player.y, nearestFoe.x, nearestFoe.y) < 52;
    if (goalDist < 200 && Math.abs(player.y - cy) < 150) {
      world.shoot(player, 0.55 + world.random.next() * 0.25);
      return;
    }
    if (pressed && world.random.next() < 0.5) {
      world.passToBest(player);
      return;
    }
    const upX = oppGoalX + (player.team === TEAM_YOU ? -70 : 70) * 0;
    steer(player, oppGoalX, clamp(player.y + (cy - player.y) * 0.1, PITCH.y + 30, PITCH.y + PITCH.h - 30), WALK_SPEED * 0.95);
    void upX;
    return;
  }

  // My team has the ball: the closest outfielder supports, the rest hold shape.
  if (ball.owner && ball.owner.team === player.team) {
    const mates = world.players.filter((p) => p.team === player.team && p.role !== 'GK' && p !== ball.owner);
    const closest = mates.sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y))[0];
    if (closest === player) {
      steer(player, ball.x + (player.team === TEAM_YOU ? 90 : -90), ball.y, WALK_SPEED);
    } else {
      const spot = homeSpot(player, ball.x);
      steer(player, spot.x, spot.y, WALK_SPEED * 0.85);
    }
    return;
  }

  // The other team has it, or it is loose: the two nearest press, the rest
  // drop into shape. A press that reaches the carrier steals the ball.
  const carrier = ball.owner;
  const foes = world.players.filter((p) => p.team === player.team && p.role !== 'GK');
  const ranked = foes.sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const pressing = ranked.slice(0, 2).includes(player);
  if (pressing) {
    steer(player, ball.x, ball.y, WALK_SPEED * 0.98);
    if (carrier && carrier.team !== player.team && dist(player.x, player.y, carrier.x, carrier.y) < PLAYER_R * 2 + 2) {
      world.steal(player, carrier);
    }
    return;
  }
  const spot = homeSpot(player, ball.x);
  steer(player, spot.x, spot.y, WALK_SPEED * 0.85);
}

/** The controlled player's nearest teammate in the direction of (tx, ty). */
export function bestPassTarget(from, tx, ty, players) {
  const mates = players.filter((p) => p.team === from.team && p !== from && p.role !== 'GK');
  if (mates.length === 0) return null;
  const dx = tx - from.x;
  const dy = ty - from.y;
  const len = Math.hypot(dx, dy) || 1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const mx = m.x - from.x;
    const my = m.y - from.y;
    const along = (mx * dx + my * dy) / len; // how far toward the click
    const d = Math.hypot(mx, my);
    const score = along - d * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
