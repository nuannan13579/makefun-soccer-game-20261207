// Ember Strikers — match configuration, teams, difficulties and pitch geometry.
// All names, colours and numbers here are original to this game.
export const PITCH = {
  width: 960,
  height: 600,
  left: 46,
  right: 914,
  top: 74,
  bottom: 526,
  goalTop: 236,
  goalBottom: 364,
  goalDepth: 26,
};

export const MATCH_SECONDS = 120;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Ember Foxes',
    short: 'FOX',
    kit: '#ff7a1a',
    kitTrim: '#ffd23e',
    socks: '#7a2d00',
    attacks: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Azure Waves',
    short: 'WAV',
    kit: '#2b7fff',
    kitTrim: '#bfe3ff',
    socks: '#0b2a5b',
    attacks: -1, // attacks the left-hand goal
  },
};

export const DIFFICULTIES = {
  rookie: { label: 'Rookie', aiSpeed: 0.82, aiReact: 0.55, aiShot: 0.55, hint: 'Gentle pace, forgiving keepers' },
  pro: { label: 'Pro', aiSpeed: 1.0, aiReact: 0.8, aiShot: 0.8, hint: 'Even contest, sharp keepers' },
  legend: { label: 'Legend', aiSpeed: 1.14, aiReact: 1.0, aiShot: 1.0, hint: 'Relentless press, clinical finishing' },
};

// Home positions as fractions of the pitch (x along length, y across width).
// Each side fields a keeper, two defenders and two forwards.
export const FORMATIONS = {
  home: [
    { role: 'GK', x: 0.04, y: 0.5 },
    { role: 'DF', x: 0.2, y: 0.28 },
    { role: 'DF', x: 0.2, y: 0.72 },
    { role: 'FW', x: 0.42, y: 0.3 },
    { role: 'FW', x: 0.42, y: 0.7 },
  ],
  away: [
    { role: 'GK', x: 0.96, y: 0.5 },
    { role: 'DF', x: 0.8, y: 0.28 },
    { role: 'DF', x: 0.8, y: 0.72 },
    { role: 'FW', x: 0.58, y: 0.3 },
    { role: 'FW', x: 0.58, y: 0.7 },
  ],
};

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 7;
export const BASE_SPEED = 205; // px per second, walking pace
export const SPRINT_MULTIPLIER = 1.45;
export const STAMINA_DRAIN = 34; // per second of sprinting
export const STAMINA_REGEN = 20; // per second while not sprinting
