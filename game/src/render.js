// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. An autumn farm at sunset: barn and silo behind the
// start, fence posts and pumpkins scrolling past, the farmer chasing with his
// carving knife, and the woods waiting 1500 m away. Flat shapes and canvas
// text for the HUD and the panels.
import { FARMER, FIELD, FONT, GOAL_M, LIVES, PALETTE, TURKEY } from './config.js';
import {
  KIND_BRANCH, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAY,
  KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distLabel = cachedLabel('');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('Score ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function sky() {
    const grad = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1050, 150, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 233, 168, 0.35)';
    context.beginPath();
    context.arc(1050, 150, 74, 0, Math.PI * 2);
    context.fill();
  }

  function clouds(worldX) {
    context.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 7; i += 1) {
      const cx = ((i * 397 + 120 - worldX * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 60 + hash(i * 3 + 1) * 130;
      const s = 0.7 + hash(i * 7 + 2) * 0.7;
      context.beginPath();
      context.ellipse(cx, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44 * s, cy + 6, 44 * s, 16 * s, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function hills(worldX) {
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wx = x + worldX * 0.25;
      context.lineTo(x, FIELD.groundY - 70 - Math.sin(wx * 0.004) * 34 - Math.sin(wx * 0.0013) * 22);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // The woods at the end of the run, and a few trees along the way.
    context.fillStyle = PALETTE.hillNear;
    for (let i = 0; i < 12; i += 1) {
      const tx = ((i * 613 - worldX * 0.5) % 1600 + 1600) % 1600 - 160;
      const th = 70 + hash(i * 11) * 60;
      context.beginPath();
      context.moveTo(tx, FIELD.groundY);
      context.lineTo(tx + 26, FIELD.groundY - th);
      context.lineTo(tx + 52, FIELD.groundY);
      context.closePath();
      context.fill();
    }
  }

  function barn(worldX) {
    const bx = 60 - worldX;
    if (bx > FIELD.width || bx < -420) return;
    context.fillStyle = PALETTE.barn;
    context.fillRect(bx, 430, 240, 190);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(bx - 14, 432);
    context.lineTo(bx + 120, 350);
    context.lineTo(bx + 254, 432);
    context.closePath();
    context.fill();
    context.fillStyle = '#fff6e8';
    context.fillRect(bx + 96, 500, 48, 120);
    context.strokeStyle = '#7c2d22';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(bx + 96, 500);
    context.lineTo(bx + 144, 620);
    context.moveTo(bx + 144, 500);
    context.lineTo(bx + 96, 620);
    context.stroke();
    // Silo beside the barn.
    context.fillStyle = PALETTE.silo;
    context.fillRect(bx + 262, 400, 74, 220);
    context.beginPath();
    context.ellipse(bx + 299, 400, 37, 22, 0, Math.PI, 0);
    context.fill();
  }

  function ground(worldX) {
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.dirt;
    context.fillRect(0, FIELD.groundY + 26, FIELD.width, 44);
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 12);
    // Fence posts scrolling past, every 130 px of world.
    context.fillStyle = PALETTE.fence;
    const first = Math.floor(worldX / 130);
    for (let i = first; i < first + 12; i += 1) {
      const sx = i * 130 - worldX;
      if (sx < -20 || sx > FIELD.width + 20) continue;
      context.fillRect(sx, FIELD.groundY - 58, 10, 58);
      context.fillRect(sx - 4, FIELD.groundY - 62, 18, 8);
    }
    context.fillRect(0, FIELD.groundY - 44, FIELD.width, 7);
    // Pumpkins and grass tufts dotted along the field.
    for (let i = first; i < first + 12; i += 1) {
      const sx = i * 130 - worldX + 62;
      if (sx < -30 || sx > FIELD.width + 30) continue;
      if (hash(i * 5 + 3) < 0.45) {
        context.fillStyle = PALETTE.pumpkin;
        context.beginPath();
        context.ellipse(sx, FIELD.groundY - 12, 15, 11, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.grassDark;
        context.fillRect(sx - 2, FIELD.groundY - 28, 4, 8);
      }
      context.strokeStyle = PALETTE.grassDark;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(sx + 34, FIELD.groundY);
      context.lineTo(sx + 30, FIELD.groundY - 12);
      context.moveTo(sx + 38, FIELD.groundY);
      context.lineTo(sx + 42, FIELD.groundY - 11);
      context.stroke();
    }
  }

  function drawCorn(x, y) {
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.ellipse(x, y + 14, 13, 9, -0.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(x, y, 11, 17, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d8a92e';
    for (let i = -1; i <= 1; i += 1) context.fillRect(x + i * 6 - 1, y - 12, 2, 24);
  }

  function drawPumpkin(x, y) {
    context.fillStyle = PALETTE.pumpkin;
    context.beginPath();
    context.ellipse(x, y, 17, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#c25a1a';
    context.fillRect(x - 2, y - 14, 4, 6);
    context.fillStyle = PALETTE.grassDark;
    context.fillRect(x + 1, y - 20, 4, 8);
  }

  function drawFeather(x, y, t) {
    const bob = Math.sin(t * 3 + x * 0.05) * 4;
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(x, y + bob, 9, 16, 0.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9a44a';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x - 4, y + bob + 12);
    context.lineTo(x + 6, y + bob - 12);
    context.stroke();
  }

  function drawKnifeTrap(x, y, w, h, t) {
    // A carving knife spinning on a pivot, blade flashing as it turns.
    const cx = x + w / 2;
    const cy = y + h / 2;
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(cx - 5, cy - 4, 10, 8);
    context.save();
    context.translate(cx, cy);
    context.rotate(t * 5);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(0, -6);
    context.lineTo(w / 2, 0);
    context.lineTo(0, 6);
    context.closePath();
    context.fill();
    context.restore();
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(cx, y + h - 2, w / 2, 5, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawOven(x, y, w, h, t) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(x, y, w, h);
    context.fillStyle = '#3a3a44';
    context.fillRect(x + 8, y + 8, w - 16, 26);
    const flick = 0.7 + Math.sin(t * 9) * 0.3;
    context.fillStyle = PALETTE.ovenFire;
    context.globalAlpha = flick;
    context.beginPath();
    context.moveTo(x + 16, y + h - 12);
    context.lineTo(x + w / 2, y + 42);
    context.lineTo(x + w - 16, y + h - 12);
    context.closePath();
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = '#ff5a4e';
    context.font = `bold 22px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('HOT!', x + w / 2, y - 8);
  }

  function drawFence(x, y, w, h) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(x, y + 8, 8, h - 8);
    context.fillRect(x + w - 8, y + 8, 8, h - 8);
    context.fillRect(x, y + 14, w, 9);
    context.fillRect(x, y + 34, w, 9);
    context.fillStyle = '#5d3d22';
    context.fillRect(x, y, w, 8);
  }

  function drawHay(x, y, w, h) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(x + 12, y + 10);
    context.lineTo(x + w - 12, y + h - 10);
    context.moveTo(x + w - 12, y + 10);
    context.lineTo(x + 12, y + h - 10);
    context.stroke();
  }

  function drawBranch(x, y, w) {
    // A low tree limb with leaves: slide under it.
    context.fillStyle = '#5d3d22';
    context.fillRect(x, y + 22, w, 14);
    context.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.ellipse(x + 12 + i * 18, y + 18 + (i % 2) * 10, 16, 11, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#fff6e8';
    context.font = `bold 18px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('DUCK!', x + w / 2, y + 52);
  }

  function drawTurkey(player, t) {
    const sliding = player.sliding;
    const cx = player.x + player.width / 2;
    // The turkey's bottom: the ground when running or sliding, rising with
    // the jump when airborne, so the picture matches the collision box.
    const base = sliding ? FIELD.groundY : player.y + TURKEY.height;
    const legSwing = player.grounded ? Math.sin(player.runPhase * 2.2) * 12 : 0;
    const bodyY = sliding ? base - 16 : base - 34;
    // Blink while invulnerable after a hit.
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 10) % 2 === 0) return;
    // Legs.
    context.strokeStyle = PALETTE.leg;
    context.lineWidth = 5;
    context.beginPath();
    if (player.grounded && !sliding) {
      context.moveTo(cx - 8, base - 14);
      context.lineTo(cx - 8 + legSwing, base);
      context.moveTo(cx + 8, base - 14);
      context.lineTo(cx + 8 - legSwing, base);
    } else if (sliding) {
      context.moveTo(cx - 10, base - 8);
      context.lineTo(cx - 26, base);
      context.moveTo(cx + 6, base - 8);
      context.lineTo(cx + 22, base);
    } else {
      context.moveTo(cx - 8, base - 20);
      context.lineTo(cx - 14, base - 2);
      context.moveTo(cx + 8, base - 20);
      context.lineTo(cx + 16, base - 4);
    }
    context.stroke();
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const ang = -Math.PI * 0.78 + (i * Math.PI * 0.56) / 4;
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.ellipse(cx - 22 + Math.cos(ang) * 4, bodyY - 6 + Math.sin(ang) * 26, 13, 26, ang + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, bodyY, sliding ? 34 : 26, sliding ? 14 : 24, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 6, bodyY + 6, 18, 14, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#a86a3a';
    context.beginPath();
    context.ellipse(cx - 4, bodyY - 2, 16, 10, -0.5, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle.
    const hx = cx + 22;
    const hy = sliding ? bodyY - 12 : bodyY - 30;
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(hx, hy, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(hx + 8, hy - 2);
    context.lineTo(hx + 24, hy + 3);
    context.lineTo(hx + 8, hy + 6);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(hx + 4, hy + 12, 5, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#222';
    context.beginPath();
    context.arc(hx + 4, hy - 3, 2.5, 0, Math.PI * 2);
    context.fill();
  }

  function drawFarmer(state, t) {
    const gap = state.farmerGap;
    const fx = state.player.x - gap - FARMER.width;
    if (fx < -FARMER.width - 10) return;
    const base = FIELD.groundY;
    const swing = Math.sin(state.player.runPhase * 2.2 + 1) * 14;
    const cx = fx + FARMER.width / 2;
    // Legs (overalls).
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(cx - 8, base - 34);
    context.lineTo(cx - 8 + swing, base);
    context.moveTo(cx + 8, base - 34);
    context.lineTo(cx + 8 - swing, base);
    context.stroke();
    // Body: shirt + overalls.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(cx - 20, base - 72, 40, 40);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(cx - 18, base - 52, 36, 22);
    // Head, beard, straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(cx + 4, base - 82, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerBeard;
    context.beginPath();
    context.ellipse(cx + 6, base - 72, 11, 9, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(cx - 12, base - 98, 36, 7);
    context.fillRect(cx - 4, base - 112, 22, 15);
    // Raised carving knife in his right hand.
    context.save();
    context.translate(cx + 24, base - 62);
    context.rotate(-0.7 + Math.sin(t * 2) * 0.12);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-4, 0, 8, 14);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-6, -2);
    context.lineTo(0, -38);
    context.lineTo(6, -2);
    context.closePath();
    context.fill();
    context.restore();
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(cx + 14, base - 70, 12, 10);
  }

  function drawHud(state, muted) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    const dist = Math.min(GOAL_M, Math.floor(state.distance));
    text(distLabel(`${dist} m / ${GOAL_M} m`), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    // Progress bar: barn to woods.
    const barX = FIELD.width / 2 - 170;
    const barY = 56;
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(barX, barY, 340, 12);
    context.fillStyle = PALETTE.corn;
    context.fillRect(barX, barY, Math.max(4, 340 * (dist / GOAL_M)), 12);
    context.fillStyle = PALETTE.text;
    context.font = `16px ${FONT}`;
    context.textAlign = 'left';
    context.fillText('🏠', barX - 26, barY + 12);
    context.fillText('🌲', barX + 344, barY + 12);
    // Lives as hearts.
    for (let life = 0; life < LIVES; life += 1) {
      const hx = FIELD.width - 150 + life * 36;
      context.fillStyle = life < state.lives ? PALETTE.danger : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(hx, 30, 9, 0, Math.PI * 2);
      context.arc(hx + 16, 30, 9, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(hx - 7, 32);
      context.lineTo(hx + 8, 52);
      context.lineTo(hx + 23, 32);
      context.closePath();
      context.fill();
    }
    text(muted ? 'M: sound off' : 'M: sound on', FIELD.width - 24, 700, 16, PALETTE.text, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 14, 10, 0.82)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  /** Paint one frame: the farm, then the HUD or a panel for the screen. */
  function draw(state, screen, best, muted) {
    const t = state.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    sky();
    clouds(state.worldX);
    hills(state.worldX);
    barn(state.worldX);
    ground(state.worldX);

    // Pickups and obstacles, in world order.
    for (const p of state.pickups) {
      if (!p.active) continue;
      const sx = p.wx - state.worldX;
      if (sx < -60 || sx > FIELD.width + 60) continue;
      if (p.kind === KIND_CORN) drawCorn(sx + 15, p.y + 15);
      else if (p.kind === KIND_PUMPKIN) drawPumpkin(sx + 15, p.y + 15);
      else if (p.kind === KIND_FEATHER) drawFeather(sx + 17, p.y + 15, t);
    }
    for (const o of state.obstacles) {
      if (!o.active) continue;
      const sx = o.wx - state.worldX;
      if (sx < -120 || sx > FIELD.width + 120) continue;
      if (o.kind === KIND_FENCE) drawFence(sx, FIELD.groundY - o.height, o.width, o.height);
      else if (o.kind === KIND_HAY) drawHay(sx, FIELD.groundY - o.height, o.width, o.height);
      else if (o.kind === KIND_OVEN) drawOven(sx, FIELD.groundY - o.height, o.width, o.height, t);
      else if (o.kind === KIND_KNIFE) drawKnifeTrap(sx, FIELD.groundY - o.height, o.width, o.height, t);
      else if (o.kind === KIND_BRANCH) drawBranch(sx, FIELD.groundY - 118, o.width);
    }

    drawFarmer(state, t);
    drawTurkey(state.player, t);

    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE RUN', [
        'Thanksgiving is coming — and you are the dinner.',
        'Run 1500 m to the woods. Jump fences, hay and ovens.',
        'Slide under branches. Grab corn and golden feathers.',
        'Three hits and the farmer catches you — dinner!',
        bestLabel(best),
      ], 'Space / click to run — Up jump, Down slide, P pause');
      return;
    }
    drawHud(state, muted);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The farmer waits. The oven stays hot.'], 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT FOR DINNER', [
        finalLabel(state.score),
        bestLabel(best),
        `You ran ${Math.floor(state.distance)} m before the farmer got you.`,
      ], 'Space / click to run again');
    } else if (screen === SCREEN_WIN) {
      drawPanel('ESCAPED!', [
        finalLabel(state.score),
        bestLabel(best),
        'You reached the woods — no Thanksgiving dinner today.',
      ], 'Space / click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
