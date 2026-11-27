// The game's rules and state, with no drawing and no browser in it: a turkey
// runs right across a farmyard toward the woods, jumping fences, hay bales,
// ovens and carving knives, sliding under low branches, and grabbing corn,
// pumpkins and golden feathers while the farmer chases from behind. step()
// advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound. Nothing
// here allocates after createWorld returns.
import {
  FARMER, FIELD, GOAL_M, LIVES, PX_PER_M, RUN, SCORE, SPAWN, TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_FEATHER = 16;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_BRANCH = 'branch';
export const KIND_CORN = 'corn';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_FEATHER = 'feather';

// Obstacle shapes: height is measured up from the ground, except a branch,
// which hangs down from above (its top is high, its bottom is low).
const OBSTACLES = {
  [KIND_FENCE]: { width: 46, height: 62, slide: false },
  [KIND_HAY]: { width: 82, height: 54, slide: false },
  [KIND_OVEN]: { width: 88, height: 98, slide: false },
  [KIND_KNIFE]: { width: 74, height: 32, slide: false },
  [KIND_BRANCH]: { width: 96, height: 58, slide: true },
};

const POOL_OBSTACLES = 24;
const POOL_PICKUPS = 32;

function overlaps(ax, aw, ay, ah, bx, bw, by, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random) {
  const player = {
    x: TURKEY.x, y: FIELD.groundY - TURKEY.height, width: TURKEY.width,
    height: TURKEY.height, vy: 0, grounded: true, sliding: false,
    slideTimer: 0, invulnerable: 0, runPhase: 0, airJumps: 0,
  };
  const obstacles = [];
  for (let i = 0; i < POOL_OBSTACLES; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, wx: 0, width: 0, height: 0, passed: false });
  }
  const pickups = [];
  for (let i = 0; i < POOL_PICKUPS; i += 1) {
    pickups.push({ active: false, kind: KIND_CORN, wx: 0, y: 0, width: 30, height: 30, taken: false });
  }
  const state = {
    player, obstacles, pickups, worldX: 0, distance: 0, score: 0, bonus: 0,
    lives: LIVES, level: 1, elapsed: 0, speed: RUN.startSpeed,
    farmerGap: FARMER.startGap, nextSpawn: 900, won: false, over: false,
  };

  function reset() {
    player.y = FIELD.groundY - TURKEY.height;
    player.vy = 0;
    player.grounded = true;
    player.sliding = false;
    player.slideTimer = 0;
    player.invulnerable = 0;
    player.runPhase = 0;
    for (const o of obstacles) { o.active = false; o.passed = false; }
    for (const p of pickups) { p.active = false; p.taken = false; }
    state.worldX = 0;
    state.distance = 0;
    state.score = 0;
    state.bonus = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.speed = RUN.startSpeed;
    state.farmerGap = FARMER.startGap;
    state.nextSpawn = 900;
    state.won = false;
    state.over = false;
  }

  function freeObstacle() {
    for (const o of obstacles) if (!o.active) return o;
    return null;
  }

  function freePickup() {
    for (const p of pickups) if (!p.active) return p;
    return null;
  }

  function spawnObstacle(kind, wx) {
    const o = freeObstacle();
    if (!o) return;
    const shape = OBSTACLES[kind];
    o.active = true;
    o.kind = kind;
    o.wx = wx;
    o.width = shape.width;
    o.height = shape.height;
    o.passed = false;
  }

  function spawnPickup(kind, wx, y) {
    const p = freePickup();
    if (!p) return;
    p.active = true;
    p.kind = kind;
    p.wx = wx;
    p.y = y;
    p.width = kind === KIND_FEATHER ? 34 : 30;
    p.height = kind === KIND_FEATHER ? 30 : 30;
    p.taken = false;
  }

  function spawnChunk(atWx) {
    const roll = random();
    const gap = SPAWN.minGap + random() * (SPAWN.maxGap - SPAWN.minGap);
    // A row of corn on open ground, no obstacle at all.
    if (roll < 0.16) {
      for (let i = 0; i < 4; i += 1) spawnPickup(KIND_CORN, atWx + i * 52, FIELD.groundY - 42);
    } else if (roll < 0.30) {
      // Fence with a corn arc over it: jump and eat.
      spawnObstacle(KIND_FENCE, atWx);
      spawnPickup(KIND_CORN, atWx - 60, FIELD.groundY - 150);
      spawnPickup(KIND_CORN, atWx + 8, FIELD.groundY - 185);
      spawnPickup(KIND_CORN, atWx + 76, FIELD.groundY - 150);
    } else if (roll < 0.42) {
      // Low branch to slide under, corn low behind it.
      spawnObstacle(KIND_BRANCH, atWx);
      spawnPickup(KIND_CORN, atWx + 130, FIELD.groundY - 42);
      spawnPickup(KIND_CORN, atWx + 182, FIELD.groundY - 42);
    } else if (roll < 0.54) {
      // Hay bale, then a spinning knife a little later. The gap is wide
      // enough that one jump never lands the turkey on the knife, even at
      // top speed, when a jump covers ~540 px of world.
      spawnObstacle(KIND_HAY, atWx);
      spawnObstacle(KIND_KNIFE, atWx + 420);
    } else if (roll < 0.64) {
      // The oven: tall, hot, and worth jumping early.
      spawnObstacle(KIND_OVEN, atWx);
      spawnPickup(KIND_PUMPKIN, atWx + 170, FIELD.groundY - 40);
    } else if (roll < 0.74) {
      // Golden feather high over a fence.
      spawnObstacle(KIND_FENCE, atWx);
      spawnPickup(KIND_FEATHER, atWx + 6, FIELD.groundY - 205);
    } else if (roll < 0.84) {
      // Knife trap, then a pumpkin on the far side.
      spawnObstacle(KIND_KNIFE, atWx);
      spawnPickup(KIND_PUMPKIN, atWx + 160, FIELD.groundY - 40);
    } else if (roll < 0.92) {
      // Two fences close together: jump, land, jump again. The gap is wide
      // enough that one jump never lands the turkey on the second fence,
      // even at top speed.
      spawnObstacle(KIND_FENCE, atWx);
      spawnObstacle(KIND_FENCE, atWx + 420);
    } else {
      // A lone scarecrow branch over a corn row.
      spawnObstacle(KIND_BRANCH, atWx);
      for (let i = 0; i < 3; i += 1) spawnPickup(KIND_CORN, atWx + 140 + i * 52, FIELD.groundY - 42);
    }
    return gap;
  }

  function playerBox() {
    // player.y is the turkey's top: on the ground it is groundY - height, in
    // the air it rises with the jump, so a jump really clears obstacles. A
    // sliding turkey is low: its top is groundY - slideHeight, not player.y.
    // The box is a little narrower than the drawing, as in most runners.
    if (player.sliding) return { x: player.x + 8, w: 48, y: FIELD.groundY - TURKEY.slideHeight, h: TURKEY.slideHeight };
    return { x: player.x + 8, w: 48, y: player.y, h: TURKEY.height };
  }

  /**
   * One fixed step. `jump` is a fresh press this step; `slideHeld` is Down/S
   * held down. With `harmless` set (the title screen's backdrop) the world
   * scrolls but nothing can hurt the turkey and nothing scores.
   */
  function step(dt, jump, slideHeld, harmless) {
    let events = 0;
    if (state.won || state.over) return events;
    state.elapsed += dt;
    state.level = Math.min(RUN.maxLevel, 1 + Math.floor(state.elapsed / RUN.secondsPerLevel));
    state.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + RUN.speedPerLevel * (state.level - 1));
    state.worldX += state.speed * dt;
    state.distance = state.worldX / PX_PER_M;
    player.runPhase += dt * (state.speed / 28);

    // Jump and slide. A jump cancels a slide, so a branch followed by a
    // fence is still survivable; holding slide keeps the turkey low until
    // it is released, and the slide lingers briefly after release. The
    // turkey has one jump in the air too (a flap), for wide ovens and
    // fences that arrive close together.
    if (jump) {
      if (player.grounded) {
        player.sliding = false;
        player.slideTimer = 0;
        player.vy = -TURKEY.jumpSpeed;
        player.grounded = false;
        player.airJumps = 1;
      } else if (player.airJumps > 0) {
        player.airJumps -= 1;
        player.vy = -TURKEY.jumpSpeed * 0.92;
      }
    }
    if (player.grounded && slideHeld) {
      player.sliding = true;
      player.slideTimer = TURKEY.slideTime;
    } else if (player.slideTimer > 0) {
      player.slideTimer -= dt;
      if (player.slideTimer <= 0) player.sliding = false;
    }
    if (!player.grounded) player.sliding = false;
    if (!player.grounded) {
      player.vy += TURKEY.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - TURKEY.height) {
        player.y = FIELD.groundY - TURKEY.height;
        player.vy = 0;
        player.grounded = true;
        player.airJumps = 0;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // The farmer: he gains when the turkey runs clean, lunges on every hit.
    if (!harmless) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + RUN.cleanGapGain * dt);
    }

    // Spawn ahead, retire behind.
    while (state.nextSpawn < state.worldX + 1500) {
      state.nextSpawn += spawnChunk(state.nextSpawn);
      state.nextSpawn += Math.max(SPAWN.minGapFloor, SPAWN.maxGap - SPAWN.levelShrink * (state.level - 1));
    }
    const box = playerBox();
    for (const o of obstacles) {
      if (!o.active) continue;
      const sx = o.wx - state.worldX;
      if (sx + o.width < -80) { o.active = false; continue; }
      if (sx > FIELD.width + 80) continue;
      if (!harmless && !o.passed && sx + o.width < player.x) {
        o.passed = true;
        state.bonus += SCORE.dodge;
      }
      if (harmless || player.invulnerable > 0) continue;
      const oy = o.kind === KIND_BRANCH
        ? FIELD.groundY - 118
        : FIELD.groundY - o.height;
      const oh = o.kind === KIND_BRANCH ? 58 : o.height;
      if (overlaps(box.x, box.w, box.y, box.h, sx, o.width, oy, oh)) {
        o.active = false;
        state.lives -= 1;
        player.invulnerable = TURKEY.invulnerable;
        state.farmerGap = Math.max(FARMER.grabGap + 8, state.farmerGap - RUN.hitGapLoss);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true;
          events |= EVENT_OVER;
          break;
        }
      }
    }
    if (!state.over) {
      for (const p of pickups) {
        if (!p.active || p.taken) continue;
        const sx = p.wx - state.worldX;
        if (sx + p.width < -80) { p.active = false; continue; }
        if (sx > FIELD.width + 80) continue;
        if (harmless) continue;
        if (overlaps(box.x, box.w, box.y, box.h, sx, p.width, p.y, p.height)) {
          p.taken = true;
          p.active = false;
          state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + RUN.collectGapGain);
          if (p.kind === KIND_CORN) { state.bonus += SCORE.corn; events |= EVENT_PICKUP; }
          else if (p.kind === KIND_PUMPKIN) { state.bonus += SCORE.pumpkin; events |= EVENT_PICKUP; }
          else { state.bonus += SCORE.feather; events |= EVENT_FEATHER; }
        }
      }
    }
    state.score = state.bonus + Math.floor(state.distance) * SCORE.metre;
    if (!harmless && state.distance >= GOAL_M) {
      state.won = true;
      events |= EVENT_WIN;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
