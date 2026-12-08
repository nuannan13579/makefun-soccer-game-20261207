// Ember Strikers — team AI: pressing, support runs, shooting and goalkeeping.
// Every decision below is a small rule over positions, never a scripted play.
import { BASE_SPEED, BALL_RADIUS, DIFFICULTIES, PITCH, PLAYER_RADIUS } from './config.js';
import { angleTo, clamp, dist, nearestPlayer } from './physics.js';

function formationSpot(player, ball, teamAttacks) {
  // Formation spots shift toward the ball so the team keeps its shape while it moves.
  const shiftX = (ball.x - (PITCH.left + PITCH.right) / 2) * 0.28 * teamAttacks;
  const shiftY = (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.22;
  if (player.role === 'GK') {
    const gx = player.team.key === 'home' ? PITCH.left + 16 : PITCH.right - 16;
    return { x: gx, y: clamp(ball.y, PITCH.goalTop + 14, PITCH.goalBottom - 14) };
  }
  return {
    x: clamp(player.homeX + shiftX, PITCH.left + 10, PITCH.right - 10),
    y: clamp(player.homeY + shiftY, PITCH.top + 10, PITCH.bottom - 10),
  };
}

export function updateAiPlayer(player, match, dt) {
  const diff = DIFFICULTIES[match.difficulty];
  const ball = match.ball;
  const isHome = player.team.key === 'home';
  const attackGoalX = isHome ? PITCH.right : PITCH.left;
  const myGoalX = isHome ? PITCH.left : PITCH.right;
  const team = isHome ? match.homePlayers : match.awayPlayers;
  const foes = isHome ? match.awayPlayers : match.homePlayers;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const iHaveIt = ball.lastTouch === player.team.key && dist(player.x, player.y, ball.x, ball.y) < 34 && ballSpeed < 300;
  const nearestMate = nearestPlayer(team, ball.x, ball.y);
  const iAmClosest = nearestMate === player;
  const react = diff.aiReact;

  let speed = BASE_SPEED * diff.aiSpeed;
  let tx;
  let ty;

  if (player.role === 'GK') {
    const spot = formationSpot(player, ball, player.team.attacks);
    tx = spot.x; ty = spot.y;
    // The keeper rushes a slow ball rolling into the box.
    const nearGoal = Math.abs(ball.x - myGoalX) < 150 && ball.y > PITCH.goalTop - 30 && ball.y < PITCH.goalBottom + 30;
    if (nearGoal && ballSpeed < 420) { tx = ball.x; ty = ball.y; speed *= 1.15; }
  } else if (iHaveIt) {
    // Carry the ball up the pitch, then shoot once inside range.
    const goalY = (PITCH.goalTop + PITCH.goalBottom) / 2;
    const distToGoal = Math.abs(attackGoalX - ball.x);
    const shootRange = 250 * diff.aiShot + 60;
    if (distToGoal < shootRange && Math.abs(ball.y - goalY) < 130) {
      if (player.kickCooldown <= 0) {
        const aim = goalY + (Math.random() - 0.5) * 70;
        const power = 560 + Math.random() * 180;
        ball.kick(angleTo(ball.x, ball.y, attackGoalX, aim), power, player.team.key);
        player.kickCooldown = 0.7;
        match.onKick(player, power);
      }
      tx = ball.x; ty = ball.y;
    } else {
      tx = attackGoalX;
      ty = goalY + Math.sin(match.time * 0.7 + player.number) * 60;
      // A defender in the way? Veer to the open side of the pitch.
      const blocker = nearestPlayer(foes, ball.x + (attackGoalX - ball.x) * 0.3, ball.y);
      if (blocker && dist(blocker.x, blocker.y, ball.x, ball.y) < 90) {
        ty = ball.y < (PITCH.top + PITCH.bottom) / 2 ? PITCH.top + 90 : PITCH.bottom - 90;
      }
      speed *= 1.08;
    }
  } else if (iAmClosest && ball.lastTouch !== player.team.key) {
    // Press the ball carrier; a press that arrives from the front wins it.
    tx = ball.x + ball.vx * 0.12;
    ty = ball.y + ball.vy * 0.12;
    speed *= 1.12;
    if (dist(player.x, player.y, ball.x, ball.y) < PLAYER_RADIUS + BALL_RADIUS + 8 && ballSpeed < 420 && player.kickCooldown <= 0) {
      // Tackle: poke the loose ball toward a team-mate's side of the pitch.
      const mate = team.find((p) => p !== player && p.role !== 'GK');
      const aimX = mate ? mate.x : myGoalX;
      const aimY = mate ? mate.y : (PITCH.top + PITCH.bottom) / 2;
      ball.kick(angleTo(ball.x, ball.y, aimX, aimY), 380, player.team.key);
      player.kickCooldown = 0.8;
      match.onKick(player, 380);
    }
  } else {
    // Everyone else holds shape, with a forward making a run when we own the ball.
    const spot = formationSpot(player, ball, player.team.attacks);
    tx = spot.x; ty = spot.y;
    if (ball.lastTouch === player.team.key && player.role === 'FW' && Math.random() < react * dt * 2) {
      // Make a run in behind: sprint toward the corner of the box on your side.
      tx = attackGoalX + (attackGoalX === PITCH.right ? -130 : 130);
      ty = player.homeY < (PITCH.top + PITCH.bottom) / 2 ? PITCH.top + 120 : PITCH.bottom - 120;
    }
    // Mark the nearest opponent when the other side has the ball.
    if (ball.lastTouch && ball.lastTouch !== player.team.key && player.role === 'DF') {
      const mark = nearestPlayer(foes, player.homeX, player.homeY);
      if (mark) {
        tx = (player.homeX + mark.x) / 2;
        ty = (player.homeY + mark.y) / 2;
      }
    }
  }

  // Reaction smoothing: lower difficulties hesitate before committing.
  const ease = clamp(react * 3, 0.4, 1);
  player.moveToward(tx, ty, speed * ease, dt);
}
