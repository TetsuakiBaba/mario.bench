// Game variables
let gameState = 'START'; // 'START', 'PLAY', 'CLEAR', 'GAMEOVER'
let score = 0;
let camX = 0;
let levelLength = 2600;

// Physics constants
const gravity = 0.5;
const friction = 0.85;

// Player configuration
let player = {
  x: 100,
  y: 300,
  vx: 0,
  vy: 0,
  w: 30,
  h: 30,
  speed: 1.2,
  maxSpeed: 5,
  jumpForce: -11,
  onGround: false,
  squashX: 1.0,
  squashY: 1.0
};

// Lists of level entities
let platforms = [];
let coins = [];
let enemies = [];
let particles = [];
let flagpole = { x: 2350, y: 150, w: 20, h: 250 }; // Flagpole coordinates

// Serial interface
let serial;
let serialLeft = 0;
let serialRight = 0;
let serialJump = 0;

// Setup function (p5.js lifecycle)
function setup() {
  let canvas = createCanvas(800, 450);
  canvas.parent('canvas-container');
  
  // Initialize Serial
  serial = new Serial();
  serial.gotCSV = function(values) {
    if (values && values.length >= 3) {
      serialLeft = parseInt(String(values[0]).trim()) === 1 ? 1 : 0;
      serialRight = parseInt(String(values[1]).trim()) === 1 ? 1 : 0;
      serialJump = parseInt(String(values[2]).trim()) === 1 ? 1 : 0;
      
      // Update DOM serial console logs
      let logBox = document.getElementById('console-log');
      if (logBox) {
        let timestamp = new Date().toLocaleTimeString();
        logBox.innerText = `[${timestamp}] Data: L:${serialLeft}, R:${serialRight}, J:${serialJump}\n` + logBox.innerText.substring(0, 400);
      }
    }
  };

  resetLevel();
}

// Global serial initiator bound to HTML button
window.initiateSerialConnection = function() {
  if (serial) {
    serial.begin(115200);
    let logBox = document.getElementById('console-log');
    if (logBox) {
      logBox.innerText = "Attempting serial connection at 115200 bps...\n" + logBox.innerText;
    }
  }
};

// Reset level helper
function resetLevel() {
  score = 0;
  camX = 0;
  particles = [];
  
  // Reset Player
  player.x = 100;
  player.y = 300;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.squashX = 1.0;
  player.squashY = 1.0;

  // Level platforms definition (Neon style blocks)
  platforms = [
    { x: 0, y: 400, w: 2600, h: 50 }, // Main ground floor
    { x: 280, y: 310, w: 120, h: 15 },
    { x: 480, y: 230, w: 130, h: 15 },
    { x: 680, y: 310, w: 160, h: 15 },
    { x: 920, y: 220, w: 100, h: 15 },
    { x: 1080, y: 300, w: 150, h: 15 },
    { x: 1300, y: 220, w: 120, h: 15 },
    { x: 1480, y: 310, w: 180, h: 15 },
    { x: 1720, y: 220, w: 140, h: 15 },
    { x: 1940, y: 290, w: 150, h: 15 },
    { x: 2200, y: 340, w: 150, h: 60 } // Base of flagpole
  ];

  // Neon spinning coins definitions
  coins = [
    { x: 340, y: 270, collected: false },
    { x: 545, y: 190, collected: false },
    { x: 730, y: 270, collected: false },
    { x: 790, y: 270, collected: false },
    { x: 970, y: 180, collected: false },
    { x: 1150, y: 260, collected: false },
    { x: 1360, y: 180, collected: false },
    { x: 1540, y: 270, collected: false },
    { x: 1600, y: 270, collected: false },
    { x: 1790, y: 180, collected: false },
    { x: 2015, y: 250, collected: false },
    { x: 2275, y: 290, collected: false }
  ];

  // Patrolling cyberpunk enemies definitions
  enemies = [
    { x: 350, y: 370, w: 30, h: 30, vx: -1.5, patrolMin: 200, patrolMax: 600, alive: true },
    { x: 710, y: 280, w: 26, h: 26, vx: -1.2, patrolMin: 680, patrolMax: 830, alive: true },
    { x: 1100, y: 270, w: 28, h: 28, vx: 1.5, patrolMin: 1080, patrolMax: 1220, alive: true },
    { x: 1250, y: 370, w: 30, h: 30, vx: -2.0, patrolMin: 1100, patrolMax: 1500, alive: true },
    { x: 1530, y: 280, w: 28, h: 28, vx: -1.0, patrolMin: 1480, patrolMax: 1650, alive: true },
    { x: 1750, y: 190, w: 26, h: 26, vx: 1.6, patrolMin: 1720, patrolMax: 1850, alive: true },
    { x: 1950, y: 370, w: 30, h: 30, vx: -2.2, patrolMin: 1800, patrolMax: 2200, alive: true }
  ];
}

