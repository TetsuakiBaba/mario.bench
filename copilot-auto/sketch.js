const WIDTH = 960;
const HEIGHT = 540;
const GROUND_Y = 460;
const WORLD_WIDTH = 3200;

const GAME_STATE = {
  START: "start",
  PLAY: "play",
  CLEAR: "clear",
  GAMEOVER: "gameover",
};

let gameState = GAME_STATE.START;
let score = 0;
let cameraX = 0;

let serial = null;
let serialConnected = false;
let serialLeft = false;
let serialRight = false;
let serialJump = false;
let connectButton = null;

let jumpQueued = false;
let prevJumpInput = false;

let player;
let coins = [];
let enemies = [];
let platforms = [];
let flag;

function setup() {
  createCanvas(WIDTH, HEIGHT);
  textFont("sans-serif");
  initializeSerial();
  setupConnectButton();
  resetGame();
}

function draw() {
  background(120, 190, 255);

  updateSerialState();

  if (gameState === GAME_STATE.START) {
    drawStartScreen();
    return;
  }

  if (gameState === GAME_STATE.PLAY) {
    updateGame();
    drawGameWorld();
    drawHud();
    return;
  }

  drawGameWorld();
  drawHud();

  if (gameState === GAME_STATE.CLEAR) {
    drawOverlay("CLEAR!", "R キーでリスタート");
  } else if (gameState === GAME_STATE.GAMEOVER) {
    drawOverlay("GAME OVER", "R キーでリスタート");
  }
}

function initializeSerial() {
  if (typeof Serial === "undefined") {
    return;
  }

  serial = new Serial();
  serial.gotCSV = function(values) {
    if (!values || values.length < 3) {
      return;
    }

    const leftValue = Number(String(values[0]).trim());
    const rightValue = Number(String(values[1]).trim());
    const jumpValue = Number(String(values[2]).trim());

    serialLeft = leftValue === 1;
    serialRight = rightValue === 1;
    serialJump = jumpValue === 1;
  };
}

function setupConnectButton() {
  connectButton = createButton("シリアル接続");
  connectButton.position(20, 20);
  connectButton.mousePressed(connectSerial);
}

function connectSerial() {
  if (!serial) {
    return;
  }

  // serial.begin() は await せずに呼び出す
  serial.begin(115200);
}

function updateSerialState() {
  serialConnected = !!(serial && serial.is_opened);
}

function resetGame() {
  score = 0;
  cameraX = 0;
  jumpQueued = false;
  prevJumpInput = false;

  player = {
    x: 120,
    y: GROUND_Y - 52,
    prevY: GROUND_Y - 52,
    w: 36,
    h: 52,
    vx: 0,
    vy: 0,
    speed: 4.2,
    jumpPower: 11.5,
    onGround: false,
  };

  platforms = [
    { x: 0, y: GROUND_Y, w: WORLD_WIDTH, h: HEIGHT - GROUND_Y },
    { x: 420, y: 380, w: 140, h: 18 },
    { x: 740, y: 330, w: 170, h: 18 },
    { x: 1160, y: 360, w: 130, h: 18 },
    { x: 1500, y: 300, w: 180, h: 18 },
    { x: 1900, y: 350, w: 120, h: 18 },
    { x: 2280, y: 290, w: 180, h: 18 },
    { x: 2620, y: 340, w: 130, h: 18 },
  ];

  coins = [
    { x: 300, y: 410, r: 12, collected: false },
    { x: 510, y: 340, r: 12, collected: false },
    { x: 810, y: 285, r: 12, collected: false },
    { x: 1230, y: 315, r: 12, collected: false },
    { x: 1570, y: 255, r: 12, collected: false },
    { x: 1960, y: 305, r: 12, collected: false },
    { x: 2360, y: 245, r: 12, collected: false },
    { x: 2670, y: 295, r: 12, collected: false },
    { x: 3020, y: 410, r: 12, collected: false },
  ];

  enemies = [
    { x: 620, y: GROUND_Y - 34, w: 34, h: 34, vx: -1.2, alive: true },
    { x: 1360, y: GROUND_Y - 34, w: 34, h: 34, vx: 1.1, alive: true },
    { x: 1760, y: 266, w: 34, h: 34, vx: -1.4, alive: true },
    { x: 2460, y: GROUND_Y - 34, w: 34, h: 34, vx: -1.0, alive: true },
    { x: 2870, y: GROUND_Y - 34, w: 34, h: 34, vx: 1.25, alive: true },
  ];

  flag = {
    x: WORLD_WIDTH - 90,
    y: GROUND_Y - 150,
    w: 36,
    h: 150,
  };
}

function updateGame() {
  updatePlayer();
  updateEnemies();
  updateCoins();
  checkFlagGoal();

  cameraX = constrain(player.x - width * 0.35, 0, WORLD_WIDTH - width);
}

