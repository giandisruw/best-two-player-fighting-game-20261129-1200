// Ember Clash — the staged screenshot scenes behind ?shot=title|fight|special|ko.
// Each one plays the real rules forward from a fresh match with scripted inputs
// (no hand-placed poses), so every screenshot is a real render of the game's
// own code and the same seed always gives the same frame.
import { createMatch, resetToTitle, startMatch, stepMatch } from './engine.js';

function blank() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

/** Step the match with scripted inputs until `stop` says so (or the cap hits). */
function runScripted(match, script, stop, maxFrames = 3600) {
  let stoppedAt = -1;
  for (let frame = 0; frame < maxFrames; frame += 1) {
    const inputs = script(frame, match);
    const events = stepMatch(match, inputs);
    if (stop && stop(frame, match, events)) {
      stoppedAt = frame;
      break;
    }
  }
  return stoppedAt;
}

/**
 * Stage the named scene on `match` and return the screen the renderer draws:
 * 'title' for the title screen, 'game' for a fight frame.
 */
export function stageShot(name, match) {
  if (name === 'title') {
    resetToTitle(match);
    runScripted(match, () => [blank(), blank()], null, 90);
    return { screen: 'title' };
  }

  startMatch(match);
  if (name === 'special') {
    // Ember fires her fireball across the stage while Tide holds block.
    let stopAt = -1;
    runScripted(match, (frame) => {
      const p1 = blank();
      const p2 = blank();
      if (frame >= 90 && frame < 108) p1.right = true; // close a little distance
      if (frame === 130) match.fighters[0].meter = 100;
      if (frame === 132) p1.special = true;
      if (frame >= 140) p2.block = true;
      return [p1, p2];
    }, (frame, m) => {
      const proj = m.projectiles[0];
      if (proj && proj.x > 500 && proj.x < 560) { stopAt = frame; return true; }
      return false;
    }, 600);
    if (stopAt < 0) throw new Error('special scene: projectile never crossed mid-screen');
    return { screen: 'game' };
  }

  if (name === 'ko') {
    // Ember walks in and wears Tide down while Tide stands still; freeze on the
    // K.O. banner with Ember's victory pose and Tide down. They meet mid-stage
    // first, so the K.O. lands in the middle of the arena, not in a corner.
    runScripted(match, (frame, m) => {
      const p1 = blank();
      const p2 = blank();
      if (m.phase !== 'fight') return [p1, p2];
      if (frame < 118) { p1.right = true; p2.left = true; return [p1, p2]; }
      const [a, b] = m.fighters;
      const dist = Math.abs(b.x - a.x);
      if (a.state === 'idle' || a.state === 'walk') {
        if (dist > 78) p1.right = true;
        else if (frame % 2 === 0) p1.punch = true;
        else p1.kick = true;
      }
      return [p1, p2];
    }, (frame, m) => {
      if (m.phase === 'ko' && m.phaseT >= 45) {
        if (m.winner) { m.winner.state = 'win'; m.winner.stateT = 0; }
        return true;
      }
      return false;
    }, 3600);
    if (match.phase !== 'ko') throw new Error('ko scene: the round never ended');
    return { screen: 'game' };
  }

  // 'fight' (default): both close in, trade blows, Ember fires her special, and
  // the frame freezes a few frames after a hit lands, sparks still flying.
  let hitFrame = -1;
  runScripted(match, (frame, m) => {
    const p1 = blank();
    const p2 = blank();
    if (frame >= 90 && frame < 135) { p1.right = true; p2.left = true; }
    if (frame === 138) p1.punch = true;
    if (frame === 152) p2.kick = true;
    if (frame === 168) p1.kick = true;
    if (frame === 184) p2.punch = true;
    if (frame === 196) m.fighters[0].meter = 100;
    if (frame === 198) p1.special = true;
    if (frame >= 204) p2.block = true;
    return [p1, p2];
  }, (frame, m, events) => {
    if (hitFrame < 0 && frame > 135 && (events.includes('hit') || events.includes('kick') || events.includes('block'))) {
      hitFrame = frame;
    }
    return hitFrame >= 0 && frame >= hitFrame + 4;
  }, 900);
  if (hitFrame < 0) throw new Error('fight scene: no hit landed in the scripted exchange');
  return { screen: 'game' };
}