// Draw/Update function (p5.js loop)
function draw() {
  updateDOMSerialStatus();

  background(11, 15, 25);
  
  // Dynamic background visual: Parallax grids and starfield
  drawParallaxBackground();

  if (gameState === 'START') {
    drawStartScreen();
  } else if (gameState === 'PLAY') {
    updateGame();
    drawGame();
  } else if (gameState === 'CLEAR') {
    drawClearScreen();
  } else if (gameState === 'GAMEOVER') {
    drawGameOverScreen();
  }
}

// Sync Serial Status to HTML dashboard
function updateDOMSerialStatus() {
  let statusDot = document.getElementById('status-dot');
  let statusText = document.getElementById('status-text');
  let btnConnect = document.getElementById('btn-connect');
  
  if (statusDot && statusText && btnConnect) {
    if (serial && serial.is_opened) {
      statusDot.className = 'status-dot connected';
      statusText.innerText = 'CONNECTED';
      btnConnect.innerText = '切断 (Close)';
      btnConnect.onclick = function() {
        serial.close();
      };
    } else {
      statusDot.className = 'status-dot';
      statusText.innerText = 'DISCONNECTED';
      btnConnect.innerText = 'シリアル接続';
      btnConnect.onclick = initiateSerialConnection;
    }
  }
}

// Drawing Parallax Background Elements
function drawParallaxBackground() {
  push();
  // Starfield (slow moving back layer)
  randomSeed(42); // Consistent random position of stars
  stroke(255, 255, 255, 120);
  for (let i = 0; i < 40; i++) {
    let sx = (random(width * 3) - camX * 0.1) % width;
    if (sx < 0) sx += width;
    let sy = random(height - 100);
    strokeWeight(random(1, 3));
    point(sx, sy);
  }

  // Neon Grid lines (medium moving layer)
  stroke(139, 92, 246, 30); // Very transparent violet
  strokeWeight(1);
  let gridSpacing = 60;
  let offsetX = - (camX * 0.4) % gridSpacing;
  for (let x = offsetX; x < width; x += gridSpacing) {
    line(x, 0, x, height);
  }
  for (let y = 0; y < height; y += gridSpacing) {
    line(0, y, width, y);
  }
  pop();
}

// Start screen drawer
function drawStartScreen() {
  push();
  textAlign(CENTER, CENTER);
  
  // Logo / Title
  textSize(28);
  textFont('Press Start 2P');
  fill(236, 72, 153);
  text('NEON CHIP RUNNER', width / 2, height / 2 - 80);
  
  // Glowing effect
  fill(139, 92, 246, 150);
  text('NEON CHIP RUNNER', width / 2 + 2, height / 2 - 78);

  // Instructions
  textSize(14);
  textFont('Inter');
  fill(248, 250, 252);
  text('左右の移動: キーボード [← / →] またはコントローラ (A0)', width / 2, height / 2);
  text('ジャンプ: キーボード [Space / ↑] またはコントローラ (D6)', width / 2, height / 2 + 25);
  
  // Call to action
  fill(16, 185, 129);
  textSize(16);
  textFont('Press Start 2P');
  let blink = floor(frameCount / 25) % 2 === 0;
  if (blink) {
    text('PRESS SPACE TO RUN', width / 2, height / 2 + 80);
  }
  pop();

  // Press Space or Serial Jump to start
  if (keyIsDown(32) || keyIsDown(UP_ARROW) || serialJump === 1) {
    gameState = 'PLAY';
    resetLevel();
  }
}

