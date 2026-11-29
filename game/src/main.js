// Ember Clash — boot and the one loop: input is read every frame, the match
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// ?seed=N fixes the match's randomness. ?shot=title|fight|special|ko (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { STEP, VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createRandom } from './random.js';
import { createSoundBank } from './audio.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createMatch, debugHurt, resetToTitle, startMatch, stepMatch } from './engine.js';
import { createRenderer, MATCH_BUTTONS, TITLE_BUTTONS } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch({ mode: 'versus', seed, rng: createRandom(seed) });
const renderer = createRenderer(canvas);
const sound = createSoundBank();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Test hook: the automated play-test reads the match through this and nothing else.
window.__fight = {
  match,
  state() {
    return {
      phase: match.phase,
      round: match.round,
      timer: Math.ceil(match.timerFrames / 60),
      hp: match.fighters.map((f) => f.hp),
      meter: match.fighters.map((f) => f.meter),
      rounds: match.fighters.map((f) => f.rounds),
      x: match.fighters.map((f) => Math.round(f.x)),
      fighterState: match.fighters.map((f) => f.state),
      projectiles: match.projectiles.length,
      particles: match.particles.length,
      banner: match.bannerMain,
      winner: match.winner ? match.winner.def.name : null,
    };
  },
  hurt(index, damage) { debugHurt(match, index, damage); },
  start() { startMatch(match); },
};

function playEventSounds(events) {
  for (const e of events) {
    if (e === 'jump') sound.jump();
    else if (e === 'hit') sound.punch();
    else if (e === 'kick') sound.kick();
    else if (e === 'block') sound.block();
    else if (e === 'special') sound.special();
    else if (e === 'ko') sound.ko();
    else if (e === 'fight') sound.horn();
    else if (e === 'win') sound.win();
    else if (e === 'timeout') sound.horn();
  }
}

function runShot(name) {
  try {
    const scene = stageShot(name, match);
    let painted = 0;
    function paint() {
      renderer.draw(match, { screen: scene.screen, hover: null, muted: sound.isMuted() });
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    }
    requestAnimationFrame(paint);
  } catch (err) {
    window.__shotError = String(err && err.message ? err.message : err);
  }
}

function runGame() {
  const input = createInput(canvas);
  let screen = 'title'; // title | help | game | pause
  let hover = null;
  let lastPhase = match.phase;

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    hover = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });

  function announce(message) {
    status.textContent = message;
  }

  function beginMatch(mode) {
    sound.unlock();
    sound.click();
    match.mode = mode;
    startMatch(match);
    screen = 'game';
    sound.startMusic();
    announce(`Round 1. ${mode === 'cpu' ? 'You are Ember, fighting the CPU Tide.' : 'Two players. Ember versus Tide.'}`);
  }

  function backToTitle() {
    sound.click();
    resetToTitle(match);
    screen = 'title';
    sound.stopMusic();
    announce('Ember Clash. Press Enter to start a two-player fight.');
  }

  function clickButton(buttons, cx, cy) {
    for (const b of buttons) {
      if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) return b.id;
    }
    return null;
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      sound.unlock();
      if (screen === 'title') {
        const id = clickButton(TITLE_BUTTONS, click.x, click.y);
        if (id === 'versus') beginMatch('versus');
        else if (id === 'cpu') beginMatch('cpu');
        else if (id === 'help') { sound.click(); screen = 'help'; }
      } else if (screen === 'help') {
        screen = 'title';
      } else if (screen === 'game' && match.phase === 'matchEnd') {
        const id = clickButton(MATCH_BUTTONS, click.x, click.y);
        if (id === 'rematch') beginMatch(match.mode);
        else if (id === 'title') backToTitle();
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (input.isHeld('KeyM') && !handleActions._m) {
      handleActions._m = true;
      const muted = sound.toggleMute();
      if (!muted && screen === 'game') sound.startMusic();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (!input.isHeld('KeyM')) handleActions._m = false;
    if (screen === 'title') {
      if (actions & ACTION_CONFIRM) beginMatch('versus');
      else if (input.wasPressed('KeyC')) beginMatch('cpu');
      else if (input.wasPressed('KeyH')) screen = 'help';
    } else if (screen === 'help') {
      if (input.wasPressed('KeyH') || (actions & ACTION_CONFIRM)) screen = 'title';
    } else if (screen === 'game') {
      if ((actions & ACTION_PAUSE) && match.phase !== 'matchEnd') {
        screen = 'pause';
        announce('Paused.');
      } else if (match.phase === 'matchEnd' && (actions & ACTION_CONFIRM)) {
        beginMatch(match.mode);
      }
    } else if (screen === 'pause') {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = 'game';
        announce('Playing.');
      }
    }
  }

  let accumulator = 0;
  let last = performance.now();
  // Edge presses (punch/kick/special/jump) queue here until a fixed step
  // consumes them: on a display above 60 Hz some rAF frames run no step, and
  // an edge cleared by takePlayers() in such a frame would be lost.
  const noEdges = () => ({ punch: false, kick: false, special: false, jump: false });
  const pending = [noEdges(), noEdges()];

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    const players = input.takePlayers();
    for (let i = 0; i < 2; i += 1) {
      pending[i].punch = pending[i].punch || players[i].punch;
      pending[i].kick = pending[i].kick || players[i].kick;
      pending[i].special = pending[i].special || players[i].special;
      pending[i].jump = pending[i].jump || players[i].jump;
    }
    if (screen === 'game') {
      let firstStep = true;
      while (accumulator >= STEP) {
        const stepPlayers = firstStep
          ? [
            { ...players[0], punch: pending[0].punch, kick: pending[0].kick, special: pending[0].special, jump: pending[0].jump },
            { ...players[1], punch: pending[1].punch, kick: pending[1].kick, special: pending[1].special, jump: pending[1].jump },
          ]
          : [
            { ...players[0], ...noEdges() },
            { ...players[1], ...noEdges() },
          ];
        if (firstStep) {
          pending[0] = noEdges();
          pending[1] = noEdges();
          firstStep = false;
        }
        const events = stepMatch(match, stepPlayers);
        playEventSounds(events);
        accumulator -= STEP;
        if (match.phase !== lastPhase) {
          if (match.phase === 'ko') announce(`${match.bannerMain} ${match.bannerSub}`);
          if (match.phase === 'matchEnd') announce(`${match.winner.def.name} wins the match.`);
          lastPhase = match.phase;
        }
      }
    } else {
      accumulator = 0;
      pending[0] = noEdges();
      pending[1] = noEdges();
      // The title screen still animates: embers drift behind the buttons.
      if (screen === 'title' || screen === 'help') {
        stepMatch(match, [players[0], players[1]]);
      }
    }
    renderer.draw(match, { screen, hover, muted: sound.isMuted() });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'game' && match.phase !== 'matchEnd') {
      screen = 'pause';
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter to start a two-player fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
