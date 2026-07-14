"use strict";

const VIEW_W = 960;
const VIEW_H = 540;
const WORLD_W = 3480;
const GROUND_Y = 462;
const GRAVITY = 0.72;
const MOVE_SPEED = 5.2;
const JUMP_SPEED = -13.8;

let gameState = "start";
let player;
let platforms = [];
let coins = [];
let enemies = [];
let particles = [];
let score = 0;
let cameraX = 0;
let serial;
let serialButton;
let serialInput = { left: false, right: false, jump: false };
let previousSerialJump = false;
let keyboardJumpQueued = false;

function setup() {
  const canvas = createCanvas(VIEW_W, VIEW_H);
  canvas.parent("game-shell");
  pixelDensity(1);
  textFont("Arial Rounded MT Bold, Hiragino Maru Gothic ProN, sans-serif");

  serialButton = createButton("シリアル接続");
  serialButton.id("serial-button");
  serialButton.parent("game-shell");
  serialButton.mousePressed(connectSerial);

  setupSerial();
  resetGame();
  gameState = "start";
}

function setupSerial() {
  try {
    serial = new Serial();
    serial.gotCSV = function (values) {
      if (!Array.isArray(values) || values.length < 3) return;
      const left = Number(String(values[0]).trim());
      const right = Number(String(values[1]).trim());
      const jump = Number(String(values[2]).trim());
      serialInput.left = left === 1;
      serialInput.right = right === 1;
      serialInput.jump = jump === 1;
    };
  } catch (error) {
    console.warn("p5.serial could not be initialized:", error);
    serial = null;
  }
}

function connectSerial() {
  if (!serial || serial.is_opened === true) return;
  try {
    // Web Serial requires this call to originate from a user gesture.
    // Intentionally not awaited: connection state is checked every frame.
    serial.begin(115200);
  } catch (error) {
    console.warn("Serial connection failed:", error);
  }
}

function resetGame() {
  score = 0;
  cameraX = 0;
  particles = [];
  keyboardJumpQueued = false;
  previousSerialJump = serialInput.jump;
  player = {
    x: 90,
    y: GROUND_Y - 46,
    w: 34,
    h: 46,
    vx: 0,
    vy: 0,
    grounded: true,
    facing: 1,
    runFrame: 0,
  };

  platforms = [
    { x: 0, y: GROUND_Y, w: WORLD_W, h: VIEW_H - GROUND_Y, ground: true },
    { x: 390, y: 374, w: 170, h: 24 },
    { x: 690, y: 316, w: 150, h: 24 },
    { x: 1010, y: 388, w: 220, h: 24 },
    { x: 1355, y: 330, w: 150, h: 24 },
    { x: 1640, y: 272, w: 170, h: 24 },
    { x: 1970, y: 372, w: 190, h: 24 },
    { x: 2290, y: 312, w: 160, h: 24 },
    { x: 2575, y: 375, w: 210, h: 24 },
    { x: 2925, y: 322, w: 140, h: 24 },
  ];

  const coinPositions = [
    [265, 406], [430, 324], [500, 324], [725, 266], [795, 266],
    [930, 398], [1060, 338], [1140, 338], [1400, 280], [1690, 222],
    [1765, 222], [1885, 405], [2020, 322], [2100, 322], [2340, 262],
    [2630, 325], [2710, 325], [2860, 405], [2965, 272], [3140, 400],
  ];
  coins = coinPositions.map(([x, y], i) => ({ x, y, r: 11, taken: false, phase: i * 0.55 }));

  enemies = [
    makeEnemy(610, GROUND_Y - 34, 550, 820),
    makeEnemy(1110, 354, 1010, 1230),
    makeEnemy(1510, GROUND_Y - 34, 1420, 1730),
    makeEnemy(2045, 338, 1970, 2160),
    makeEnemy(2440, GROUND_Y - 34, 2300, 2600),
    makeEnemy(2690, 341, 2575, 2785),
    makeEnemy(3070, GROUND_Y - 34, 2990, 3230),
  ];
}

function makeEnemy(x, y, minX, maxX) {
  return { x, y, w: 38, h: 34, minX, maxX, vx: -1.35, alive: true, squash: 0 };
}

function draw() {
  drawSky();

  if (gameState === "start") {
    drawStartScreen();
  } else {
    if (gameState === "playing") updateGame();
    drawWorld();
    drawHud();
    if (gameState === "clear") drawEndOverlay(true);
    if (gameState === "gameover") drawEndOverlay(false);
  }

  updateSerialButton();
}

