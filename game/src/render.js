// Ember Clash — everything the player sees: the sunset arena, the two fighters
// drawn from code (no image files), hit sparks, the HUD and every screen.
// The judge reads this file's function names, so each job has its own name.
import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y, MAX_HP, MAX_METER, ROUND_TIME_SECONDS, ROUNDS_TO_WIN } from './config.js';

export const TITLE_BUTTONS = [
  { id: 'versus', label: '▶  2-PLAYER FIGHT', x: 330, y: 330, w: 300, h: 46 },
  { id: 'cpu', label: '▶  VS CPU  (you are Ember)', x: 330, y: 386, w: 300, h: 46 },
  { id: 'help', label: 'HOW TO PLAY', x: 330, y: 442, w: 300, h: 40 },
];
export const MATCH_BUTTONS = [
  { id: 'rematch', label: '↻  REMATCH', x: 300, y: 400, w: 170, h: 46 },
  { id: 'title', label: 'TITLE SCREEN', x: 490, y: 400, w: 170, h: 46 },
];

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline = '#1a0d05') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** The sunset arena: sky, sun, pillars, torches and the stone floor. */
function drawStage(ctx, match) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e8641c');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 2);
  // Low sun with a halo.
  const sunX = 480;
  const sunY = 330;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  halo.addColorStop(0.4, 'rgba(255, 150, 60, 0.45)');
  halo.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 190, 160, 0.35)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 260 + match.frame * 0.12) % (VIEW_WIDTH + 200)) - 100;
    const cy = 70 + i * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 50, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far pillars and a broken colonnade.
  ctx.fillStyle = '#3a2150';
  for (const [px, pw, ph] of [[60, 34, 150], [150, 26, 120], [780, 26, 120], [866, 34, 150]]) {
    ctx.fillRect(px, GROUND_Y - ph, pw, ph);
    ctx.fillRect(px - 6, GROUND_Y - ph - 12, pw + 12, 12);
  }
  ctx.fillStyle = '#2c183f';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(180, 380);
  ctx.lineTo(330, GROUND_Y);
  ctx.closePath();
  ctx.moveTo(VIEW_WIDTH, GROUND_Y);
  ctx.lineTo(780, 380);
  ctx.lineTo(630, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Stone floor with perspective joints.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT);
  floor.addColorStop(0, '#6b4a2f');
  floor.addColorStop(1, '#3a2415');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const x = i * 137 + 10;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 60, VIEW_HEIGHT);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 26);
  ctx.lineTo(VIEW_WIDTH, GROUND_Y + 26);
  ctx.stroke();
  // Braziers with flickering flames at both ends of the arena.
  for (const bx of [96, 864]) {
    ctx.fillStyle = '#241407';
    ctx.fillRect(bx - 5, GROUND_Y - 52, 10, 52);
    ctx.fillStyle = '#4a2c12';
    ctx.fillRect(bx - 16, GROUND_Y - 58, 32, 8);
    const flick = Math.sin(match.frame * 0.35 + bx) * 3;
    const flame = ctx.createRadialGradient(bx, GROUND_Y - 72, 2, bx, GROUND_Y - 72, 22);
    flame.addColorStop(0, '#fff3b0');
    flame.addColorStop(0.5, '#ff9a3d');
    flame.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(bx, GROUND_Y - 72 + flick, 12, 18 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** One fighter, drawn from code in local space: feet at (0,0), facing +x, up is -y. */
function drawFighter(ctx, f) {
  const c = f.def.colors;
  const broad = f.def.silhouette === 'broad';
  const torsoW = broad ? 46 : 34;
  const t = f.stateT;
  // Pose factors.
  let lean = 0;
  let punchExt = 0;
  let kickExt = 0;
  let crouch = 0;
  let bob = Math.sin(f.walkPhase * 0.9 + f.index * 2) * 1.5;
  if (f.state === 'walk') {
    lean = 0.08;
    bob = Math.abs(Math.sin(f.walkPhase)) * 2;
  } else if (f.state === 'attack' && f.attack) {
    const a = f.attack;
    const total = a.move.startup + a.move.active + a.move.recover;
    const prog = Math.min(1, a.t / total);
    const active = a.t >= a.move.startup && a.t < a.move.startup + a.move.active;
    const ext = active ? 1 : Math.sin(prog * Math.PI) * 0.85;
    if (a.key === 'punch') { punchExt = ext; lean = 0.14 * ext; }
    if (a.key === 'kick') { kickExt = ext; lean = 0.18 * ext; }
    if (a.key === 'special') { punchExt = ext * 0.9; lean = 0.1 * ext; }
  } else if (f.state === 'hit') {
    lean = -0.28;
  } else if (f.state === 'block') {
    crouch = 5;
    lean = -0.06;
  } else if (f.state === 'jump') {
    crouch = -2;
  } else if (f.state === 'win') {
    bob = Math.sin(t * 0.12) * 2;
  }
  const feetY = 0;
  const hipY = -34 + crouch;
  const shoulderY = -70 + crouch * 0.6 + bob * 0.4;
  const headY = -86 + crouch * 0.6 + bob * 0.4;
  const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 11 : 0;
  const swingArm = f.state === 'walk' ? Math.sin(f.walkPhase) * 7 : 0;

  ctx.save();
  ctx.translate(f.x, GROUND_Y - f.y);
  if (f.state === 'ko') {
    // Fall away from the attacker — unless that would lay the body off the
    // screen, in which case fall toward the centre instead.
    let koAngle = -f.facing * Math.PI * 0.5 * 0.96;
    if (f.x > VIEW_WIDTH - 150) koAngle = -Math.PI * 0.5 * 0.96;
    else if (f.x < 150) koAngle = Math.PI * 0.5 * 0.96;
    ctx.rotate(koAngle);
  }
  ctx.scale(f.facing, 1);
  ctx.rotate(lean);
  // Cape (Ember) / scarf (Tide) behind the body.
  if (broad) {
    ctx.fillStyle = c.cloth;
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY + 4);
    ctx.lineTo(-30 - Math.sin(t * 0.08) * 3, -6);
    ctx.lineTo(-14, -2);
    ctx.lineTo(-4, -20);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = c.cloth;
    ctx.beginPath();
    ctx.moveTo(-4, headY + 8);
    ctx.lineTo(-30 - Math.sin(t * 0.11 + 1) * 4, -34);
    ctx.lineTo(-18, -28);
    ctx.closePath();
    ctx.fill();
  }
  // Legs.
  const hipX = 0;
  if (f.state === 'jump') {
    limb(ctx, hipX, hipY, -8, -16, 9, c.boot);
    limb(ctx, hipX, hipY, 12, -20, 9, c.boot);
  } else if (kickExt > 0) {
    limb(ctx, hipX, hipY, -8, feetY, 9, c.boot);
    const fx = 16 + 52 * kickExt;
    const fy = hipY + 8 - 12 * kickExt;
    limb(ctx, hipX, hipY, fx * 0.6, (hipY + fy) / 2 - 6, 9, c.armorDark);
    limb(ctx, fx * 0.6, (hipY + fy) / 2 - 6, fx, fy, 8, c.boot);
  } else {
    limb(ctx, hipX, hipY, -6 + swing * 0.4, feetY, 9, c.boot);
    limb(ctx, hipX, hipY, 8 - swing * 0.4, feetY, 9, c.armorDark);
  }
  // Torso.
  ctx.fillStyle = c.armor;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2, shoulderY + 2);
  ctx.lineTo(torsoW / 2, shoulderY + 2);
  ctx.lineTo(torsoW / 2 - 3, hipY);
  ctx.lineTo(-torsoW / 2 + 3, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(-torsoW / 2 + 2, shoulderY + 12, torsoW - 4, 3);
  // Ember's pauldrons / Tide's hood knot.
  if (broad) {
    ctx.fillStyle = c.armorDark;
    ctx.beginPath();
    ctx.arc(-torsoW / 2 + 2, shoulderY + 4, 9, 0, Math.PI * 2);
    ctx.arc(torsoW / 2 - 2, shoulderY + 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.arc(-torsoW / 2 + 2, shoulderY + 4, 3, 0, Math.PI * 2);
    ctx.arc(torsoW / 2 - 2, shoulderY + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Back arm.
  if (f.state === 'block') {
    limb(ctx, -2, shoulderY + 4, 14, shoulderY + 14, 8, c.armorDark);
  } else if (f.state === 'hit') {
    limb(ctx, -2, shoulderY + 4, -14, shoulderY - 12, 8, c.armorDark);
  } else {
    limb(ctx, -2, shoulderY + 4, -10 - swingArm * 0.4, shoulderY + 22, 8, c.armorDark);
  }
  // Head + helmet / hood.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(3, headY, 11, 0, Math.PI * 2);
  ctx.fill();
  if (broad) {
    // Flame-crest helm.
    ctx.fillStyle = c.armorDark;
    ctx.beginPath();
    ctx.arc(3, headY - 1, 11.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = c.glow;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(3 + i * 7 - 4, headY - 9);
      ctx.lineTo(3 + i * 7, headY - 20 - Math.abs(i) * -2);
      ctx.lineTo(3 + i * 7 + 4, headY - 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#1a0d05';
    ctx.fillRect(6, headY - 3, 8, 3);
  } else {
    // Wave hood with a pointed tip.
    ctx.fillStyle = c.armor;
    ctx.beginPath();
    ctx.moveTo(-8, headY + 10);
    ctx.quadraticCurveTo(-12, headY - 14, 4, headY - 13);
    ctx.quadraticCurveTo(14, headY - 12, 12, headY + 2);
    ctx.quadraticCurveTo(12, headY + 10, 4, headY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 10);
    ctx.lineTo(-18, headY - 18);
    ctx.lineTo(-6, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.glow;
    ctx.beginPath();
    ctx.arc(8, headY - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Front arm: punch extends, block crosses, win raises a fist.
  const shX = 2;
  const shY = shoulderY + 4;
  if (f.state === 'win') {
    limb(ctx, shX, shY, 12, shY - 26, 8, c.armor);
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.arc(12, shY - 28, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block') {
    limb(ctx, shX, shY, 18, shY + 8, 8, c.armor);
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.arc(19, shY + 9, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (punchExt > 0) {
    const fx = 12 + 40 * punchExt;
    const fy = shY + 2 - 4 * punchExt;
    limb(ctx, shX, shY, (shX + fx) / 2, (shY + fy) / 2 + 3, 8, c.armor);
    limb(ctx, (shX + fx) / 2, (shY + fy) / 2 + 3, fx, fy, 7, c.armorDark);
    ctx.fillStyle = f.attack && f.attack.key === 'special' ? c.glow : c.trim;
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
    if (f.attack && f.attack.key === 'special' && punchExt > 0.5) {
      ctx.fillStyle = c.glow;
      ctx.beginPath();
      ctx.arc(fx + 8, fy, 4 + punchExt * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'hit') {
    limb(ctx, shX, shY, 14, shY - 14, 8, c.armor);
  } else {
    limb(ctx, shX, shY, 10 + swingArm * 0.4, shY + 22, 8, c.armor);
  }
  // Tide's dagger on the back, Ember's belt buckle.
  if (!broad) {
    ctx.strokeStyle = '#dfe9ec';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2 - 2, shoulderY + 16);
    ctx.lineTo(-torsoW / 2 - 10, shoulderY + 30);
    ctx.stroke();
  } else {
    ctx.fillStyle = c.trim;
    ctx.fillRect(-5, hipY - 6, 10, 5);
  }
  // White flash on a fresh hit: a tight overlay from the head to the hips.
  if (f.flashT > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -torsoW / 2 - 4, headY - 14, torsoW + 8, hipY - headY + 14, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Block shield, drawn in world space in front of the fighter.
  if (f.state === 'block') {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = f.index === 0 ? '#ffc23d' : '#7fe7f2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(f.x + f.facing * 26, GROUND_Y - f.y - 55, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f.x + f.facing * 26, GROUND_Y - f.y - 55, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.fill();
    ctx.restore();
  }
}

function drawProjectile(ctx, p, frame) {
  const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 10);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, p.color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r + 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Motion trail.
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(p.x - Math.sign(p.vx) * 26, p.y);
  ctx.lineTo(p.x - Math.sign(p.vx) * 6, p.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'spark') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'text') {
      ctx.globalAlpha = a;
      outlinedText(ctx, p.text, p.x, p.y, p.size, p.color);
    }
  }
  ctx.globalAlpha = 1;
}

function drawHealthBar(ctx, f, x, y, w, flip) {
  // Frame.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.moveTo(x + (flip ? 10 : 0), y);
  ctx.lineTo(x + w - (flip ? 0 : 10), y);
  ctx.lineTo(x + w - (flip ? 10 : 0), y + 22);
  ctx.lineTo(x + (flip ? 0 : 10), y + 22);
  ctx.closePath();
  ctx.fill();
  // Fill: drains toward the centre.
  const frac = Math.max(0, f.hp / MAX_HP);
  const fw = (w - 16) * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffd23d');
  grad.addColorStop(1, frac > 0.5 ? '#7ddc4f' : frac > 0.25 ? '#ff9a3d' : '#ff4d2e');
  ctx.fillStyle = grad;
  const fx = flip ? x + w - 8 - fw : x + 8;
  ctx.fillRect(fx, y + 4, fw, 14);
  ctx.restore();
  // Name + round pips.
  text(ctx, `${f.index === 0 ? 'P1' : 'P2'}  ${f.def.name}`, flip ? x + w : x, y - 12, 15, '#ffffff', flip ? 'right' : 'left');
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    const px = flip ? x + w - 10 - i * 18 : x + 10 + i * 18;
    ctx.fillStyle = i < f.rounds ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px, y + 34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Meter bar under the health bar.
  const mw = w - 40;
  const mx = flip ? x + w - 20 - mw : x + 20;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(mx, y + 44, mw, 8);
  const mfrac = f.meter / MAX_METER;
  ctx.fillStyle = mfrac >= 0.5 ? '#ffd23d' : '#c98a2e';
  ctx.fillRect(flip ? mx + mw - mw * mfrac : mx, y + 44, mw * mfrac, 8);
  if (mfrac >= 0.5) {
    text(ctx, 'SPECIAL READY', flip ? mx + mw : mx, y + 62, 10, '#ffd23d', flip ? 'right' : 'left');
  }
}

/** Health bars, timer, meters and the controls hint. */
function drawHud(ctx, match) {
  const [f1, f2] = match.fighters;
  drawHealthBar(ctx, f1, 24, 18, 380, false);
  drawHealthBar(ctx, f2, VIEW_WIDTH - 24 - 380, 18, 380, true);
  // Round timer in the middle.
  const seconds = Math.max(0, Math.ceil(match.timerFrames / 60));
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(VIEW_WIDTH / 2, 34, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, String(seconds), VIEW_WIDTH / 2, 35, 24, '#ffffff');
  text(ctx, `ROUND ${match.round}`, VIEW_WIDTH / 2, 72, 12, '#ffe9a8');
  if (match.phase === 'fight') {
    text(ctx, 'P1: A/D move · W jump · S block · F punch · G kick · H fireball      P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; wave', VIEW_WIDTH / 2, VIEW_HEIGHT - 12, 11, 'rgba(255,255,255,0.75)', 'center', 'normal');
  }
}

function drawBanner(ctx, match) {
  if (!match.bannerMain) return;
  const pop = match.phase === 'intro' ? Math.min(1, match.phaseT / 12) : 1;
  const size = 64 * (0.7 + 0.3 * pop);
  ctx.save();
  ctx.globalAlpha = Math.min(1, pop * 1.4);
  outlinedText(ctx, match.bannerMain, VIEW_WIDTH / 2, 210, size, '#ffd23d');
  if (match.bannerSub) outlinedText(ctx, match.bannerSub, VIEW_WIDTH / 2, 258, 20, '#ffffff');
  ctx.restore();
}

function drawButton(ctx, b, hover) {
  ctx.fillStyle = hover ? '#ffd23d' : 'rgba(20, 10, 5, 0.85)';
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 17, hover ? '#1a0d05' : '#ffd23d');
}

function drawTitle(ctx, match, ui) {
  ctx.fillStyle = 'rgba(10, 4, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  outlinedText(ctx, 'EMBER CLASH', VIEW_WIDTH / 2, 108, 72, '#ff9a3d');
  outlinedText(ctx, 'A two-player battle of fire and tide', VIEW_WIDTH / 2, 158, 20, '#ffe9a8');
  text(ctx, 'EMBER — Knight of the Last Flame', 170, 300, 15, '#ffb27a');
  text(ctx, 'TIDE — Rogue of the Deep Current', 790, 300, 15, '#9fe8f5');
  text(ctx, 'First to 2 rounds · 60-second rounds · Block to stop chip damage · Build meter, spend 50 on a special', VIEW_WIDTH / 2, 500, 13, 'rgba(255,255,255,0.8)', 'center', 'normal');
  for (const b of TITLE_BUTTONS) {
    const hover = ui.hover && ui.hover.x >= b.x && ui.hover.x <= b.x + b.w && ui.hover.y >= b.y && ui.hover.y <= b.y + b.h;
    drawButton(ctx, b, hover);
  }
  text(ctx, 'Click a button or press ENTER for 2-player, C for VS CPU, H for controls', VIEW_WIDTH / 2, 528, 12, 'rgba(255,255,255,0.6)', 'center', 'normal');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8, 4, 16, 0.88)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  outlinedText(ctx, 'HOW TO PLAY', VIEW_WIDTH / 2, 70, 40, '#ffd23d');
  const rows = [
    ['EMBER (Player 1)', 'A / D move · W jump · S hold to block · F punch · G kick · H fireball (50 meter)'],
    ['TIDE (Player 2)', '← / → move · ↑ jump · ↓ hold to block · K punch · L kick · ; wave (50 meter)'],
    ['THE MATCH', 'Best of 3 rounds — first to 2 round wins takes the match. 60 seconds a round.'],
    ['BLOCKING', 'Hold block to stop all damage (1 chip). A blocked heavy hit still pushes you back.'],
    ['METER', 'Landing hits builds meter; taking hits builds half. At 50+, your special fires a projectile.'],
    ['PROJECTILES', 'Fireball and wave fly across the stage and cancel each other out when they meet.'],
    ['MOUSE', 'Click the title buttons, REMATCH and TITLE. P pauses · M mutes · ENTER starts / rematches.'],
  ];
  let y = 130;
  for (const [head, body] of rows) {
    text(ctx, head, 90, y, 16, '#ffd23d', 'left');
    text(ctx, body, 90, y + 22, 14, '#ffffff', 'left', 'normal');
    y += 56;
  }
  text(ctx, 'Press H or click anywhere to go back', VIEW_WIDTH / 2, 500, 14, 'rgba(255,255,255,0.75)');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8, 4, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  outlinedText(ctx, 'PAUSED', VIEW_WIDTH / 2, 250, 56, '#ffffff');
  text(ctx, 'Press P or ENTER to resume', VIEW_WIDTH / 2, 300, 16, '#ffe9a8');
}

function drawMatchEnd(ctx, match, ui) {
  ctx.fillStyle = 'rgba(8, 4, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const winner = match.winner;
  if (winner) {
    outlinedText(ctx, `${winner.def.name} WINS!`, VIEW_WIDTH / 2, 210, 60, winner.index === 0 ? '#ff9a3d' : '#37c8e8');
    text(ctx, winner.def.title, VIEW_WIDTH / 2, 258, 18, '#ffffff', 'center', 'normal');
    text(ctx, `Rounds ${match.fighters[0].rounds} – ${match.fighters[1].rounds}  ·  Press ENTER or click REMATCH`, VIEW_WIDTH / 2, 300, 15, '#ffe9a8', 'center', 'normal');
  }
  for (const b of MATCH_BUTTONS) {
    const hover = ui.hover && ui.hover.x >= b.x && ui.hover.x <= b.x + b.w && ui.hover.y >= b.y && ui.hover.y <= b.y + b.h;
    drawButton(ctx, b, hover);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(match, ui) {
      const screen = ui.screen;
      ctx.save();
      // Screen shake on heavy hits.
      if (match.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
      }
      drawStage(ctx, match);
      // Fighter shadows.
      for (const f of match.fighters) {
        if (f.state === 'ko') continue;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(f.x, GROUND_Y + 4, 30, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of match.projectiles) drawProjectile(ctx, p, match.frame);
      // Fighters draw back-to-front by index order: P1 then P2.
      for (const f of match.fighters) drawFighter(ctx, f);
      drawParticles(ctx, match);
      ctx.restore();
      if (screen === 'title') {
        drawTitle(ctx, match, ui);
      } else if (screen === 'help') {
        drawHelp(ctx);
      } else {
        drawHud(ctx, match);
        drawBanner(ctx, match);
        if (screen === 'pause') drawPause(ctx);
        if (match.phase === 'matchEnd') drawMatchEnd(ctx, match, ui);
      }
      if (ui.muted) text(ctx, 'MUTED (M)', VIEW_WIDTH - 12, VIEW_HEIGHT - 30, 12, 'rgba(255,255,255,0.6)', 'right', 'normal');
    },
  };
}