function updatePlayer() {
  player.prevY = player.y;

  const leftInput = keyIsDown(LEFT_ARROW) || keyIsDown(65) || serialLeft;
  const rightInput = keyIsDown(RIGHT_ARROW) || keyIsDown(68) || serialRight;
  const jumpInput = keyIsDown(UP_ARROW) || keyIsDown(32) || serialJump;

  player.vx = 0;
  if (leftInput && !rightInput) {
    player.vx = -player.speed;
  } else if (rightInput && !leftInput) {
    player.vx = player.speed;
  }

  if (jumpQueued || (jumpInput && !prevJumpInput)) {
    if (player.onGround) {
      player.vy = -player.jumpPower;
      player.onGround = false;
    }
  }

  jumpQueued = false;
  prevJumpInput = jumpInput;

  player.vy += 0.52;

  player.x += player.vx;
  player.x = constrain(player.x, 0, WORLD_WIDTH - player.w);

  player.y += player.vy;
  player.onGround = false;

  for (let i = 0; i < platforms.length; i += 1) {
    const p = platforms[i];
    const hit = intersectsRect(player.x, player.y, player.w, player.h, p.x, p.y, p.w, p.h);
    if (!hit) {
      continue;
    }

    const prevBottom = player.prevY + player.h;
    const currBottom = player.y + player.h;

    if (prevBottom <= p.y && currBottom >= p.y && player.vy >= 0) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else if (player.prevY >= p.y + p.h && player.vy < 0) {
      player.y = p.y + p.h;
      player.vy = 0;
    } else if (player.x + player.w / 2 < p.x + p.w / 2) {
      player.x = p.x - player.w;
    } else {
      player.x = p.x + p.w;
    }
  }

  if (player.y > HEIGHT + 200) {
    gameState = GAME_STATE.GAMEOVER;
  }
}

function updateEnemies() {
  for (let i = 0; i < enemies.length; i += 1) {
    const e = enemies[i];
    if (!e.alive) {
      continue;
    }

    e.x += e.vx;

    if (enemyHitsWall(e) || !enemyHasGround(e)) {
      e.vx *= -1;
      e.x += e.vx;
    }

    const hit = intersectsRect(player.x, player.y, player.w, player.h, e.x, e.y, e.w, e.h);
    if (!hit) {
      continue;
    }

    const playerBottom = player.y + player.h;
    const playerPrevBottom = player.prevY + player.h;
    const stomped = player.vy > 0 && playerPrevBottom <= e.y + 4 && playerBottom >= e.y;

    if (stomped) {
      e.alive = false;
      player.vy = -8.5;
      score += 200;
    } else {
      gameState = GAME_STATE.GAMEOVER;
      return;
    }
  }
}

function enemyHitsWall(enemy) {
  if (enemy.x < 0 || enemy.x + enemy.w > WORLD_WIDTH) {
    return true;
  }

  for (let i = 0; i < platforms.length; i += 1) {
    const p = platforms[i];
    if (intersectsRect(enemy.x, enemy.y, enemy.w, enemy.h, p.x, p.y, p.w, p.h)) {
      const enemyCenter = enemy.x + enemy.w / 2;
      const pCenter = p.x + p.w / 2;
      if (abs(enemyCenter - pCenter) > (enemy.w + p.w) * 0.2) {
        return true;
      }
    }
  }

  return false;
}

function enemyHasGround(enemy) {
  const footX = enemy.vx >= 0 ? enemy.x + enemy.w + 1 : enemy.x - 1;
  const footY = enemy.y + enemy.h + 2;

  for (let i = 0; i < platforms.length; i += 1) {
    const p = platforms[i];
    if (footX >= p.x && footX <= p.x + p.w && footY >= p.y && footY <= p.y + p.h + 4) {
      return true;
    }
  }

  return false;
}

function updateCoins() {
  for (let i = 0; i < coins.length; i += 1) {
    const c = coins[i];
    if (c.collected) {
      continue;
    }

    const nearestX = constrain(c.x, player.x, player.x + player.w);
    const nearestY = constrain(c.y, player.y, player.y + player.h);
    const dx = c.x - nearestX;
    const dy = c.y - nearestY;

    if (dx * dx + dy * dy <= c.r * c.r) {
      c.collected = true;
      score += 100;
    }
  }
}

function checkFlagGoal() {
  const touched = intersectsRect(player.x, player.y, player.w, player.h, flag.x, flag.y, flag.w, flag.h);
  if (touched) {
    gameState = GAME_STATE.CLEAR;
  }
}

function drawGameWorld() {
  push();
  translate(-cameraX, 0);

  drawBackdrop();
  drawPlatforms();
  drawCoins();
  drawEnemies();
  drawFlag();
  drawPlayer();

  pop();
}