function updateGame() {
  const left = keyIsDown(LEFT_ARROW) || keyIsDown(65) || serialInput.left;
  const right = keyIsDown(RIGHT_ARROW) || keyIsDown(68) || serialInput.right;
  const serialJumpPressed = serialInput.jump && !previousSerialJump;
  const wantsJump = keyboardJumpQueued || serialJumpPressed;
  keyboardJumpQueued = false;
  previousSerialJump = serialInput.jump;

  let direction = 0;
  if (left) direction -= 1;
  if (right) direction += 1;
  player.vx = lerp(player.vx, direction * MOVE_SPEED, direction === 0 ? 0.22 : 0.38);
  if (direction !== 0) player.facing = direction;

  if (wantsJump && player.grounded) {
    player.vy = JUMP_SPEED;
    player.grounded = false;
    burst(player.x + player.w / 2, player.y + player.h, color(255, 241, 194), 7);
  }

  const previousY = player.y;
  player.x = constrain(player.x + player.vx, 0, WORLD_W - player.w);
  player.vy += GRAVITY;
  player.y += player.vy;
  player.grounded = false;
  resolveVerticalCollisions(previousY);

  if (abs(player.vx) > 0.4 && player.grounded) player.runFrame += abs(player.vx) * 0.07;

  updateCoins();
  updateEnemies(previousY);
  updateParticles();

  if (player.x + player.w > 3342) {
    gameState = "clear";
    player.vx = 0;
    burst(player.x + player.w / 2, player.y + 10, color(255, 212, 71), 24);
  }

  cameraX = lerp(cameraX, constrain(player.x - VIEW_W * 0.38, 0, WORLD_W - VIEW_W), 0.1);
}

function resolveVerticalCollisions(previousY) {
  const oldBottom = previousY + player.h;
  const newBottom = player.y + player.h;
  if (player.vy < 0) return;

  let landingY = Infinity;
  for (const platform of platforms) {
    const overlapsX = player.x + player.w > platform.x + 5 && player.x < platform.x + platform.w - 5;
    const crossedTop = oldBottom <= platform.y + 1 && newBottom >= platform.y;
    if (overlapsX && crossedTop && platform.y < landingY) landingY = platform.y;
  }
  if (landingY < Infinity) {
    player.y = landingY - player.h;
    player.vy = 0;
    player.grounded = true;
  }
}

function updateCoins() {
  for (const coin of coins) {
    if (coin.taken) continue;
    const box = { x: coin.x - 10, y: coin.y - 14, w: 20, h: 28 };
    if (overlaps(player, box)) {
      coin.taken = true;
      score += 100;
      burst(coin.x, coin.y, color(255, 212, 71), 12);
    }
  }
}

