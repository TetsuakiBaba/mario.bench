let gameState = 'START';
let player;
let platforms = [];
let coins = [];
let enemies = [];
let flag;
let cameraX = 0;
let score = 0;
let worldWidth = 3200;
let groundY;

let serial;
let serialLeft = false;
let serialRight = false;
let serialJump = false;
let serialStatus = 'DISCONNECTED';

let keyboard = {
  left: false,
  right: false,
  jump: false,
};

let startButton = { x: 290, y: 300, w: 220, h: 52, label: 'スタート' };
let connectButton = { x: 290, y: 370, w: 220, h: 52, label: 'シリアル接続' };

function setup() {
  const canvas = createCanvas(800, 450);
  canvas.parent('game');
  rectMode(CENTER);
  textFont('monospace');
  groundY = height - 50;

  serial = new Serial();
  serial.gotCSV = function (values) {
    if (!values || values.length < 3) return;
    const [left, right, jump] = values;
    serialLeft = String(left).trim() === '1';
    serialRight = String(right).trim() === '1';
    serialJump = String(jump).trim() === '1';
  };

  resetGame();
}

function updateGame() {
  updatePlayer();
  updateEnemies();
  updateCamera();
  checkCollisions();
  checkClear();

  if (player.y > height + 200) {
    gameState = 'GAMEOVER';
  }
}

function resetGame() {
  score = 0;
  cameraX = 0;
  player = {
    x: 110,
    y: groundY - 40,
    w: 30,
    h: 42,
    vx: 0,
    vy: 0,
    onGround: false,
    prevX: 110,
    prevY: groundY - 40,
  };

  platforms = [
    { x: 220, y: 370, w: 240, h: 20 },
    { x: 520, y: 320, w: 180, h: 20 },
    { x: 780, y: 290, w: 220, h: 20 },
    { x: 1040, y: 360, w: 200, h: 20 },
    { x: 1340, y: 300, w: 200, h: 20 },
    { x: 1600, y: 360, w: 220, h: 20 },
    { x: 1920, y: 290, w: 220, h: 20 },
    { x: 2200, y: 360, w: 260, h: 20 },
    { x: 2550, y: 320, w: 180, h: 20 },
    { x: 2880, y: 360, w: 220, h: 20 },
  ];

  coins = [
    { x: 260, y: 330 },
    { x: 520, y: 280 },
    { x: 780, y: 250 },
    { x: 1040, y: 320 },
    { x: 1340, y: 260 },
    { x: 1600, y: 320 },
    { x: 1920, y: 250 },
    { x: 2200, y: 320 },
  ];

  enemies = [
    { x: 440, y: 300, w: 30, h: 30, vx: 1.2, alive: true },
    { x: 600, y: 280, w: 30, h: 30, vx: -1.2, alive: true },
    { x: 1460, y: 260, w: 30, h: 30, vx: 1.1, alive: true },
    { x: 2000, y: 250, w: 30, h: 30, vx: -1.4, alive: true },
  ];

  flag = { x: 3000, y: groundY - 100, w: 20, h: 120 };
  gameState = 'START';
}

function startGame() {
  gameState = 'PLAY';
}

function updatePlayer() {
  const moveDirection = (keyboard.left || serialLeft ? -1 : 0) + (keyboard.right || serialRight ? 1 : 0);
  const moveSpeed = 4.6;
  player.vx = moveDirection * moveSpeed;

  const jumpHeld = keyboard.jump || serialJump;
  player.prevX = player.x;
  player.prevY = player.y;

  if (jumpHeld && player.onGround) {
    player.vy = -12.2;
    player.onGround = false;
  }

  player.x += player.vx;
  player.vy += 0.45;
  player.y += player.vy;

  player.x = constrain(player.x, 25, worldWidth - 25);

  if (player.y >= groundY - player.h / 2) {
    player.y = groundY - player.h / 2;
    player.vy = 0;
    player.onGround = true;
  }

  for (const platform of platforms) {
    const onTop =
      player.prevY + player.h / 2 <= platform.y - platform.h / 2 &&
      player.y + player.h / 2 >= platform.y - platform.h / 2 &&
      player.x + player.w / 2 > platform.x - platform.w / 2 &&
      player.x - player.w / 2 < platform.x + platform.w / 2;

    if (onTop) {
      player.y = platform.y - platform.h / 2 - player.h / 2;
      player.vy = 0;
      player.onGround = true;
      break;
    }
  }
}

function updateEnemies() {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.vx;
    if (enemy.x < 100 || enemy.x > worldWidth - 100) {
      enemy.vx *= -1;
    }
  }
}

function checkCollisions() {
  for (let i = coins.length - 1; i >= 0; i--) {
    const coin = coins[i];
    if (dist(player.x, player.y, coin.x, coin.y) < 24) {
      coins.splice(i, 1);
      score += 100;
    }
  }

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const hit =
      player.x + player.w / 2 > enemy.x - enemy.w / 2 &&
      player.x - player.w / 2 < enemy.x + enemy.w / 2 &&
      player.y + player.h / 2 > enemy.y - enemy.h / 2 &&
      player.y - player.h / 2 < enemy.y + enemy.h / 2;

    if (!hit) continue;

    const stomped =
      player.vy > 0 &&
      player.prevY + player.h / 2 <= enemy.y - enemy.h / 2 &&
      player.y + player.h / 2 > enemy.y - enemy.h / 2;

    if (stomped) {
      enemy.alive = false;
      player.vy = -7;
      score += 200;
    } else {
      gameState = 'GAMEOVER';
    }
  }

  const hitFlag =
    player.x + player.w / 2 > flag.x - flag.w / 2 &&
    player.x - player.w / 2 < flag.x + flag.w / 2 &&
    player.y + player.h / 2 > flag.y - flag.h / 2 &&
    player.y - player.h / 2 < flag.y + flag.h / 2;

  if (hitFlag) {
    gameState = 'CLEAR';
  }
}

