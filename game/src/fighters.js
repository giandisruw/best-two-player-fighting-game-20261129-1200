// Ember Clash — the two fighters and their moves. Ember is a heavy fire knight:
// slow, wide, hard-hitting. Tide is a quick water rogue: fast, long-legged, light.
// Every move has distinct reach, startup and recovery, so the match-up is readable.
export const MOVES = {
  punch: { startup: 4, active: 3, recover: 8, range: 62, damage: 6, knockback: 130, hitstun: 12, blockstun: 8, meterGain: 7, hitstop: 3 },
  kick: { startup: 8, active: 4, recover: 14, range: 92, damage: 10, knockback: 270, hitstun: 17, blockstun: 11, meterGain: 10, hitstop: 5 },
  special: { startup: 12, active: 1, recover: 18, range: 0, damage: 12, knockback: 220, hitstun: 17, blockstun: 12, meterGain: 0, hitstop: 6 },
};

export const FIGHTER_DEFS = [
  {
    name: 'EMBER',
    title: 'Knight of the Last Flame',
    // Body: broad, armoured, slow. Reach bonus on the kick, extra damage on punch.
    walkSpeed: 215,
    jumpSpeed: 760,
    punchDamage: 7,
    kickRange: 98,
    colors: {
      armor: '#e8641c', armorDark: '#a83c08', trim: '#ffc23d', skin: '#f2c79b',
      cloth: '#7a1d12', hair: '#ff9a3d', glow: '#ff7a1a', boot: '#4a2410',
    },
    silhouette: 'broad',
  },
  {
    name: 'TIDE',
    title: 'Rogue of the Deep Current',
    // Body: slim, quick, longer legs. Faster walk, quicker recovery in the air.
    walkSpeed: 260,
    jumpSpeed: 820,
    punchDamage: 6,
    kickRange: 88,
    colors: {
      armor: '#1d9db4', armorDark: '#0d5f73', trim: '#7fe7f2', skin: '#e8c39a',
      cloth: '#0c3a4d', hair: '#2fd4e8', glow: '#37c8e8', boot: '#0a2e3d',
    },
    silhouette: 'slim',
  },
];

/** A fresh fighter body at the given x, facing the given direction. */
export function createFighter(index, x, facing) {
  const def = FIGHTER_DEFS[index];
  return {
    index,
    def,
    x,
    y: 0, // height above the ground; 0 = standing on it
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    rounds: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateT: 0,
    stunT: 0, // frames of hit/block stun left; input is ignored while > 0
    buffer: { punch: false, kick: false, special: false, jump: false, age: 99 }, // edges held while busy
    attack: null, // { key, t, didHit, spawned }
    aiPlan: null, // CPU opponent's latched plan (P2 in cpu mode only)
    blocking: false,
    onGround: true,
    walkPhase: 0,
    flashT: 0, // frames of white hit-flash left
  };
}

/** Move data for this fighter (Ember hits a little harder, Tide reaches as listed). */
export function moveFor(fighter, key) {
  const base = MOVES[key];
  const move = { ...base };
  if (key === 'punch') move.damage = fighter.def.punchDamage;
  if (key === 'kick') move.range = fighter.def.kickRange;
  return move;
}
