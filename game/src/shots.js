// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (jump the fences, ovens and knives in time, slide under
// branches, chase corn), so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 22;
const CHASE_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

/**
 * Look at the nearest obstacle ahead: jump a fence, hay bale, oven or knife
 * when it is close and the turkey is on the ground; slide under a branch.
 * `late` makes the pilot react too late, so it gets caught, as a hurried
 * player is.
 */
function autopilot(state, late) {
  const player = state.player;
  const horizon = late ? 120 : 250;
  let nearest = null;
  let nearestDx = Infinity;
  for (const o of state.obstacles) {
    if (!o.active) continue;
    const dx = o.wx - state.worldX - player.x;
    if (dx < -20 || dx > horizon) continue;
    if (dx < nearestDx) { nearestDx = dx; nearest = o; }
  }
  if (!nearest) return { jump: false, slide: false };
  if (nearest.kind === 'branch') return { jump: false, slide: nearestDx < 260 };
  if (player.grounded && nearestDx < (late ? 70 : 200)) return { jump: true, slide: false };
  // Flap in the air, late and low, to stay over a wide oven or a second
  // fence. Never flap over hay or a knife: it extends the jump and lands
  // the turkey on the trap that follows.
  if (!player.grounded && player.vy > 0 && nearestDx < 90
    && (nearest.kind === 'oven' || nearest.kind === 'fence')) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

/**
 * Set `world` to the named scene (start, play, chase or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'chase') {
    // Run a while, then stage the signature chase frame: the farmer right
    // on the turkey's tail and a spinning knife just ahead.
    for (let i = 0; i < CHASE_SECONDS / STEP; i += 1) {
      const act = autopilot(world.state, false);
      if (world.step(STEP, act.jump, act.slide, false) & (EVENT_OVER | EVENT_WIN)) break;
    }
    const s = world.state;
    s.farmerGap = 58;
    const knifeAhead = s.obstacles.some((o) => o.active && o.kind === 'knife'
      && o.wx - s.worldX > 120 && o.wx - s.worldX < 420);
    if (!knifeAhead) {
      const slot = s.obstacles.find((o) => !o.active);
      if (slot) {
        slot.active = true;
        slot.kind = 'knife';
        slot.wx = s.worldX + s.player.x + 320;
        slot.width = 74;
        slot.height = 32;
        slot.passed = false;
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const late = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    const act = autopilot(world.state, late);
    const events = world.step(STEP, act.jump, act.slide, false);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
  const over = world.state.over;
  const won = world.state.won;
  return {
    screen: over ? SCREEN_OVER : won ? SCREEN_WIN : SCREEN_PLAY,
    best: world.state.score,
  };
}

export { FIELD, TURKEY };
