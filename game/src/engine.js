// Ember Clash — the fight engine: fixed 1/60 s steps, hit resolution, rounds,
// timer, projectiles, particles, hitstop and a simple CPU opponent for P2.
// It knows nothing about the keyboard, the canvas or sound: the main loop feeds
// it inputs and turns its returned events into sounds.
import {
  FIGHTER_WIDTH, FIGHTER_HEIGHT, GROUND_Y, INTRO_FRAMES, FIGHT_BANNER_FRAMES,
  KO_BANNER_FRAMES, MAX_HP, MAX_METER, MIN_FIGHTER_GAP, ROUND_TIME_SECONDS,
  ROUNDS_TO_WIN, SPECIAL_METER_COST, STAGE_LEFT, STAGE_RIGHT, STEP, VIEW_WIDTH,
  WALK_SPEED, JUMP_SPEED, GRAVITY,
} from './config.js';
import { createFighter, moveFor } from './fighters.js';

const HOME_X = [300, 660];

export function createMatch({ mode = 'versus', seed = 1, rng }) {
  const match = {
    mode, rng,
    frame: 0,
    phase: 'title', // title | intro | fight | ko | matchEnd
    phaseT: 0,
    round: 1,
    timerFrames: ROUND_TIME_SECONDS * 60,
    hitstop: 0,
    shake: 0,
    bannerMain: '',
    bannerSub: '',
    winner: null,
    fighters: [createFighter(0, HOME_X[0], 1), createFighter(1, HOME_X[1], -1)],
    projectiles: [],
    particles: [],
  };
  return match;
}

export function startMatch(match) {
  match.fighters = [createFighter(0, HOME_X[0], 1), createFighter(1, HOME_X[1], -1)];
  match.projectiles = [];
  match.particles = [];
  match.round = 1;
  match.timerFrames = ROUND_TIME_SECONDS * 60;
  match.hitstop = 0;
  match.shake = 0;
  match.winner = null;
  match.phase = 'intro';
  match.phaseT = 0;
  match.bannerMain = 'ROUND 1';
  match.bannerSub = 'Ember vs Tide — first to 2 rounds';
}

export function resetToTitle(match) {
  // Title pose: the fighters flank the buttons instead of standing behind them.
  match.fighters = [createFighter(0, 170, 1), createFighter(1, 790, -1)];
  match.projectiles = [];
  match.particles = [];
  match.phase = 'title';
  match.phaseT = 0;
  match.bannerMain = '';
  match.bannerSub = '';
  match.winner = null;
}

/** Test hook: hurt a fighter directly (used by the automated play-test only). */
export function debugHurt(match, index, damage) {
  const f = match.fighters[index];
  f.hp = Math.max(0, f.hp - damage);
  if (f.hp === 0 && f.state !== 'ko') {
    f.state = 'ko';
    f.stateT = 0;
    match.fighters[1 - index].rounds += 1; // the round pip lights up at the K.O.
    match.winner = match.fighters[1 - index];
    match.phase = 'ko';
    match.phaseT = 0;
    match.bannerMain = 'K.O.!';
    match.bannerSub = `${match.winner.def.name} WINS THE ROUND`;
  }
}

function spawnSparks(match, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = match.rng.range(0, Math.PI * 2);
    const sp = match.rng.range(60, 320);
    match.particles.push({
      kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 14, max: 14, size: match.rng.range(2, 5), color,
    });
  }
}

function spawnDust(match, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    match.particles.push({
      kind: 'dust', x: x + match.rng.range(-14, 14), y: y - match.rng.range(0, 6),
      vx: match.rng.range(-40, 40), vy: match.rng.range(-70, -10),
      life: 18, max: 18, size: match.rng.range(3, 6), color: '#c9b18a',
    });
  }
}

function spawnDamageNumber(match, x, y, text, color) {
  match.particles.push({
    kind: 'text', x, y, vx: 0, vy: -55, life: 40, max: 40, size: 20, color, text,
  });
}

