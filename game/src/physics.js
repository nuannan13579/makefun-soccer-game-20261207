// Ember Strikers — ball and player physics: dribbling, kicks, bounces and goals.
import { BALL_RADIUS, PITCH, PLAYER_RADIUS } from './config.js';

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

export class Ball {
  constructor() { this.reset(); }
  reset() {
    this.x = (PITCH.left + PITCH.right) / 2;
    this.y = (PITCH.top + PITCH.bottom) / 2;
    this.vx = 0;
    this.vy = 0;
    this.z = 0; // visual height of a rising shot
    this.vz = 0;
    this.spin = 0;
    this.lastTouch = null; // 'home' | 'away' | null
    this.resting = true;
  }
  kick(angle, power, byTeam) {
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.vz = power > 520 ? 130 : 0;
    this.lastTouch = byTeam;
    this.resting = false;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Friction: the ball slows on grass and stops dead when it crawls.
    const f = Math.pow(0.35, dt);
    this.vx *= f;
    this.vy *= f;
    if (Math.hypot(this.vx, this.vy) < 12) { this.vx = 0; this.vy = 0; this.resting = true; }
    // Rising shots arc back down.
    if (this.z > 0 || this.vz !== 0) {
      this.z += this.vz * dt;
      this.vz -= 520 * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; }
    }
    this.spin += Math.hypot(this.vx, this.vy) * dt * 0.02;
    // Touchlines and end lines bounce the ball back in, except inside a goal mouth.
    const inMouth = this.y > PITCH.goalTop && this.y < PITCH.goalBottom;
    if (this.y < PITCH.top + BALL_RADIUS) { this.y = PITCH.top + BALL_RADIUS; this.vy = Math.abs(this.vy) * 0.55; }
    if (this.y > PITCH.bottom - BALL_RADIUS) { this.y = PITCH.bottom - BALL_RADIUS; this.vy = -Math.abs(this.vy) * 0.55; }
    if (!inMouth) {
      if (this.x < PITCH.left + BALL_RADIUS) { this.x = PITCH.left + BALL_RADIUS; this.vx = Math.abs(this.vx) * 0.55; }
      if (this.x > PITCH.right - BALL_RADIUS) { this.x = PITCH.right - BALL_RADIUS; this.vx = -Math.abs(this.vx) * 0.55; }
    }
  }
  // Returns 'home' when the ball crossed the away goal line, 'away' for the reverse.
  crossedLine() {
    if (this.y > PITCH.goalTop && this.y < PITCH.goalBottom) {
      if (this.x < PITCH.left - 4) return 'away';
      if (this.x > PITCH.right + 4) return 'home';
    }
    return null;
  }
}

export class Player {
  constructor(team, role, homeX, homeY, number) {
    this.team = team;
    this.role = role;
    this.homeX = homeX;
    this.homeY = homeY;
    this.number = number;
    this.x = homeX;
    this.y = homeY;
    this.vx = 0;
    this.vy = 0;
    this.face = team.attacks > 0 ? 0 : Math.PI;
    this.stamina = 100;
    this.sprinting = false;
    this.controlled = false;
    this.kickCooldown = 0;
    this.targetX = homeX;
    this.targetY = homeY;
  }
  resetToHome() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.stamina = 100;
    this.kickCooldown = 0;
  }
  moveToward(tx, ty, speed, dt) {
    const d = dist(this.x, this.y, tx, ty);
    if (d < 2) { this.vx = 0; this.vy = 0; return; }
    const s = Math.min(speed, d / Math.max(dt, 0.001));
    this.vx = ((tx - this.x) / d) * s;
    this.vy = ((ty - this.y) / d) * s;
    this.face = Math.atan2(this.vy, this.vx);
  }
  moveVector(vx, vy, dt) {
    const len = Math.hypot(vx, vy);
    if (len < 0.01) { this.vx = 0; this.vy = 0; return; }
    this.vx = vx;
    this.vy = vy;
    this.face = Math.atan2(vy, vx);
  }
  integrate(dt) {
    this.x = clamp(this.x + this.vx * dt, PITCH.left - 30, PITCH.right + 30);
    this.y = clamp(this.y + this.vy * dt, PITCH.top + 6, PITCH.bottom - 6);
    if (this.kickCooldown > 0) this.kickCooldown -= dt;
  }
  // Keep bodies apart so players cannot stand inside each other.
  separate(others) {
    for (const o of others) {
      if (o === this) continue;
      const d = dist(this.x, this.y, o.x, o.y);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = (this.x - o.x) / d;
        const ny = (this.y - o.y) / d;
        this.x += nx * push;
        this.y += ny * push;
      }
    }
  }
}

// Dribbling: a player close to a slow ball nudges it along in front of them.
export function dribbleBall(player, ball, dt) {
  const d = dist(player.x, player.y, ball.x, ball.y);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (d < PLAYER_RADIUS + BALL_RADIUS + 6 && ballSpeed < 260 && ball.z === 0) {
    const ahead = PLAYER_RADIUS + BALL_RADIUS + 1;
    const tx = player.x + Math.cos(player.face) * ahead;
    const ty = player.y + Math.sin(player.face) * ahead;
    ball.x += (tx - ball.x) * Math.min(1, dt * 14);
    ball.y += (ty - ball.y) * Math.min(1, dt * 14);
    ball.vx *= 0.5;
    ball.vy *= 0.5;
    ball.lastTouch = player.team.key;
    return true;
  }
  return false;
}

export function nearestPlayer(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