function drawBackdrop() {
  noStroke();
  fill(235, 250, 255);
  rect(0, 0, WORLD_WIDTH, GROUND_Y);

  fill(215, 235, 255);
  for (let i = 0; i < 18; i += 1) {
    const cx = 140 + i * 180;
    ellipse(cx, 90 + (i % 3) * 18, 120, 48);
  }
}

function drawPlatforms() {
  noStroke();
  for (let i = 0; i < platforms.length; i += 1) {
    const p = platforms[i];
    if (p.y >= GROUND_Y) {
      fill(120, 190, 90);
      rect(p.x, p.y, p.w, p.h);
      fill(90, 140, 65);
      rect(p.x, p.y, p.w, 12);
    } else {
      fill(176, 124, 66);
      rect(p.x, p.y, p.w, p.h, 4);
      fill(145, 98, 52);
      rect(p.x, p.y + p.h - 5, p.w, 5);
    }
  }
}

function drawCoins() {
  noStroke();
  for (let i = 0; i < coins.length; i += 1) {
    const c = coins[i];
    if (c.collected) {
      continue;
    }

    fill(255, 218, 64);
    ellipse(c.x, c.y, c.r * 2);
    fill(255, 242, 180);
    ellipse(c.x - 2, c.y - 2, c.r * 0.85);
  }
}

function drawEnemies() {
  for (let i = 0; i < enemies.length; i += 1) {
    const e = enemies[i];
    if (!e.alive) {
      continue;
    }

    fill(95, 62, 46);
    rect(e.x, e.y + 6, e.w, e.h - 6, 6);
    fill(255);
    ellipse(e.x + 10, e.y + 14, 6);
    ellipse(e.x + 24, e.y + 14, 6);
    fill(0);
    ellipse(e.x + 10, e.y + 14, 2);
    ellipse(e.x + 24, e.y + 14, 2);
  }
}

function drawFlag() {
  fill(120);
  rect(flag.x, flag.y, 4, flag.h);

  fill(255, 230, 40);
  triangle(
    flag.x + 4,
    flag.y + 10,
    flag.x + 74,
    flag.y + 30,
    flag.x + 4,
    flag.y + 50
  );
}

function drawPlayer() {
  fill(230, 55, 55);
  rect(player.x, player.y, player.w, player.h, 8);

  fill(255);
  rect(player.x + 7, player.y + 10, 8, 8, 2);
  rect(player.x + 21, player.y + 10, 8, 8, 2);

  fill(0);
  rect(player.x + 10, player.y + 12, 2, 4);
  rect(player.x + 24, player.y + 12, 2, 4);
}

function drawHud() {
  const status = serialConnected ? "CONNECTED" : "DISCONNECTED";

  noStroke();
  fill(0, 0, 0, 140);
  rect(10, 10, 350, 64, 8);

  fill(255);
  textSize(24);
  textAlign(LEFT, TOP);
  text("SCORE: " + score, 20, 18);

  textSize(16);
  text("SERIAL: " + status, 20, 48);
}

function drawStartScreen() {
  background(20, 30, 55);

  noStroke();
  fill(35, 50, 90);
  rect(0, HEIGHT * 0.58, WIDTH, HEIGHT * 0.42);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(58);
  text("MARIO-LIKE ACTION", WIDTH / 2, 120);

  textSize(24);
  text("ENTER でスタート", WIDTH / 2, 200);

  textSize(20);
  text("操作: ←/→ で移動, SPACE または ↑ でジャンプ", WIDTH / 2, 250);
  text("シリアル入力: left,right,jump (1で有効)", WIDTH / 2, 285);

  textSize(16);
  const status = serialConnected ? "CONNECTED" : "DISCONNECTED";
  text("Serial 状態: " + status, WIDTH / 2, 325);

  if (connectButton) {
    connectButton.show();
    connectButton.position(width / 2 - 60, 360);
  }
}

function drawOverlay(title, subtitle) {
  noStroke();
  fill(0, 0, 0, 170);
  rect(0, 0, width, height);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(68);
  text(title, width / 2, height / 2 - 40);

  textSize(28);
  text(subtitle, width / 2, height / 2 + 32);
}

function intersectsRect(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function keyPressed() {
  if (keyCode === 82) {
    resetGame();
    gameState = GAME_STATE.START;
    return;
  }

  if (gameState === GAME_STATE.START && (keyCode === ENTER || keyCode === RETURN)) {
    gameState = GAME_STATE.PLAY;
    return;
  }

  if (gameState === GAME_STATE.PLAY && (keyCode === 32 || keyCode === UP_ARROW)) {
    jumpQueued = true;
  }
}

function windowResized() {
  if (connectButton && gameState === GAME_STATE.START) {
    connectButton.position(width / 2 - 60, 360);
  }
}