function spawnEmber(match) {
  const x = match.rng.range(60, VIEW_WIDTH - 60);
  match.particles.push({
    kind: 'ember', x, y: GROUND_Y + 4, vx: match.rng.range(-8, 8), vy: match.rng.range(-46, -22),
    life: 150, max: 150, size: match.rng.range(1.5, 3), color: match.rng.pick(['#ff9a3d', '#ffc23d', '#ff6a1a']),
  });
}

function bodyTop(f) { return GROUND_Y - FIGHTER_HEIGHT - f.y; }
function bodyBottom(f) { return GROUND_Y - f.y; }

function startAttack(f, key) {
  const move = moveFor(f, key);
  if (key === 'special' && f.meter < SPECIAL_METER_COST) return false;
  if (key === 'special') f.meter -= SPECIAL_METER_COST;
  f.state = 'attack';
  f.stateT = 0;
  f.attack = { key, t: 0, didHit: false, spawned: false, move };
  return true;
}

function resolveHit(match, att, def, move, events) {
  const blocked = def.state === 'block' && def.onGround && def.stunT <= 0;
  const dir = Math.sign(def.x - att.x) || att.facing;
  const contactX = def.x - dir * (FIGHTER_WIDTH / 2);
  const contactY = GROUND_Y - 70 - def.y;
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1);
    def.stunT = move.blockstun;
    def.stateT = 0;
    def.vx = dir * 90;
    def.meter = Math.min(MAX_METER, def.meter + move.meterGain / 4);
    spawnSparks(match, contactX, contactY, '#7fe7f2', 6);
    events.push('block');
    return;
  }
  def.hp = Math.max(0, def.hp - move.damage);
  def.state = 'hit';
  def.stateT = 0;
  def.stunT = move.hitstun;
  def.vx = dir * move.knockback;
  def.flashT = 6;
  att.meter = Math.min(MAX_METER, att.meter + move.meterGain);
  def.meter = Math.min(MAX_METER, def.meter + move.meterGain / 2);
  match.hitstop = Math.max(match.hitstop, move.hitstop);
  match.shake = Math.max(match.shake, move.damage * 0.7);
  spawnSparks(match, contactX, contactY, '#ffd23d', move.damage >= 10 ? 14 : 9);
  spawnDamageNumber(match, contactX, contactY - 24, `-${move.damage}`, '#ffffff');
  events.push(move.damage >= 10 ? 'kick' : 'hit');
  if (def.hp <= 0) {
    def.state = 'ko';
    def.stateT = 0;
    def.vx = dir * 320;
    att.rounds += 1; // the round pip lights up the moment the K.O. lands
    match.winner = att;
    match.phase = 'ko';
    match.phaseT = 0;
    match.bannerMain = 'K.O.!';
    match.bannerSub = `${att.def.name} WINS THE ROUND`;
    events.push('ko');
  }
}

function attackHitTest(match, att, def, move, events) {
  if (def.state === 'ko' || att.attack.didHit) return;
  const front = att.x + att.facing * (FIGHTER_WIDTH / 2);
  const reach = att.facing > 0
    ? { x0: front, x1: front + move.range }
    : { x0: front - move.range, x1: front };
  const hurtX0 = def.x - FIGHTER_WIDTH / 2;
  const hurtX1 = def.x + FIGHTER_WIDTH / 2;
  const overlapX = reach.x0 < hurtX1 && reach.x1 > hurtX0;
  const atkTop = GROUND_Y - 115 - att.y;
  const atkBottom = GROUND_Y - 25 - att.y;
  const overlapY = atkTop < bodyBottom(def) && atkBottom > bodyTop(def);
  if (overlapX && overlapY) {
    att.attack.didHit = true;
    resolveHit(match, att, def, move, events);
  }
}

