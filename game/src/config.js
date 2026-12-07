// COMET KICK — Golden Hour Soccer.
// Shared constants: the logical stage, the pitch, the teams, the comet ball
// and the match clock. One bent rule drives the whole game: every kick feeds
// the comet, and a goal scored while the ball blazes counts DOUBLE.
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 800;

// Screens the game moves between.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

// The pitch: the stands sit around it, the scoreboard above it.
export const PITCH = { x: 100, y: 120, w: 1080, h: 560 };
export const GOAL_HALF = 70; // goal mouth half-height (mouth is 140 tall)
export const GOAL_DEPTH = 26;
export const BALL_R = 7;
export const PLAYER_R = 14;

// The match: 90 real seconds play as a 90-minute match. Tied at full time,
// sudden death: next goal wins, the ball turns gold and doubles in speed.
export const MATCH_SECONDS = 90;
export const COMET_BLAZE_AT = 0.55; // heat at which the ball blazes (goal = x2)
export const COMET_MAX = 1;
export const SUDDEN_DEATH_SPEED = 1.5;

// Movement, in pixels per 1/60s step.
export const WALK_SPEED = 2.6;
export const SPRINT_SPEED = 3.7;
export const DRIBBLE_SPEED = 2.55;
export const SPRINT_DRAIN = 0.011;
export const SPRINT_REGEN = 0.006;
export const PASS_SPEED = 7.5;
export const SHOT_SPEED = 12.5;
export const BALL_FRICTION = 0.988;
export const BALL_STOP = 0.25;

// Teams. Azure (you) attack the right-hand goal; Crimson attack the left.
export const TEAM_YOU = 'you';
export const TEAM_CPU = 'cpu';
export const TEAMS = {
  [TEAM_YOU]: { name: 'AZURE', short: 'AZU', colour: '#2f7fe0', trim: '#bfe0ff', attacks: 1 },
  [TEAM_CPU]: { name: 'CRIMSON', short: 'CRI', colour: '#e04040', trim: '#ffc4c4', attacks: -1 },
};

// Formation spots, as fractions of the pitch (x along attack, y across).
// Each side fields a keeper, two defenders and two forwards.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.28, y: 0.28 },
  { role: 'DF', x: 0.28, y: 0.72 },
  { role: 'FW', x: 0.55, y: 0.32 },
  { role: 'FW', x: 0.55, y: 0.68 },
];

export const BEST_KEY = 'comet-kick-best-score';

// Lines the crowd and the announcer say.
export const LINES = {
  title: 'Ninety seconds. One comet. First to glory.',
  kickoff: 'Kick-off! Feed the comet — a blazing goal counts DOUBLE.',
  cometReady: 'THE BALL IS BLAZING — a goal now counts DOUBLE!',
  goal: 'GOAL!',
  cometGoal: 'COMET GOAL — DOUBLE POINTS!',
  suddenDeath: 'SUDDEN DEATH — next goal wins! The ball turns to GOLD.',
  fullTimeWin: 'FULL TIME — Azure take the Golden Hour!',
  fullTimeLose: 'FULL TIME — Crimson take the Golden Hour.',
  goldenWin: 'GOLDEN GOAL! Azure win it in sudden death!',
  goldenLose: 'GOLDEN GOAL! Crimson steal it in sudden death.',
  restart: 'Press R or click to play again.',
};