// Update game mechanics
function updateGame() {
  // 1. Player horizontal controls
  let moveDir = 0;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || serialLeft === 1) {
    moveDir = -1;
  }
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || serialRight === 1) {
    moveDir = 1;
  }

  player.vx += moveDir * player.speed;
  player.vx *= friction;
  player.vx = constrain(player.vx, -player.maxSpeed, player.maxSpeed);

  // Apply X movement and check platform collision
  player.x += player.vx;
  
  // Boundary check left
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  }

  // Resolve X platform collisions
  for (let plat of platforms) {
    if (rectOverlap(player.x, player.y, player.w, player.h, plat.x, plat.y, plat.w, plat.h)) {
      if (player.vx > 0) {
        player.x = plat.x - player.w;
      } else if (player.vx < 0) {
        player.x = plat.x + plat.w;
      }
      player.vx = 0;
    }
  }

  // 2. Player vertical movement & jump
  let jumpPressed = keyIsDown(32) || keyIsDown(UP_ARROW) || keyIsDown(87) || serialJump === 1;
  if (jumpPressed && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
    // Stretch effect on jump
    player.squashX = 0.8;
    player.squashY = 1.3;
    spawnParticles(player.x + player.w/2, player.y + player.h, '#8b5cf6', 5);
  }

  player.vy += gravity;
  player.y += player.vy;
  player.onGround = false;

  // Resolve Y platform collisions
  for (let plat of platforms) {
    if (rectOverlap(player.x, player.y, player.w, player.h, plat.x, plat.y, plat.w, plat.h)) {
      if (player.vy > 0) { // Landing
        player.y = plat.y - player.h;
        player.vy = 0;
        if (!player.onGround) {
          player.onGround = true;
          // Squash effect on landing
          player.squashX = 1.25;
          player.squashY = 0.8;
        }
      } else if (player.vy < 0) { // Bump head
        player.y = plat.y + plat.h;
        player.vy = 0;
      }
    }
  }

  // Lerp squash values back to 1.0
  player.squashX = lerp(player.squashX, 1.0, 0.15);
  player.squashY = lerp(player.squashY, 1.0, 0.15);

  // If player falls below the screen, game over
  if (player.y > height + 100) {
    triggerGameOver();
  }

  // 3. Update Camera scroll
  // Standard camera lerp tracking player
  let targetCamX = player.x - width / 3;
  camX = lerp(camX, targetCamX, 0.08);
  camX = constrain(camX, 0, levelLength - width);

  // 4. Update Coins collection
  for (let coin of coins) {
    if (!coin.collected && rectOverlap(player.x, player.y, player.w, player.h, coin.x - 10, coin.y - 10, 20, 20)) {
      coin.collected = true;
      score += 100;
      spawnParticles(coin.x, coin.y, '#ffd60a', 8);
    }
  }

  // 5. Update Enemies
  for (let enemy of enemies) {
    if (!enemy.alive) continue;
    
    // Move and patrol bounds check
    enemy.x += enemy.vx;
    if (enemy.x <= enemy.patrolMin) {
      enemy.x = enemy.patrolMin;
      enemy.vx *= -1;
    } else if (enemy.x + enemy.w >= enemy.patrolMax) {
      enemy.x = enemy.patrolMax - enemy.w;
      enemy.vx *= -1;
    }

    // Check collision with player
    if (rectOverlap(player.x, player.y, player.w, player.h, enemy.x, enemy.y, enemy.w, enemy.h)) {
      // If player lands on top of enemy
      let isStomping = player.vy > 0 && (player.y + player.h - player.vy <= enemy.y + 12);
      if (isStomping) {
        enemy.alive = false;
        player.vy = -7.5; // Bounce player
        score += 200;
        spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ec4899', 15);
      } else {
        triggerGameOver();
      }
    }
  }

  // 6. Check Clear Flagpole collision
  if (rectOverlap(player.x, player.y, player.w, player.h, flagpole.x, flagpole.y, flagpole.w, flagpole.h)) {
    gameState = 'CLEAR';
    spawnParticles(flagpole.x + flagpole.w / 2, flagpole.y + 30, '#10b981', 30);
  }

  // 7. Update Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15; // Gravity on sparks
    p.life -= 1;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

