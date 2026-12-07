// The match itself: kick-off, the comet, the clock, sudden death and the
// full-time whistle. Pure state — no DOM, no canvas — so node can play it
// end to end and prove a match can be won and lost.
import {
  BALL_R, COMET_BLAZE_AT, DRIBBLE_SPEED, FORMATION, GOAL_HALF, LINES, MATCH_SECONDS,
  PITCH, PLAYER_R, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
  SPRINT_DRAIN, SPRINT_REGEN, SPRINT_SPEED, TEAM_CPU, TEAM_YOU, TEAMS, WALK_SPEED,
  PASS_SPEED, SHOT_SPEED, SUDDEN_DEATH_SPEED,
} from './config.js';
import { aiStep, bestPassTarget } from './ai.js';
import { clamp, dist, kick, separate, stepBall, steer } from './physics.js';

const FRAMES_PER_SECOND = 60;

/** A fresh player at a formation spot. */
function makePlayer(team, slot, index) {
  const spot = FORMATION[slot];
  const x = team === TEAM_YOU
    ? PITCH.x + spot.x * PITCH.w
    : PITCH.x + PITCH.w - spot.x * PITCH.w;
  return {
    team,
    role: spot.role,
    number: index + 1,
    homeX: spot.x,
    homeY: spot.y,
    x,
    y: PITCH.y + spot.y * PITCH.h,
    face: team === TEAM_YOU ? 0 : Math.PI,
    stamina: 1,
  };
}

