// The painter: stands full of crowd, a striped pitch with marked areas, two
// goals with nets, readable kits, a comet ball with a fire trail, and the
// scoreboard, clock, comet meter and stamina bar on top of it all.
import {
  BALL_R, COMET_BLAZE_AT, GOAL_DEPTH, GOAL_HALF, LINES, MATCH_SECONDS, PITCH,
  PLAYER_R, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, STAGE_HEIGHT,
  STAGE_WIDTH, TEAMS,
} from './config.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const trail = [];

  // The crowd: one seeded scatter of dots per stand, jumping with excitement.
  const crowd = [];
  for (let i = 0; i < 900; i++) {
    const side = i % 4;
    let x;
    let y;
    if (side === 0) {
      x = random.range(16, STAGE_WIDTH - 16);
      y = random.range(14, PITCH.y - 22);
    } else if (side === 1) {
      x = random.range(16, STAGE_WIDTH - 16);
      y = random.range(PITCH.y + PITCH.h + 22, STAGE_HEIGHT - 14);
    } else if (side === 2) {
      x = random.range(14, PITCH.x - 22);
      y = random.range(PITCH.y, PITCH.y + PITCH.h);
    } else {
      x = random.range(PITCH.x + PITCH.w + 22, STAGE_WIDTH - 14);
      y = random.range(PITCH.y, PITCH.y + PITCH.h);
    }
    crowd.push({
      x,
      y,
      colour: random.pick(['#f2c14e', '#e26d5a', '#7fb3e8', '#f5f0e6', '#9bc48a', '#d98cb3']),
      phase: random.range(0, Math.PI * 2),
    });
  }

  function drawPitch() {
    // Stripes.
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379245';
      ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Halfway line and centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(CX, PITCH.y);
    ctx.lineTo(CX, PITCH.y + PITCH.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CX, CY, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(CX, CY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(gx, gx + dir * 150), CY - 130, 150, 260);
      ctx.strokeRect(Math.min(gx, gx + dir * 62), CY - 78, 62, 156);
      ctx.beginPath();
      ctx.arc(gx + dir * 108, CY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner arcs.
    for (const [x, y, a0] of [
      [PITCH.x, PITCH.y, 0],
      [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
      [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
      [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 16, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }

  function drawGoals() {
    for (const side of [0, 1]) {
      const outer = side === 0 ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
      const inner = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(outer, inner), CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.strokeRect(Math.min(outer, inner), CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
      // Net crosshatch.
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        const y = CY - GOAL_HALF + (i * GOAL_HALF * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(Math.min(outer, inner), y);
        ctx.lineTo(Math.max(outer, inner), y);
        ctx.stroke();
      }
      for (let i = 1; i < 3; i++) {
        const x = Math.min(outer, inner) + (i * GOAL_DEPTH) / 3;
        ctx.beginPath();
        ctx.moveTo(x, CY - GOAL_HALF);
        ctx.lineTo(x, CY + GOAL_HALF);
        ctx.stroke();
      }
    }
  }

  function drawPlayers(state, ball, players) {
    for (const p of players) {
      const team = TEAMS[p.team];
      const isControlled = state.controlled === p;
      const hasBall = ball.owner === p;
      if (isControlled) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('YOU', p.x, p.y - PLAYER_R - 12);
      }
      ctx.fillStyle = team.colour;
      ctx.strokeStyle = '#10203a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Facing tick.
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 4), p.y + Math.sin(p.face) * (PLAYER_R + 4));
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), p.x, p.y + 0.5);
      if (hasBall) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER_R + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawBall(state, ball) {
    const blazing = state.heat >= COMET_BLAZE_AT;
    const golden = state.goldenBall;
    trail.push({ x: ball.x, y: ball.y, heat: state.heat });
    if (trail.length > 16) trail.shift();
    // Fire trail: longer and brighter the hotter the ball.
    for (let i = 0; i < trail.length; i++) {
      const t = trail[i];
      const a = (i / trail.length) * 0.55 * (0.4 + t.heat);
      if (a < 0.03) continue;
      ctx.fillStyle = golden
        ? `rgba(255,215,0,${a})`
        : `rgba(255,${blazing ? 120 : 170},40,${a})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_R * (0.5 + (i / trail.length) * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    // The ball itself: white with a dark pentagon, gold in sudden death.
    ctx.fillStyle = golden ? '#ffd700' : '#fff';
    ctx.strokeStyle = '#10203a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R + (blazing ? 2 : 0), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = golden ? '#8a6d00' : '#10203a';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (blazing) {
      // A flame streak behind the ball, against the carrier's run, so the
      // comet reads even on a still frame.
      const face = ball.owner ? ball.owner.face : Math.atan2(ball.vy, ball.vx);
      for (let i = 1; i <= 3; i++) {
        ctx.fillStyle = `rgba(255,${140 - i * 20},0,${0.55 - i * 0.14})`;
        ctx.beginPath();
        ctx.arc(
          ball.x - Math.cos(face) * i * 13,
          ball.y - Math.sin(face) * i * 13,
          BALL_R - i * 1.5,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,140,0,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawScoreboard(state) {
    const w = 560;
    const x = (STAGE_WIDTH - w) / 2;
    const y = 14;
    const h = 74;
    ctx.fillStyle = 'rgba(10,20,38,0.92)';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Team names and score.
    ctx.fillStyle = TEAMS.you.trim;
    ctx.font = 'bold 23px sans-serif';
    ctx.fillText('AZURE', x + 172, y + 25);
    ctx.fillStyle = TEAMS.cpu.trim;
    ctx.fillText('CRIMSON', x + w - 172, y + 25);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(`${state.score.you} — ${state.score.cpu}`, x + w / 2, y + 25);
    // Clock.
    const clock = state.suddenDeath ? 'GOLDEN GOAL' : `${worldClock(state)} / ${MATCH_SECONDS}:00`;
    ctx.fillStyle = state.suddenDeath ? '#ffd700' : '#cfe6ff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(state.suddenDeath ? 'SUDDEN DEATH — NEXT GOAL WINS' : `⏱ ${clock}`, x + w / 2, y + 56);
    // Comet badge, lit when the ball blazes.
    const blazing = state.heat >= COMET_BLAZE_AT;
    ctx.fillStyle = blazing ? '#ff8c00' : 'rgba(255,255,255,0.25)';
    roundRect(x + 10, y + 8, 104, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(blazing ? '☄ COMET ×2' : '☄ comet…', x + 62, y + 21);
    // First to glory, bottom right of the board.
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '12px sans-serif';
    ctx.fillText('blazing goal = 2 pts', x + w - 62, y + 60);
  }

  function worldClock(state) {
    const m = String(Math.min(MATCH_SECONDS, Math.floor(state.elapsed / 60))).padStart(2, '0');
    const s = String(Math.floor(((Math.min(MATCH_SECONDS * 60, state.elapsed) % 60) / 60) * 60)).padStart(2, '0');
    return `${m}:${s}`;
  }

  function drawMeters(state) {
    const me = state.controlled;
    // Comet meter (left) and sprint stamina (right), bottom corners.
    meter(24, STAGE_HEIGHT - 44, 260, 'COMET', state.heat, state.heat >= COMET_BLAZE_AT ? '#ff8c00' : '#e8a13c');
    if (me) meter(STAGE_WIDTH - 284, STAGE_HEIGHT - 44, 260, 'SPRINT', me.stamina, '#7fb3e8');
    // Shot charge, above the stamina bar while winding up.
    if (state.charge > 0.02) {
      meter(STAGE_WIDTH - 284, STAGE_HEIGHT - 78, 260, 'SHOT POWER', state.charge, '#ffd700');
    }
  }

  function meter(x, y, w, label, frac, colour) {
    ctx.fillStyle = 'rgba(10,20,38,0.85)';
    roundRect(x, y, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = colour;
    const inner = Math.max(0, Math.min(1, frac)) * (w - 8);
    if (inner > 2) {
      roundRect(x + 4, y + 4, inner, 18, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 10, y + 13);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const big = state.bannerKind === 'goal' || state.bannerKind === 'sudden';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (big) {
      ctx.fillStyle = 'rgba(10,20,38,0.75)';
      ctx.fillRect(0, 300, STAGE_WIDTH, 92);
      ctx.fillStyle = state.bannerKind === 'sudden' ? '#ffd700' : '#fff';
      ctx.font = 'bold 52px sans-serif';
      ctx.fillText(state.banner, STAGE_WIDTH / 2, 338);
      if (state.bannerKind === 'goal') {
        ctx.fillStyle = '#cfe6ff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`${state.score.you} — ${state.score.cpu}`, STAGE_WIDTH / 2, 374);
      }
    } else {
      ctx.fillStyle = 'rgba(10,20,38,0.8)';
      roundRect(340, 108, 600, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#eaf3ff';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(state.banner, STAGE_WIDTH / 2, 127);
    }
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(8,16,32,0.72)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 92px sans-serif';
    ctx.fillText('COMET KICK', STAGE_WIDTH / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Golden Hour Soccer', STAGE_WIDTH / 2, 316);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Every kick feeds the comet. A blazing goal counts DOUBLE.', STAGE_WIDTH / 2, 362);
    ctx.fillStyle = '#eaf3ff';
    ctx.font = '20px sans-serif';
    ctx.fillText('90 seconds. Tied at full time? Sudden-death golden goal — the ball turns to gold.', STAGE_WIDTH / 2, 404);
    ctx.font = '19px sans-serif';
    ctx.fillText('WASD / arrows — run    •    Shift — sprint    •    Space (hold) — shoot', STAGE_WIDTH / 2, 452);
    ctx.fillText('Click or X — pass toward the click    •    R — restart', STAGE_WIDTH / 2, 482);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Click or press Enter to kick off', STAGE_WIDTH / 2, 548);
    if (state.best) {
      ctx.fillStyle = '#cfe6ff';
      ctx.font = '18px sans-serif';
      ctx.fillText(`Best result so far: ${state.best}`, STAGE_WIDTH / 2, 592);
    }
  }

  function drawEnd(state) {
    ctx.fillStyle = 'rgba(8,16,32,0.78)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const won = state.screen === SCREEN_WIN;
    ctx.fillStyle = won ? '#ffd700' : '#ff7a7a';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(won ? 'AZURE WIN!' : 'CRIMSON WIN', STAGE_WIDTH / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`${state.score.you} — ${state.score.cpu}`, STAGE_WIDTH / 2, 366);
    ctx.fillStyle = '#eaf3ff';
    ctx.font = '22px sans-serif';
    ctx.fillText(state.result || '', STAGE_WIDTH / 2, 420);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(LINES.restart, STAGE_WIDTH / 2, 480);
  }

  return {
    draw(state, ball, players) {
      // Stands.
      ctx.fillStyle = '#1d2f4a';
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
      const jump = state.crowd;
      for (const fan of crowd) {
        const lift = jump > 0.05 ? Math.abs(Math.sin(fan.phase + performance.now() / 90)) * 7 * jump : 0;
        ctx.fillStyle = fan.colour;
        ctx.beginPath();
        ctx.arc(fan.x, fan.y - lift, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawPitch();
      drawGoals();
      drawPlayers(state, ball, players);
      drawBall(state, ball);
      drawScoreboard(state);
      drawMeters(state);
      drawBanner(state);
      if (state.screen === SCREEN_TITLE) drawTitle(state);
      if (state.screen === SCREEN_WIN || state.screen === SCREEN_LOSE) drawEnd(state);
    },
  };
}