// Drawing all game components
function drawGame() {
  push();
  // Translate view according to Camera X
  translate(-camX, 0);

  // Draw Flagpole
  drawFlagpole();

  // Draw Platforms
  fill(15, 23, 42);
  stroke(139, 92, 246); // Violet border
  strokeWeight(2.5);
  for (let plat of platforms) {
    rect(plat.x, plat.y, plat.w, plat.h, 6);
  }

  // Draw Coins
  drawCoins();

  // Draw Enemies
  drawEnemies();

  // Draw Particles
  noStroke();
  for (let p of particles) {
    fill(p.color);
    ellipse(p.x, p.y, p.size);
  }

  // Draw Player
  drawPlayer();

  pop();

  // Draw HUD (static overlay)
  drawHUD();
}

// Player rendering
function drawPlayer() {
  push();
  translate(player.x + player.w / 2, player.y + player.h / 2);
  
  // Lean rotation based on vx
  rotate(player.vx * 0.03);
  
  // Apply squash/stretch factors
  scale(player.squashX, player.squashY);

  // Neon glowing red body
  drawingContext.shadowBlur = 12;
  drawingContext.shadowColor = '#ef4444';
  fill(239, 68, 68);
  stroke(255);
  strokeWeight(1.5);
  rect(-player.w / 2, -player.h / 2, player.w, player.h, 6);

  // Face / Eyes (Cyan visor/eyes)
  noStroke();
  fill(16, 185, 129); // Neon cyan/green
  drawingContext.shadowColor = '#10b981';
  
  // Look directions
  let eyeY = -3;
  if (player.vy < -2) eyeY = -6; // Look up
  if (player.vy > 2) eyeY = 0;   // Look down
  
  let eyeOffset = player.vx > 0.5 ? 2 : (player.vx < -0.5 ? -2 : 0);
  rect(-10 + eyeOffset, eyeY, 7, 4, 1);
  rect(3 + eyeOffset, eyeY, 7, 4, 1);
  
  pop();
}

// Coin rendering
function drawCoins() {
  push();
  noStroke();
  for (let coin of coins) {
    if (coin.collected) continue;
    
    // Rotating effect using Cosine scaling
    let wScale = cos(frameCount * 0.15 + coin.x);
    
    push();
    translate(coin.x, coin.y);
    scale(wScale, 1);
    
    // Golden neon glow
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = '#ffd60a';
    fill(255, 214, 10);
    ellipse(0, 0, 18, 18);
    
    // Inner outline
    noFill();
    stroke(255, 255, 255, 150);
    strokeWeight(1.5);
    ellipse(0, 0, 10, 10);
    pop();
  }
  pop();
}

// Enemy rendering
function drawEnemies() {
  push();
  for (let enemy of enemies) {
    if (!enemy.alive) continue;
    
    push();
    translate(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2);
    
    // Angry shake
    let shake = sin(frameCount * 0.3 + enemy.x) * 1.5;
    translate(shake, 0);

    // Glowing purple body
    drawingContext.shadowBlur = 12;
    drawingContext.shadowColor = '#ec4899';
    fill(236, 72, 153);
    stroke(255);
    strokeWeight(1.5);
    
    // Spiked character style
    ellipse(0, 0, enemy.w, enemy.h);
    
    // Spikes (simple lines/triangles around)
    stroke(236, 72, 153);
    strokeWeight(3);
    for (let angle = 0; angle < TWO_PI; angle += PI / 4) {
      let x1 = cos(angle) * (enemy.w / 2);
      let y1 = sin(angle) * (enemy.h / 2);
      let x2 = cos(angle) * (enemy.w / 2 + 5);
      let y2 = sin(angle) * (enemy.h / 2 + 5);
      line(x1, y1, x2, y2);
    }
    
    // Angry red eyes
    noStroke();
    fill(239, 68, 68);
    ellipse(-6, -2, 5, 5);
    ellipse(6, -2, 5, 5);
    
    // Diagonal angry eyebrows
    stroke(0);
    strokeWeight(1.5);
    line(-9, -6, -3, -4);
    line(9, -6, 3, -4);

    pop();
  }
  pop();
}