export function createWorld(random) {
  const players = [];
  for (let i = 0; i < FORMATION.length; i++) players.push(makePlayer(TEAM_YOU, i, i));
  for (let i = 0; i < FORMATION.length; i++) players.push(makePlayer(TEAM_CPU, i, i));

  const state = {
    screen: SCREEN_TITLE,
    score: { you: 0, cpu: 0 },
    elapsed: 0, // frames of play
    heat: 0, // comet heat 0..1
    suddenDeath: false,
    celebrate: 0, // frames left in a goal celebration
    banner: '',
    bannerKind: '',
    crowd: 0,
    charge: 0, // shot charge while Space is held
    controlled: null,
    result: '',
    best: null,
    gkHold: 0,
    stealGrace: 0,
    freeFrames: 0, // kicker cannot re-take the ball this long
    lastKicker: null,
    goldenBall: false,
  };

  const ball = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, owner: null };
  const events = [];

  const world = {
    state,
    ball,
    players,
    random,
    events,

    /** Match minutes shown on the clock: 1 real second = 1 match minute. */
    clockMinutes() {
      return Math.min(MATCH_SECONDS, Math.floor(state.elapsed / FRAMES_PER_SECOND));
    },
    clockSeconds() {
      const total = Math.min(MATCH_SECONDS * FRAMES_PER_SECOND, state.elapsed);
      return Math.floor((total % FRAMES_PER_SECOND) / FRAMES_PER_SECOND * 60);
    },
    clockText() {
      const m = String(this.clockMinutes()).padStart(2, '0');
      const s = String(this.clockSeconds()).padStart(2, '0');
      return `${m}:${s}`;
    },
    blazing() {
      return state.heat >= COMET_BLAZE_AT;
    },

    /** Start (or restart) a match from kick-off. */
    start() {
      state.screen = SCREEN_PLAY;
      state.score = { you: 0, cpu: 0 };
      state.elapsed = 0;
      state.heat = 0;
      state.suddenDeath = false;
      state.celebrate = 0;
      state.banner = '';
      state.bannerKind = '';
      state.crowd = 0;
      state.charge = 0;
      state.result = '';
      state.gkHold = 0;
      state.stealGrace = 0;
      state.freeFrames = 0;
      state.lastKicker = null;
      state.goldenBall = false;
      for (const p of players) {
        const spot = FORMATION[players.indexOf(p) % FORMATION.length];
        p.x = p.team === TEAM_YOU ? PITCH.x + spot.x * PITCH.w : PITCH.x + PITCH.w - spot.x * PITCH.w;
        p.y = PITCH.y + spot.y * PITCH.h;
        p.face = p.team === TEAM_YOU ? 0 : Math.PI;
        p.stamina = 1;
      }
      ball.x = PITCH.x + PITCH.w / 2;
      ball.y = PITCH.y + PITCH.h / 2;
      ball.vx = 0;
      ball.vy = 0;
      this.giveBall(players[3]); // Azure forward kicks off
      events.push({ type: 'whistle' });
      state.banner = LINES.kickoff;
      state.bannerKind = 'info';
    },

    /** Hand the ball to a player (dribbling). A pickup off a loose ball buys
     * the new carrier a beat of protection from the steal. */
    giveBall(player, pickedUp = false) {
      ball.owner = player;
      ball.vx = 0;
      ball.vy = 0;
      ball.x = player.x + Math.cos(player.face) * (PLAYER_R + BALL_R + 1);
      ball.y = player.y + Math.sin(player.face) * (PLAYER_R + BALL_R + 1);
      if (pickedUp) state.stealGrace = Math.max(state.stealGrace, 25);
    },

    /** The keeper smothers the ball, then punts it upfield. */
    keeperClear(player) {
      state.gkHold = 30;
      state.lastKicker = player;
    },

    /** A presser rips the ball off the carrier. */
    steal(presser, carrier) {
      if (state.stealGrace > 0) return;
      if (random.next() > 0.012) return;
      ball.owner = presser;
      state.stealGrace = 45;
      state.freeFrames = 0;
      events.push({ type: 'steal' });
    },

    /** Nearest opponent of `player` from the other team. */
    nearestOpponent(player, team) {
      let best = null;
      let bestD = Infinity;
      for (const p of players) {
        if (p.team === team) continue;
        const d = dist(p.x, p.y, player.x, player.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    },

    /** Shoot at the opponent's goal. `power` 0..1 sets the charge. */
    shoot(player, power) {
      const oppGoalX = player.team === TEAM_YOU ? PITCH.x + PITCH.w : PITCH.x;
      const cy = PITCH.y + PITCH.h / 2;
      // Aim at the far corner from the shooter's line: a shot straight at the
      // keeper is a save, a shot into the corner is a goal.
      const aimY = player.y < cy ? cy + 55 : cy - 55;
      const speed = SHOT_SPEED * (0.55 + power * 0.45);
      kick(ball, player, oppGoalX, aimY, speed, state.heat, state.suddenDeath);
      state.heat = clamp(state.heat + 0.16 + power * 0.2, 0, 1);
      state.freeFrames = 18;
      state.lastKicker = player;
      events.push({ type: 'kick', power });
    },

    /** Pass to the best teammate in the direction of (tx, ty). */
    passTo(player, tx, ty) {
      const target = bestPassTarget(player, tx, ty, players);
      if (!target) return false;
      const leadX = target.x;
      const leadY = target.y;
      kick(ball, player, leadX, leadY, PASS_SPEED, state.heat, state.suddenDeath);
      state.heat = clamp(state.heat + 0.12, 0, 1);
      state.freeFrames = 14;
      state.lastKicker = player;
      events.push({ type: 'kick', power: 0.3 });
      return true;
    },

    /** AI pass: the best teammate upfield. */
    passToBest(player) {
      const upX = player.team === TEAM_YOU ? PITCH.x + PITCH.w : PITCH.x;
      return this.passTo(player, upX, player.y);
    },

    /** A goal! Blazing balls count double. Returns the points scored. */
    registerGoal(team) {
      const points = this.blazing() ? 2 : 1;
      if (team === TEAM_YOU) state.score.you += points;
      else state.score.cpu += points;
      state.crowd = 1;
      state.heat = 0;
      // A blazing goal is a comet goal: double points, louder banner.
      state.banner = points === 2 ? LINES.cometGoal : LINES.goal;
      state.bannerKind = 'goal';
      state.celebrate = 110;
      events.push({ type: 'goal', team, points });
      if (state.suddenDeath) {
        this.endMatch(team === TEAM_YOU
          ? LINES.goldenWin
          : LINES.goldenLose);
      }
      return points;
    },

    /** End the match on `result`, showing the win or lose screen. */
    endMatch(result) {
      state.result = result;
      state.screen = state.score.you > state.score.cpu ? SCREEN_WIN : SCREEN_LOSE;
      events.push({ type: 'whistle' });
    },

    /** Full time: a leader wins, a tie goes to sudden death. */
    fullTime() {
      if (state.score.you !== state.score.cpu) {
        this.endMatch(state.score.you > state.score.cpu ? LINES.fullTimeWin : LINES.fullTimeLose);
        return;
      }
      state.suddenDeath = true;
      state.goldenBall = true;
      state.banner = LINES.suddenDeath;
      state.bannerKind = 'sudden';
      events.push({ type: 'sudden' });
    },

    /** Reset everyone for a kick-off after a goal. */
    kickoff(concededTeam) {
      for (const p of players) {
        const spot = FORMATION[players.indexOf(p) % FORMATION.length];
        p.x = p.team === TEAM_YOU ? PITCH.x + spot.x * PITCH.w : PITCH.x + PITCH.w - spot.x * PITCH.w;
        p.y = PITCH.y + spot.y * PITCH.h;
        p.face = p.team === TEAM_YOU ? 0 : Math.PI;
      }
      ball.x = PITCH.x + PITCH.w / 2;
      ball.y = PITCH.y + PITCH.h / 2;
      ball.vx = 0;
      ball.vy = 0;
      // The team that conceded kicks off.
      const kicker = players.find((p) => p.team === concededTeam && p.role === 'FW');
      this.giveBall(kicker);
      state.banner = '';
      state.celebrate = 0;
    },

    /** Who the player controls: the Azure outfielder nearest the ball. */
    pickControlled() {
      const outfield = players.filter((p) => p.team === TEAM_YOU && p.role !== 'GK');
      if (ball.owner && ball.owner.team === TEAM_YOU && ball.owner.role !== 'GK') {
        state.controlled = ball.owner;
        return;
      }
      let best = state.controlled;
      let bestD = best ? dist(best.x, best.y, ball.x, ball.y) : Infinity;
      for (const p of outfield) {
        const d = dist(p.x, p.y, ball.x, ball.y);
        if (d < bestD - 30) {
          bestD = d;
          best = p;
        }
      }
      state.controlled = best;
    },

    /** One 1/60s step. `input` is {mx, my, sprint, shootHeld, shootReleased, pass}. */
    step(input) {
      if (state.screen !== SCREEN_PLAY) return;
      if (state.celebrate > 0) {
        state.celebrate -= 1;
        state.crowd = Math.max(0, state.crowd - 0.004);
        if (state.celebrate === 0) {
          // After the celebration, kick off — unless sudden death already ended it.
          if (state.screen === SCREEN_PLAY) {
            // The team that just conceded kicks off.
            this.kickoff(world.lastGoalTeam === TEAM_YOU ? TEAM_CPU : TEAM_YOU);
          }
        }
        return;
      }

      state.elapsed += 1;
      state.crowd = Math.max(0, state.crowd - 0.002);
      state.heat = Math.max(0, state.heat - 0.0022);
      if (state.stealGrace > 0) state.stealGrace -= 1;
      if (state.freeFrames > 0) state.freeFrames -= 1;

      this.pickControlled();
      const me = state.controlled;

      // --- the player's own movement ---
      if (me) {
        const moving = Math.hypot(input.mx, input.my) > 0.01;
        const sprinting = input.sprint && me.stamina > 0.05 && moving;
        let speed = ball.owner === me ? DRIBBLE_SPEED : WALK_SPEED;
        if (sprinting) {
          speed = ball.owner === me ? DRIBBLE_SPEED + 0.9 : SPRINT_SPEED;
          me.stamina = Math.max(0, me.stamina - SPRINT_DRAIN);
        } else {
          me.stamina = Math.min(1, me.stamina + SPRINT_REGEN);
        }
        if (moving) {
          const len = Math.hypot(input.mx, input.my);
          const nx = input.mx / len;
          const ny = input.my / len;
          me.x = clamp(me.x + nx * speed, PITCH.x + PLAYER_R, PITCH.x + PITCH.w - PLAYER_R);
          me.y = clamp(me.y + ny * speed, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
          me.face = Math.atan2(ny, nx);
        }
        // Charging a shot, then letting it fly.
        if (input.shootHeld && ball.owner === me) {
          state.charge = Math.min(1, state.charge + 0.022);
        }
        if (input.shootReleased && ball.owner === me) {
          this.shoot(me, Math.max(0.25, state.charge));
          state.charge = 0;
        }
        if (input.pass && ball.owner === me) {
          this.passTo(me, input.pass.x, input.pass.y);
        }
      }

      // --- the keeper's punt after a smother ---
      if (state.gkHold > 0) {
        state.gkHold -= 1;
        if (state.gkHold === 0 && ball.owner) {
          const keeper = ball.owner;
          const upX = keeper.team === TEAM_YOU ? PITCH.x + PITCH.w * 0.7 : PITCH.x + PITCH.w * 0.3;
          kick(ball, keeper, upX, PITCH.y + PITCH.h / 2, PASS_SPEED, state.heat, state.suddenDeath);
          state.freeFrames = 14;
          state.lastKicker = keeper;
        }
      }

      // --- AI for everyone else ---
      for (const p of players) {
        if (p === me) continue;
        if (p.role === 'GK' && state.gkHold > 0 && ball.owner === p) continue;
        aiStep(p, this);
      }

      // --- the ball ---
      if (ball.owner) {        const o = ball.owner;
        ball.x = o.x + Math.cos(o.face) * (PLAYER_R + BALL_R + 1);
        ball.y = o.y + Math.sin(o.face) * (PLAYER_R + BALL_R + 1);
      } else {
        const scorer = stepBall(ball);
        if (scorer) {
          world.lastGoalTeam = scorer;
          this.registerGoal(scorer);
          return;
        }
        // Loose ball: the first player to reach it takes it (not the kicker,
        // for a beat, so shots travel).
        for (const p of players) {
          if (p === state.lastKicker && state.freeFrames > 0) continue;
          if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 4) {
            this.giveBall(p, true);
            break;
          }
        }
      }

      separate(players);

      // Everyone catches their breath except a sprinting controlled player.
      for (const p of players) {
        if (p === me && input.sprint) continue;
        p.stamina = Math.min(1, p.stamina + SPRINT_REGEN);
      }

      // --- the clock ---
      if (!state.suddenDeath && state.elapsed >= MATCH_SECONDS * FRAMES_PER_SECOND) {
        this.fullTime();
      }
    },
  };

  world.lastGoalTeam = null;
  state.controlled = players[3];
  return world;
}