function updateFighter(match, f, foe, input, events) {
  f.stateT += 1;
  if (f.flashT > 0) f.flashT -= 1;
  if (f.stunT > 0) f.stunT -= 1;
  // Buffer attack/jump edges while the fighter cannot act (hitstun, blockstun,
  // mid-attack): they fire on the first actionable frame, up to 10 frames
  // later, so a press is never swallowed by a state change.
  if (input.punch || input.kick || input.special || input.jump) {
    f.buffer.punch = f.buffer.punch || input.punch;
    f.buffer.kick = f.buffer.kick || input.kick;
    f.buffer.special = f.buffer.special || input.special;
    f.buffer.jump = f.buffer.jump || input.jump;
    f.buffer.age = 0;
  } else {
    f.buffer.age += 1;
  }
  if (f.buffer.age > 10) {
    f.buffer.punch = f.buffer.kick = f.buffer.special = f.buffer.jump = false;
  }
  const act = {
    ...input,
    punch: input.punch || f.buffer.punch,
    kick: input.kick || f.buffer.kick,
    special: input.special || f.buffer.special,
    jump: input.jump || f.buffer.jump,
  };
  if (f.state === 'ko' || f.state === 'win') {
    f.vx *= 0.86;
    f.x += f.vx * STEP;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
    return;
  }
  // Face the opponent while standing, walking or blocking.
  if (f.onGround && (f.state === 'idle' || f.state === 'walk' || f.state === 'block')) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
  if (f.state === 'hit') {
    f.x += f.vx * STEP;
    f.vx *= 0.86;
    if (f.stunT <= 0) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'block') {
    f.x += f.vx * STEP;
    f.vx *= 0.86;
    if (f.stunT <= 0 && (!input.block || !f.onGround)) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'attack') {
    const atk = f.attack;
    atk.t += 1;
    if (atk.key === 'special' && !atk.spawned && atk.t >= atk.move.startup) {
      atk.spawned = true;
      const px = f.x + f.facing * (FIGHTER_WIDTH / 2 + 14);
      match.projectiles.push({
        x: px, y: GROUND_Y - 62 - f.y, vx: f.facing * 470, owner: f.index,
        r: 12, damage: 12, knockback: 230, hitstun: 17, blockstun: 12, hitstop: 6,
        color: f.index === 0 ? '#ff7a1a' : '#37c8e8', life: 240,
      });
      events.push('special');
    }
    if (atk.t >= atk.move.startup && atk.t < atk.move.startup + atk.move.active) {
      if (atk.key !== 'special') attackHitTest(match, f, foe, atk.move, events);
    }
    const total = atk.move.startup + atk.move.active + atk.move.recover;
    if (atk.t >= total) { f.state = 'idle'; f.stateT = 0; f.attack = null; }
    // Attacks freeze horizontal movement, except a little drift in the air.
    if (!f.onGround) f.x += f.vx * STEP;
  } else {
    // idle / walk / jump: read movement and new attacks (buffered edges included).
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (act.jump && f.onGround) {
      f.vy = f.def.jumpSpeed;
      f.onGround = false;
      f.state = 'jump';
      f.stateT = 0;
      spawnDust(match, f.x, GROUND_Y, 5);
      events.push('jump');
    } else if (input.block && f.onGround) {
      f.state = 'block';
      f.stateT = 0;
    } else if (act.punch) {
      startAttack(f, 'punch');
      events.push('swing');
    } else if (act.kick) {
      startAttack(f, 'kick');
      events.push('swing');
    } else if (act.special && f.onGround) {
      if (startAttack(f, 'special')) events.push('swing');
    } else if (dir !== 0) {
      const speed = f.onGround ? f.def.walkSpeed : f.def.walkSpeed * 0.7;
      f.x += dir * speed * STEP;
      if (f.onGround) { f.state = 'walk'; f.walkPhase += STEP * 11; }
    } else if (f.onGround) {
      f.state = 'idle';
    }
    // The actionable frame consumed whatever was buffered.
    f.buffer.punch = f.buffer.kick = f.buffer.special = f.buffer.jump = false;
    f.buffer.age = 99;
  }
  // Vertical physics (shared by jump and knockback lift).
  if (!f.onGround) {
    f.vy -= GRAVITY * STEP;
    f.y += f.vy * STEP;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      f.onGround = true;
      spawnDust(match, f.x, GROUND_Y, 6);
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
}

function updateProjectiles(match, events) {
  const [f1, f2] = match.fighters;
  for (const p of match.projectiles) {
    p.x += p.vx * STEP;
    p.life -= 1;
    const foe = match.fighters[1 - p.owner];
    if (foe.state !== 'ko') {
      const dx = Math.abs(p.x - foe.x);
      const top = bodyTop(foe);
      const bottom = bodyBottom(foe);
      if (dx < FIGHTER_WIDTH / 2 + p.r && p.y > top - p.r && p.y < bottom + p.r) {
        const move = { damage: p.damage, knockback: p.knockback, hitstun: p.hitstun, blockstun: p.blockstun, meterGain: 8, hitstop: p.hitstop };
        resolveHit(match, match.fighters[p.owner], foe, move, events);
        p.life = 0;
      }
    }
    if (p.x < 8 || p.x > VIEW_WIDTH - 8) p.life = 0;
  }
  // Opposing projectiles cancel each other out with a spark.
  for (let i = 0; i < match.projectiles.length; i += 1) {
    for (let j = i + 1; j < match.projectiles.length; j += 1) {
      const a = match.projectiles[i];
      const b = match.projectiles[j];
      if (a.owner !== b.owner && Math.abs(a.x - b.x) < 24 && Math.abs(a.y - b.y) < 24) {
        spawnSparks(match, (a.x + b.x) / 2, (a.y + b.y) / 2, '#ffffff', 10);
        a.life = 0;
        b.life = 0;
      }
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0);
}

function updateParticles(match) {
  for (const p of match.particles) {
    p.life -= 1;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    if (p.kind === 'spark') p.vy += 500 * STEP;
    if (p.kind === 'dust') p.vy -= 30 * STEP;
  }
  match.particles = match.particles.filter((p) => p.life > 0 && p.y < GROUND_Y + 30);
  if (match.particles.length > 240) match.particles.splice(0, match.particles.length - 240);
}

function separateFighters(match) {
  const [a, b] = match.fighters;
  if (a.state === 'ko' || b.state === 'ko') return;
  const gap = b.x - a.x;
  if (Math.abs(gap) < MIN_FIGHTER_GAP) {
    const push = (MIN_FIGHTER_GAP - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.max(STAGE_LEFT, a.x - push * dir);
    b.x = Math.min(STAGE_RIGHT, b.x + push * dir);
  }
}

// --- CPU opponent: a simple readable plan, re-decided every few frames. ---
function cpuInput(match, me, foe) {
  if (!me.aiPlan || match.frame >= me.aiPlan.until) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const plan = { until: match.frame + 8 + Math.floor(match.rng.next() * 10), input: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, fresh: true };
    const roll = match.rng.next();
    const foeAttacking = foe.state === 'attack';
    if (foeAttacking && dist < 130 && roll < 0.45) {
      plan.input.block = true;
    } else if (dist > 95) {
      plan.input[toward] = true;
      if (roll < 0.07) plan.input.jump = true;
    } else if (roll < 0.42) {
      plan.input.punch = true;
    } else if (roll < 0.68) {
      plan.input.kick = true;
    } else if (roll < 0.8 && me.meter >= SPECIAL_METER_COST) {
      plan.input.special = true;
    } else if (roll < 0.88) {
      plan.input.block = true;
    } else {
      plan.input[toward] = true;
    }
    me.aiPlan = plan;
  }
  const plan = me.aiPlan;
  const out = { ...plan.input };
  if (!plan.fresh) {
    out.punch = false;
    out.kick = false;
    out.special = false;
    out.jump = false;
  }
  plan.fresh = false;
  return out;
}

function endRound(match, winner, events) {
  // Carry the round wins (already counted when the round was decided) onto
  // the fresh fighters of the next round.
  const rounds0 = match.fighters[0].rounds;
  const rounds1 = match.fighters[1].rounds;
  if (winner) {
    if (winner.state !== 'ko') {
      winner.state = 'win';
      winner.stateT = 0;
    }
    if (winner.rounds >= ROUNDS_TO_WIN) {
      match.phase = 'matchEnd';
      match.phaseT = 0;
      match.bannerMain = `${winner.def.name} WINS THE MATCH!`;
      match.bannerSub = 'Press ENTER or click REMATCH to fight again';
      events.push('win');
      return;
    }
  }
  // Next round: fresh health, fresh positions, same round wins.
  match.round += 1;
  match.fighters = [createFighter(0, HOME_X[0], 1), createFighter(1, HOME_X[1], -1)];
  match.fighters[0].rounds = rounds0;
  match.fighters[1].rounds = rounds1;
  match.projectiles = [];
  match.timerFrames = ROUND_TIME_SECONDS * 60;
  match.phase = 'intro';
  match.phaseT = 0;
  match.bannerMain = `ROUND ${match.round}`;
  match.bannerSub = 'First to 2 rounds takes the match';
}

/** Advance the match one 1/60 s step. Returns the events that happened. */
export function stepMatch(match, inputs) {
  const events = [];
  match.frame += 1;
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.9);
  if (match.phase === 'title') {
    for (const f of match.fighters) f.walkPhase += STEP * 2;
    if (match.frame % 14 === 0) spawnEmber(match);
    updateParticles(match);
    return events;
  }
  if (match.phase === 'intro') {
    match.phaseT += 1;
    if (match.phaseT === 60) {
      match.bannerMain = 'FIGHT!';
      match.bannerSub = '';
      events.push('fight');
    }
    if (match.phaseT >= INTRO_FRAMES) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.bannerMain = '';
    }
    updateParticles(match);
    return events;
  }
  if (match.phase === 'ko') {
    match.phaseT += 1;
    // Hit-flash and the winner's idle animation freeze with the fighters in
    // this phase (updateFighter does not run here), so advance them by hand.
    for (const f of match.fighters) {
      if (f.flashT > 0) f.flashT -= 1;
      if (f.state !== 'ko') { f.walkPhase += STEP * 2; f.stateT += 1; }
    }
    // Loser slides, winner raises a fist; embers keep drifting.
    const loser = match.fighters.find((f) => f.state === 'ko');
    if (loser) {
      loser.vx *= 0.9;
      loser.x += loser.vx * STEP;
    }
    if (match.phaseT === 30) events.push('koBanner');
    if (match.phaseT >= KO_BANNER_FRAMES) {
      endRound(match, match.winner, events);
    }
    if (match.frame % 14 === 0) spawnEmber(match);
    updateParticles(match);
    return events;
  }
  if (match.phase === 'matchEnd') {
    match.phaseT += 1;
    for (const f of match.fighters) {
      if (f.flashT > 0) f.flashT -= 1;
      f.walkPhase += STEP * 2;
    }
    if (match.frame % 14 === 0) spawnEmber(match);
    updateParticles(match);
    return events;
  }
  // phase === 'fight'
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return events;
  }
  match.timerFrames -= 1;
  if (match.timerFrames <= 0) {
    match.timerFrames = 0;
    const [a, b] = match.fighters;
    if (a.hp === b.hp) {
      match.bannerMain = 'DRAW';
      match.bannerSub = 'Even — the round is replayed';
      match.phase = 'ko';
      match.phaseT = 0;
      match.winner = null;
      events.push('timeout');
    } else {
      const winner = a.hp > b.hp ? a : b;
      const loser = winner === a ? b : a;
      loser.state = 'ko';
      loser.stateT = 0;
      winner.rounds += 1; // the round pip lights up at the decision
      match.winner = winner;
      match.phase = 'ko';
      match.phaseT = 0;
      match.bannerMain = 'TIME UP!';
      match.bannerSub = `${winner.def.name} WINS THE ROUND`;
      events.push('timeout');
    }
    return events;
  }
  const [in1, in2] = inputs;
  const eff2 = match.mode === 'cpu' ? cpuInput(match, match.fighters[1], match.fighters[0]) : in2;
  updateFighter(match, match.fighters[0], match.fighters[1], in1, events);
  if (match.phase === 'ko') return events; // a KO landed mid-step
  updateFighter(match, match.fighters[1], match.fighters[0], eff2, events);
  if (match.phase === 'ko') return events;
  updateProjectiles(match, events);
  separateFighters(match);
  if (match.frame % 20 === 0) spawnEmber(match);
  updateParticles(match);
  return events;
}