// Flagpole rendering
function drawFlagpole() {
  push();
  // Pole
  stroke(148, 163, 184);
  strokeWeight(4);
  line(flagpole.x + flagpole.w / 2, flagpole.y, flagpole.x + flagpole.w / 2, flagpole.y + flagpole.h);
  
  // Golden top orb
  noStroke();
  fill(255, 214, 10);
  ellipse(flagpole.x + flagpole.w / 2, flagpole.y, 14, 14);

  // Waving triangular flag
  let wave = sin(frameCount * 0.1) * 8;
  fill(16, 185, 129);
  drawingContext.shadowBlur = 10;
  drawingContext.shadowColor = '#10b981';
  beginShape();
  vertex(flagpole.x + flagpole.w / 2, flagpole.y + 15);
  vertex(flagpole.x - 40 + wave, flagpole.y + 35);
  vertex(flagpole.x + flagpole.w / 2, flagpole.y + 55);
  endShape(CLOSE);
  pop();
}

// Particle emitter helper
function spawnParticles(x, y, col, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: random(-3, 3),
      vy: random(-4, 1),
      color: col,
      size: random(4, 9),
      life: random(20, 35)
    });
  }
}

// HUD static UI drawer
function drawHUD() {
  push();
  // Score text
  textSize(12);
  textFont('Press Start 2P');
  fill(255);
  textAlign(LEFT, TOP);
  text(`SCORE: ${nf(score, 6)}`, 20, 20);

  // Connection overlay badge inside Canvas
  textAlign(RIGHT, TOP);
  let isConn = serial && serial.is_opened;
  fill(isConn ? '#10b981' : '#ef4444');
  text(isConn ? 'CTRL: CONNECTED' : 'CTRL: DISCONNECTED', width - 20, 20);
  pop();
}

// Game Over trigger
function triggerGameOver() {
  gameState = 'GAMEOVER';
  spawnParticles(player.x + player.w/2, player.y + player.h/2, '#ef4444', 25);
}

// Clear screen drawer
function drawClearScreen() {
  push();
  fill(2, 6, 23, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  
  // Glowing stage clear title
  textSize(32);
  textFont('Press Start 2P');
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = '#10b981';
  fill(16, 185, 129);
  text('STAGE CLEAR!', width / 2, height / 2 - 50);

  // Score details
  noStroke();
  drawingContext.shadowBlur = 0;
  textSize(16);
  fill(255);
  text(`FINAL SCORE: ${score}`, width / 2, height / 2 + 20);
  
  textSize(12);
  fill(148, 163, 184);
  text('PRESS [R] OR SERIAL CONTROL TO REPLAY', width / 2, height / 2 + 70);
  pop();
}

// Game Over screen drawer
function drawGameOverScreen() {
  push();
  fill(2, 6, 23, 200);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  
  // Glowing GAME OVER title
  textSize(32);
  textFont('Press Start 2P');
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = '#ef4444';
  fill(239, 68, 68);
  text('GAME OVER', width / 2, height / 2 - 50);

  // Prompt restart
  noStroke();
  drawingContext.shadowBlur = 0;
  textSize(12);
  fill(148, 163, 184);
  text('PRESS [R] TO TRY AGAIN', width / 2, height / 2 + 40);
  pop();
}

// Global keyboard events
function keyPressed() {
  // Restart trigger
  if (key === 'r' || key === 'R') {
    if (gameState === 'PLAY' || gameState === 'GAMEOVER' || gameState === 'CLEAR') {
      gameState = 'PLAY';
      resetLevel();
    }
  }
}

// Rectangle collision detection helper
function rectOverlap(x1, y1, w1, h1, x2, y2, w2, h2) {
  return x1 < x2 + w2 &&
         x1 + w1 > x2 &&
         y1 < y2 + h2 &&
         y1 + h1 > y2;
}