function updateEnemies(previousPlayerY) {
  for (const enemy of enemies) {
    if (!enemy.alive) {
      if (enemy.squash > 0) enemy.squash--;
      continue;
    }
    enemy.x += enemy.vx;
    if (enemy.x < enemy.minX || enemy.x + enemy.w > enemy.maxX) {
      enemy.vx *= -1;
      enemy.x = constrain(enemy.x, enemy.minX, enemy.maxX - enemy.w);
    }

    if (!overlaps(player, enemy)) continue;
    const oldBottom = previousPlayerY + player.h;
    const stomped = player.vy > 0 && oldBottom <= enemy.y + 10;
    if (stomped) {
      enemy.alive = false;
      enemy.squash = 24;
      player.y = enemy.y - player.h;
      player.vy = -9.5;
      score += 200;
      burst(enemy.x + enemy.w / 2, enemy.y + 6, color(255, 240, 175), 14);
    } else {
      gameState = "gameover";
      player.vx = 0;
      burst(player.x + player.w / 2, player.y + player.h / 2, color(230, 56, 45), 18);
    }
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function burst(x, y, particleColor, amount) {
  for (let i = 0; i < amount; i++) {
    particles.push({
      x, y,
      vx: random(-3.5, 3.5),
      vy: random(-5, -1),
      life: random(25, 45),
      size: random(4, 9),
      c: particleColor,
    });
  }
}

function updateParticles() {
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.18;
    p.life--;
  }
  particles = particles.filter((p) => p.life > 0);
}

function drawSky() {
  background(113, 198, 248);
  noStroke();
  fill(255, 245, 188, 115);
  circle(810, 88, 104);

  const drift = gameState === "start" ? 0 : cameraX * 0.12;
  drawCloud(150 - drift % 1160, 105, 1.1);
  drawCloud(620 - drift % 1280, 155, 0.78);
  drawCloud(1040 - drift % 1160, 92, 0.95);

  fill(84, 174, 123);
  for (let x = -260; x < VIEW_W + 400; x += 280) {
    const px = x - ((gameState === "start" ? 0 : cameraX * 0.2) % 280);
    triangle(px, GROUND_Y, px + 145, 248, px + 290, GROUND_Y);
  }
  fill(64, 151, 103);
  for (let x = -170; x < VIEW_W + 400; x += 330) {
    const px = x - ((gameState === "start" ? 0 : cameraX * 0.33) % 330);
    triangle(px, GROUND_Y, px + 170, 320, px + 340, GROUND_Y);
  }
}

function drawCloud(x, y, s) {
  push();
  translate(x, y);
  scale(s);
  fill(255, 255, 255, 220);
  ellipse(0, 15, 90, 38);
  circle(-24, 0, 43);
  circle(9, -10, 58);
  circle(40, 5, 42);
  pop();
}

function drawWorld() {
  push();
  translate(-cameraX, 0);
  drawGroundAndPlatforms();
  drawDecorations();
  for (const coin of coins) if (!coin.taken) drawCoin(coin);
  for (const enemy of enemies) if (enemy.alive || enemy.squash > 0) drawEnemy(enemy);
  drawFlag();
  drawPlayer();
  drawParticles();
  pop();
}

function drawGroundAndPlatforms() {
  noStroke();
  fill(89, 191, 91);
  rect(0, GROUND_Y, WORLD_W, 12);
  fill(168, 103, 52);
  rect(0, GROUND_Y + 12, WORLD_W, VIEW_H - GROUND_Y - 12);
  fill(197, 128, 65);
  for (let x = 0; x < WORLD_W; x += 32) rect(x, GROUND_Y + 21 + (x % 64 ? 10 : 0), 17, 7, 3);

  for (const p of platforms) {
    if (p.ground) continue;
    fill(139, 76, 38);
    rect(p.x, p.y, p.w, p.h, 5);
    fill(242, 156, 69);
    rect(p.x, p.y, p.w, 8, 5, 5, 0, 0);
    stroke(104, 56, 32);
    strokeWeight(2);
    for (let x = p.x + 28; x < p.x + p.w; x += 38) line(x, p.y + 9, x, p.y + p.h - 2);
    noStroke();
  }
}

function drawDecorations() {
  for (let x = 175; x < WORLD_W; x += 520) {
    fill(45, 142, 73);
    ellipse(x, GROUND_Y, 110, 54);
    fill(62, 166, 81);
    circle(x - 30, GROUND_Y - 23, 48);
    circle(x + 18, GROUND_Y - 29, 60);
  }
}

function drawCoin(coin) {
  const squash = 0.45 + abs(sin(frameCount * 0.08 + coin.phase)) * 0.55;
  push();
  translate(coin.x, coin.y + sin(frameCount * 0.06 + coin.phase) * 3);
  scale(squash, 1);
  stroke(184, 119, 17);
  strokeWeight(3);
  fill(255, 213, 56);
  ellipse(0, 0, 22, 30);
  stroke(255, 244, 151);
  line(-3, -8, -3, 8);
  pop();
}

function drawEnemy(enemy) {
  push();
  translate(enemy.x, enemy.y);
  if (!enemy.alive) {
    translate(0, enemy.h - 9);
    scale(1, 0.26);
  }
  noStroke();
  fill(117, 67, 42);
  rect(1, 7, enemy.w - 2, enemy.h - 7, 16, 16, 7, 7);
  fill(245, 225, 174);
  ellipse(11, 20, 12, 15);
  ellipse(27, 20, 12, 15);
  fill(35, 28, 31);
  circle(12, 18, 4);
  circle(26, 18, 4);
  fill(74, 42, 32);
  rect(-2, 28, 17, 7, 4);
  rect(23, 28, 17, 7, 4);
  pop();
}

function drawFlag() {
  const x = 3350;
  stroke(238, 241, 230);
  strokeWeight(7);
  line(x, 158, x, GROUND_Y);
  noStroke();
  fill(255, 213, 64);
  circle(x, 151, 16);
  fill(230, 56, 45);
  triangle(x + 3, 172, x + 3, 238, x + 74, 204);
  fill(255, 247, 218);
  textAlign(CENTER, CENTER);
  textSize(21);
  text("★", x + 29, 204);
  fill(230, 227, 203);
  rect(x - 24, GROUND_Y - 11, 48, 11, 4);
}

function drawPlayer() {
  push();
  translate(player.x + player.w / 2, player.y);
  scale(player.facing, 1);
  const step = player.grounded && abs(player.vx) > 0.5 ? sin(player.runFrame) * 4 : 0;

  noStroke();
  fill(45, 55, 80);
  rect(-14, 36 + max(0, step), 12, 10, 3);
  rect(2, 36 + max(0, -step), 12, 10, 3);
  fill(38, 84, 164);
  rect(-13, 25, 26, 15, 5);
  fill(230, 56, 45);
  rect(-15, 15, 30, 17, 8);
  fill(255, 202, 145);
  ellipse(1, 12, 27, 25);
  fill(230, 56, 45);
  arc(0, 5, 31, 22, PI, TWO_PI);
  rect(-17, 3, 27, 6, 3);
  fill(50, 40, 35);
  rect(8, 10, 3, 5, 2);
  rect(7, 18, 10, 4, 2);
  pop();
}

function drawParticles() {
  noStroke();
  for (const p of particles) {
    fill(red(p.c), green(p.c), blue(p.c), map(p.life, 0, 45, 0, 255));
    circle(p.x, p.y, p.size);
  }
}

function drawHud() {
  noStroke();
  fill(18, 31, 54, 215);
  rect(18, 17, 220, 58, 12);
  fill(255, 212, 71);
  textAlign(LEFT, CENTER);
  textSize(17);
  text("SCORE", 36, 37);
  fill(255, 247, 218);
  textSize(25);
  text(nf(score, 6), 105, 48);

  const connected = isSerialConnected();
  fill(18, 31, 54, 215);
  rect(VIEW_W - 250, 17, 232, 42, 12);
  fill(connected ? color(88, 224, 141) : color(255, 135, 116));
  circle(VIEW_W - 227, 38, 10);
  fill(255, 247, 218);
  textAlign(LEFT, CENTER);
  textSize(14);
  text(connected ? "SERIAL  CONNECTED" : "SERIAL  DISCONNECTED", VIEW_W - 212, 38);
}

function drawStartScreen() {
  noStroke();
  fill(13, 25, 48, 142);
  rect(0, 0, VIEW_W, VIEW_H);

  push();
  translate(VIEW_W / 2, 92);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  stroke(125, 29, 25);
  strokeWeight(10);
  fill(238, 61, 48);
  textSize(62);
  text("RED CAP", 0, 20);
  stroke(126, 83, 18);
  strokeWeight(8);
  fill(255, 213, 64);
  textSize(38);
  text("ADVENTURE", 0, 75);
  noStroke();
  pop();

  fill(12, 26, 50, 225);
  rect(VIEW_W / 2 - 285, 220, 570, 175, 20);
  fill(255, 247, 218);
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  textSize(19);
  text("← → / A D　移動　　　SPACE / ↑　ジャンプ", VIEW_W / 2, 255);
  text("コイン +100　　敵を踏む +200　　旗を目指そう！", VIEW_W / 2, 297);
  fill(255, 213, 64);
  textSize(22);
  text("ENTER または画面クリックでスタート", VIEW_W / 2, 350);

  fill(255, 247, 218, 180);
  textSize(13);
  text("Arduino: A0 = 左右 / D6 = ジャンプ", VIEW_W / 2, 417);
}

function drawEndOverlay(isClear) {
  noStroke();
  fill(10, 20, 40, 180);
  rect(0, 0, VIEW_W, VIEW_H);
  fill(isClear ? color(255, 213, 64) : color(255, 115, 95));
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(64);
  text(isClear ? "COURSE CLEAR!" : "GAME OVER", VIEW_W / 2, 205);
  fill(255, 247, 218);
  textSize(25);
  text(`SCORE  ${nf(score, 6)}`, VIEW_W / 2, 280);
  textStyle(NORMAL);
  textSize(19);
  text("R キーでリスタート", VIEW_W / 2, 342);
}

function isSerialConnected() {
  return Boolean(serial && serial.is_opened === true);
}

function updateSerialButton() {
  if (!serialButton) return;
  const connected = isSerialConnected();
  serialButton.html(connected ? "● 接続済み" : "シリアル接続");
  if (connected) serialButton.addClass("connected");
  else serialButton.removeClass("connected");

  if (gameState === "start") serialButton.removeAttribute("hidden");
  else serialButton.attribute("hidden", "");
}

function startGame() {
  resetGame();
  gameState = "playing";
}

function keyPressed() {
  if (key === "r" || key === "R") {
    startGame();
    return false;
  }
  if (gameState === "start" && (keyCode === ENTER || key === " ")) {
    startGame();
    return false;
  }
  if (gameState === "playing" && (key === " " || keyCode === UP_ARROW || key === "w" || key === "W")) {
    keyboardJumpQueued = true;
    return false;
  }
  if ([LEFT_ARROW, RIGHT_ARROW, UP_ARROW].includes(keyCode)) return false;
}

function mousePressed(event) {
  if (event && event.target && event.target.id === "serial-button") return;
  if (gameState === "start" && mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    startGame();
  }
}
