// Gobble Run — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. The turkey runs right across a farmyard
// toward the woods 1500 m away, chased by the farmer.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres of freedom: reach this distance and the turkey escapes. */
export const GOAL_M = 1500;
/** Pixels of world per metre, for distance and speed. */
export const PX_PER_M = 40;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 66,
  slideHeight: 34,
  jumpSpeed: 980,
  gravity: 2100,
  invulnerable: 1.6,
  slideTime: 0.65,
};

export const FARMER = {
  width: 62,
  height: 92,
  startGap: 170,
  maxGap: 210,
  grabGap: 26,
};

export const LIVES = 3;

export const RUN = {
  startSpeed: 330,
  speedPerLevel: 42,
  maxSpeed: 640,
  /** Seconds of play per level; speed and spawn density stop growing at max level. */
  secondsPerLevel: 14,
  maxLevel: 10,
  cleanGapGain: 9,
  hitGapLoss: 78,
  collectGapGain: 14,
};

/** Spawn spacing in world pixels, shrinking as levels rise. */
export const SPAWN = { minGap: 340, maxGap: 620, levelShrink: 22, minGapFloor: 260 };

export const SCORE = { corn: 10, pumpkin: 25, feather: 50, metre: 1, dodge: 5 };

export const PALETTE = {
  backdrop: '#2b1a2e',
  skyTop: '#f7a94b',
  skyMid: '#f2823f',
  skyLow: '#e85d75',
  sun: '#ffe9a8',
  cloud: '#ffd9b0',
  hillFar: '#7a5a7e',
  hillNear: '#5d7a4a',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  silo: '#b9c0c7',
  ground: '#8a6a3b',
  dirt: '#b98d54',
  grass: '#6f9a44',
  grassDark: '#557a33',
  fence: '#7a5230',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#8f4a1f'],
  head: '#e8dcc8',
  beak: '#f2a541',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerHat: '#e8c96a',
  farmerSkin: '#e8b98a',
  farmerBeard: '#d8d2c4',
  knife: '#dfe3e8',
  knifeHandle: '#3a2a1a',
  oven: '#26262e',
  ovenFire: '#ff9a2e',
  hay: '#e8c96a',
  hayDark: '#c9a44a',
  corn: '#f2c94c',
  cornHusk: '#5d8a3a',
  pumpkin: '#e8722a',
  feather: '#ffd94d',
  panel: '#2a2118',
  panelEdge: '#e8a33c',
  text: '#fff6e8',
  muted: '#d8b98a',
  danger: '#ff5a4e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