function checkClear() {
  if (player.x >= flag.x - 20) {
    gameState = 'CLEAR';
  }
}

function updateCamera() {
  cameraX = constrain(player.x - width / 2 + 80, 0, worldWidth - width);
}

function drawWorld() {
  drawGround();
  drawPlatforms();
  drawCoins();
  drawEnemies();
  drawFlag();
  drawPlayer();
}

function drawBackground() {
  noStroke();
  fill(155, 205, 255);
  rect(width / 2, height / 2, width * 2, height);
  fill(120, 200, 120);
  rect(width / 2, height - 20, width * 2, 40);
}

function drawGround() {
  fill(90, 180, 80);
  rect(worldWidth / 2, groundY, worldWidth, 80);
}

function drawPlatforms() {
  fill(180, 120, 60);
  for (const p of platforms) {
    rect(p.x, p.y, p.w, p.h);
  }
}

function drawCoins() {
  for (const coin of coins) {
    fill(255, 215, 0);
    circle(coin.x, coin.y, 16);
    fill(255, 240, 140);
    circle(coin.x - 3, coin.y - 3, 7);
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    fill(220, 60, 60);
    rect(enemy.x, enemy.y, enemy.w, enemy.h);
    fill(255);
    rect(enemy.x - 7, enemy.y - 5, 4, 4);
    rect(enemy.x + 7, enemy.y - 5, 4, 4);
  }
}

function drawFlag() {
  fill(220, 60, 60);
  rect(flag.x, flag.y + 20, flag.w, flag.h);
  fill(255, 240, 140);
  triangle(flag.x + 10, flag.y - 50, flag.x + 10, flag.y - 10, flag.x + 50, flag.y - 30);
}

function drawPlayer() {
  fill(255, 60, 60);
  rect(player.x, player.y, player.w, player.h);
  fill(255);
  rect(player.x - 7, player.y - 6, 5, 5);
  rect(player.x + 7, player.y - 6, 5, 5);
  fill(0);
  rect(player.x - 7, player.y - 6, 2, 2);
  rect(player.x + 7, player.y - 6, 2, 2);
}

function drawHUD() {
  fill(0, 0, 0, 180);
  rect(0, 0, width, 48);
  fill(255);
  textSize(16);
  text(`SCORE: ${score}`, 20, 28);
  text(`SERIAL: ${serialStatus}`, 220, 28);
  text(`STATE: ${gameState}`, 420, 28);
}

function drawStartScreen() {
  fill(0, 0, 0, 180);
  rect(width / 2, height / 2, 520, 320);
  fill(255);
  textSize(36);
  text('MARIO-LIKE ACTION', 220, 140);
  textSize(18);
  text('左右キー / A D で移動', 240, 190);
  text('スペース / ↑ でジャンプ', 240, 220);
  text('コインを集めて敵を倒し、旗まで進もう', 180, 250);

  drawButton(startButton);
  drawButton(connectButton);
}

function drawOverlay(message) {
  fill(0, 0, 0, 170);
  rect(width / 2, height / 2, 500, 220);
  fill(255);
  textSize(42);
  text(message, 260, 190);
  textSize(18);
  text('Rキーでリスタート', 270, 240);
}

function drawButton(button) {
  const hovered = mouseX > button.x && mouseX < button.x + button.w && mouseY > button.y && mouseY < button.y + button.h;
  fill(hovered ? 70 : 40);
  rect(button.x + button.w / 2, button.y + button.h / 2, button.w, button.h, 8);
  fill(255);
  textSize(18);
  text(button.label, button.x + 60, button.y + 32);
}

function mousePressed() {
  if (gameState === 'START') {
    if (isButtonClicked(startButton)) {
      startGame();
    }
    if (isButtonClicked(connectButton)) {
      connectSerial();
    }
  }
}

function isButtonClicked(button) {
  return mouseX > button.x && mouseX < button.x + button.w && mouseY > button.y && mouseY < button.y + button.h;
}

function connectSerial() {
  serial.begin(115200);
}

function keyPressed() {
  if (keyCode === LEFT_ARROW || key === 'a' || key === 'A') keyboard.left = true;
  if (keyCode === RIGHT_ARROW || key === 'd' || key === 'D') keyboard.right = true;
  if (keyCode === UP_ARROW || key === ' ' || key === 'w' || key === 'W') keyboard.jump = true;
  if (key === 'r' || key === 'R') {
    resetGame();
    startGame();
  }
  if (gameState === 'START' && (key === ' ' || keyCode === ENTER)) {
    startGame();
  }
}

function keyReleased() {
  if (keyCode === LEFT_ARROW || key === 'a' || key === 'A') keyboard.left = false;
  if (keyCode === RIGHT_ARROW || key === 'd' || key === 'D') keyboard.right = false;
  if (keyCode === UP_ARROW || key === ' ' || key === 'w' || key === 'W') keyboard.jump = false;
}

function draw() {
  background(135, 206, 235);
  drawBackground();
  serialStatus = serial.is_opened ? 'CONNECTED' : 'DISCONNECTED';

  if (gameState === 'START') {
    drawStartScreen();
    return;
  }

  if (gameState === 'PLAY') {
    updateGame();
  }

  push();
  translate(-cameraX, 0);
  drawWorld();
  pop();

  drawHUD();

  if (gameState === 'CLEAR') {
    drawOverlay('CLEAR!');
  }

  if (gameState === 'GAMEOVER') {
    drawOverlay('GAME OVER');
  }
}
