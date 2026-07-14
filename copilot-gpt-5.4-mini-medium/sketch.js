const GAME_STATE = {
    START: 'start',
    PLAY: 'play',
    CLEAR: 'clear',
    GAMEOVER: 'gameover',
};

const CONFIG = {
    worldWidth: 4600,
    gravity: 0.85,
    jumpVelocity: -14.5,
    moveAcceleration: 0.55,
    maxSpeed: 5.2,
    friction: 0.82,
    enemySpeed: 1.2,
    playerWidth: 34,
    playerHeight: 46,
    groundY: 540,
};

let gameState = GAME_STATE.START;
let score = 0;
let cameraX = 0;
let serial;
let serialConnectButton;
let serialInput = { left: false, right: false, jump: false };
let jumpHeld = false;
let player;
let platforms = [];
let coins = [];
let enemies = [];
let flagPole;
let ui = {};

function setup() {
    createCanvas(windowWidth, windowHeight);
    textFont('Arial');
    initSerial();
    createUi();
    resetGame();
}

function initSerial() {
    serial = new Serial();
    serial.gotCSV = handleSerialCSV;
}

function createUi() {
    serialConnectButton = createButton('シリアル接続');
    serialConnectButton.mousePressed(connectSerial);
    serialConnectButton.style('display', 'none');
    ui.serialStatus = createDiv('');
}

function connectSerial() {
    if (!serial) {
        return;
    }
    if (serial.is_opened) {
        serial.close();
        return;
    }

    try {
        const result = serial.begin(115200);
        if (result && typeof result.catch === 'function') {
            result.catch(() => { });
        }
    } catch (error) {
        console.error(error);
    }
}

function handleSerialCSV(values) {
    if (!Array.isArray(values)) {
        return;
    }

    const [leftValue = 0, rightValue = 0, jumpValue = 0] = values.map((value) => {
        const normalized = Number(String(value).trim());
        return normalized === 1 ? 1 : 0;
    });

    serialInput.left = leftValue === 1;
    serialInput.right = rightValue === 1;
    serialInput.jump = jumpValue === 1;
}

function resetGame() {
    score = 0;
    cameraX = 0;
    gameState = GAME_STATE.START;
    jumpHeld = false;
    serialInput = { left: false, right: false, jump: false };

    player = {
        x: 120,
        y: CONFIG.groundY - CONFIG.playerHeight,
        w: CONFIG.playerWidth,
        h: CONFIG.playerHeight,
        vx: 0,
        vy: 0,
        onGround: false,
        facing: 1,
        previousX: 120,
        previousY: CONFIG.groundY - CONFIG.playerHeight,
    };

    platforms = [
        { x: 0, y: CONFIG.groundY, w: CONFIG.worldWidth, h: 120 },
        { x: 420, y: 440, w: 220, h: 24 },
        { x: 760, y: 390, w: 210, h: 24 },
        { x: 1160, y: 460, w: 240, h: 24 },
        { x: 1560, y: 360, w: 180, h: 24 },
        { x: 1880, y: 420, w: 260, h: 24 },
        { x: 2320, y: 380, w: 230, h: 24 },
        { x: 2740, y: 450, w: 220, h: 24 },
        { x: 3200, y: 390, w: 260, h: 24 },
        { x: 3580, y: 330, w: 200, h: 24 },
        { x: 3920, y: 420, w: 240, h: 24 },
    ];

    coins = [
        { x: 470, y: 390, collected: false },
        { x: 520, y: 390, collected: false },
        { x: 800, y: 340, collected: false },
        { x: 860, y: 340, collected: false },
        { x: 1210, y: 410, collected: false },
        { x: 1600, y: 310, collected: false },
        { x: 1660, y: 310, collected: false },
        { x: 1935, y: 370, collected: false },
        { x: 2365, y: 330, collected: false },
        { x: 2790, y: 400, collected: false },
        { x: 3240, y: 340, collected: false },
        { x: 3630, y: 280, collected: false },
        { x: 3970, y: 370, collected: false },
    ];

    enemies = [
        createEnemy(620, CONFIG.groundY - 34, 420, 700),
        createEnemy(1460, CONFIG.groundY - 34, 1360, 1660),
        createEnemy(2060, CONFIG.groundY - 34, 1920, 2280),
        createEnemy(2980, CONFIG.groundY - 34, 2860, 3160),
        createEnemy(3720, CONFIG.groundY - 34, 3560, 3860),
    ];

    flagPole = {
        x: CONFIG.worldWidth - 180,
        y: CONFIG.groundY - 320,
        w: 24,
        h: 320,
    };
}

function createEnemy(x, y, minX, maxX) {
    return {
        x,
        y,
        w: 34,
        h: 34,
        vx: CONFIG.enemySpeed,
        minX,
        maxX,
        dead: false,
    };
}

function draw() {
    const serialOpened = !!(serial && serial.is_opened);
    updateButtonVisibility(serialOpened);
    background(143, 211, 255);
    drawBackdrop();

    if (gameState === GAME_STATE.START) {
        drawStartScreen(serialOpened);
        drawHud(serialOpened);
        return;
    }

    if (gameState === GAME_STATE.PLAY) {
        updateGame();
    }

    drawWorld();
    drawHud(serialOpened);

    if (gameState === GAME_STATE.CLEAR) {
        drawOverlay('CLEAR!', '旗にたどり着きました。Rキーでリスタート');
    } else if (gameState === GAME_STATE.GAMEOVER) {
        drawOverlay('GAME OVER', '敵にぶつかりました。Rキーでリスタート');
    }
}

function updateButtonVisibility(serialOpened) {
    if (!serialConnectButton) {
        return;
    }

    if (gameState === GAME_STATE.START) {
        serialConnectButton.show();
        serialConnectButton.position(width / 2 - 74, height * 0.72);
        serialConnectButton.html(serialOpened ? 'シリアル切断' : 'シリアル接続');
    } else {
        serialConnectButton.show();
        serialConnectButton.position(width - 146, 18);
        serialConnectButton.html(serialOpened ? '切断' : '接続');
    }
}

function drawBackdrop() {
    noStroke();
    for (let y = 0; y < height; y += 8) {
        const t = y / height;
        fill(143 + t * 26, 211 + t * 18, 255 - t * 40);
        rect(0, y, width, 8);
    }

    const parallaxA = cameraX * 0.18;
    const parallaxB = cameraX * 0.35;

    fill(191, 228, 255, 210);
    drawHill(220 - parallaxA, height - 140, 260, 110);
    drawHill(520 - parallaxA, height - 180, 330, 140);
    drawHill(940 - parallaxA, height - 150, 280, 120);
    drawHill(1420 - parallaxA, height - 170, 340, 150);

    fill(123, 196, 129, 220);
    drawHill(120 - parallaxB, height - 90, 390, 180);
    drawHill(620 - parallaxB, height - 105, 460, 210);
    drawHill(1180 - parallaxB, height - 85, 420, 200);
}

function drawHill(x, baseY, w, h) {
    ellipse(x, baseY, w, h);
}

function drawStartScreen(serialOpened) {
    fill(16, 24, 38, 190);
    rect(width * 0.12, height * 0.13, width * 0.76, height * 0.62, 32);

    fill(255);
    textAlign(CENTER, CENTER);
    textSize(min(width, height) * 0.085);
    text('MARIO RUN', width / 2, height * 0.27);

    textSize(18);
    textLeading(30);
    const serialText = serialOpened ? 'シリアル状態: CONNECTED' : 'シリアル状態: DISCONNECTED';
    text(
        [
            '左右キー または シリアル入力で移動',
            'スペース / ↑ または シリアル入力でジャンプ',
            'コイン +100、敵を踏むと +200',
            '敵に横から当たるとゲームオーバー',
            'R キーでリスタート',
            serialText,
            '「シリアル接続」ボタンで Web Serial を開始',
        ].join('\n'),
        width / 2,
        height * 0.48
    );
}

function drawHud(serialOpened) {
    fill(16, 24, 38, 180);
    rect(18, 18, 250, 72, 18);
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(18);
    text(`SCORE ${score}`, 36, 43);
    textSize(14);
    text(serialOpened ? 'CONNECTED' : 'DISCONNECTED', 36, 69);
}

function drawWorld() {
    push();
    translate(-cameraX, 0);
    drawGround();
    drawPlatforms();
    drawCoins();
    drawFlag();
    drawEnemies();
    drawPlayer();
    pop();
}

function drawGround() {
    noStroke();
    fill(101, 172, 76);
    rect(0, CONFIG.groundY, CONFIG.worldWidth, height - CONFIG.groundY);
    fill(66, 129, 52);
    rect(0, CONFIG.groundY, CONFIG.worldWidth, 20);
}

function drawPlatforms() {
    for (const platform of platforms) {
        if (platform.y === CONFIG.groundY) {
            continue;
        }
        fill(176, 115, 57);
        rect(platform.x, platform.y, platform.w, platform.h, 10);
        fill(214, 164, 110);
        rect(platform.x, platform.y, platform.w, 7, 10);
    }
}

function drawCoins() {
    for (const coin of coins) {
        if (coin.collected) {
            continue;
        }
        push();
        translate(coin.x, coin.y);
        noStroke();
        fill(255, 215, 0);
        ellipse(0, 0, 22, 22);
        fill(255, 242, 166);
        ellipse(-3, -3, 8, 8);
        pop();
    }
}

function drawEnemies() {
    for (const enemy of enemies) {
        if (enemy.dead) {
            continue;
        }
        fill(42, 33, 22);
        rect(enemy.x, enemy.y + 14, enemy.w, enemy.h - 14, 8);
        fill(220, 78, 58);
        ellipse(enemy.x + enemy.w / 2, enemy.y + 12, 34, 28);
        fill(255);
        ellipse(enemy.x + 12, enemy.y + 10, 8, 8);
        ellipse(enemy.x + 22, enemy.y + 10, 8, 8);
    }
}

function drawFlag() {
    fill(120);
    rect(flagPole.x, flagPole.y, 8, flagPole.h);
    fill(255, 64, 96);
    triangle(
        flagPole.x + 8,
        flagPole.y + 20,
        flagPole.x + 72,
        flagPole.y + 38,
        flagPole.x + 8,
        flagPole.y + 56
    );
    fill(255, 255, 255, 100);
    ellipse(flagPole.x + 3, flagPole.y + flagPole.h - 20, 42, 42);
}

function drawPlayer() {
    const pulse = player.onGround ? 0 : sin(frameCount * 0.3) * 1.5;
    fill(224, 39, 53);
    rect(player.x, player.y + pulse, player.w, player.h, 8);
    fill(255, 220, 210);
    ellipse(player.x + player.w / 2, player.y + 10 + pulse, 18, 18);
    fill(40);
    ellipse(player.x + 11, player.y + 14 + pulse, 4, 4);
    ellipse(player.x + 23, player.y + 14 + pulse, 4, 4);
    fill(20);
    rect(player.x + 6, player.y + player.h - 10 + pulse, 9, 10, 3);
    rect(player.x + 19, player.y + player.h - 10 + pulse, 9, 10, 3);
}

function drawOverlay(title, message) {
    fill(16, 24, 38, 170);
    rect(width * 0.18, height * 0.2, width * 0.64, height * 0.34, 28);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(54);
    text(title, width / 2, height * 0.32);
    textSize(18);
    text(message, width / 2, height * 0.47);
}

function updateGame() {
    player.previousX = player.x;
    player.previousY = player.y;

    const leftInput = keyIsDown(LEFT_ARROW) || serialInput.left;
    const rightInput = keyIsDown(RIGHT_ARROW) || serialInput.right;
    const jumpInput = keyIsDown(32) || keyIsDown(UP_ARROW) || serialInput.jump;

    if (leftInput && !rightInput) {
        player.vx -= CONFIG.moveAcceleration;
        player.facing = -1;
    } else if (rightInput && !leftInput) {
        player.vx += CONFIG.moveAcceleration;
        player.facing = 1;
    } else {
        player.vx *= CONFIG.friction;
        if (Math.abs(player.vx) < 0.05) {
            player.vx = 0;
        }
    }

    player.vx = constrain(player.vx, -CONFIG.maxSpeed, CONFIG.maxSpeed);

    if (jumpInput && !jumpHeld && player.onGround) {
        player.vy = CONFIG.jumpVelocity;
        player.onGround = false;
    }
    jumpHeld = jumpInput;

    player.vy += CONFIG.gravity;
    player.x += player.vx;
    resolveHorizontalBounds();
    player.y += player.vy;
    player.onGround = false;
    resolvePlatformCollisions();

    updateCoins();
    updateEnemies();
    updateCamera();
    checkFlagClear();
    checkFallingOut();
}

function resolveHorizontalBounds() {
    player.x = constrain(player.x, 0, CONFIG.worldWidth - player.w);
}

function resolvePlatformCollisions() {
    for (const platform of platforms) {
        if (!rectsOverlap(player, platform)) {
            continue;
        }

        const previousBottom = player.previousY + player.h;
        const previousTop = player.previousY;
        const previousRight = player.previousX + player.w;
        const previousLeft = player.previousX;

        if (player.vy >= 0 && previousBottom <= platform.y + 10) {
            player.y = platform.y - player.h;
            player.vy = 0;
            player.onGround = true;
            continue;
        }

        if (player.vy < 0 && previousTop >= platform.y + platform.h - 10) {
            player.y = platform.y + platform.h;
            player.vy = 0;
            continue;
        }

        if (player.vx > 0 && previousRight <= platform.x + 10) {
            player.x = platform.x - player.w;
            player.vx = 0;
            continue;
        }

        if (player.vx < 0 && previousLeft >= platform.x + platform.w - 10) {
            player.x = platform.x + platform.w;
            player.vx = 0;
        }
    }
}

function updateCoins() {
    for (const coin of coins) {
        if (coin.collected) {
            continue;
        }

        if (distToRect(coin.x, coin.y, 11, player)) {
            coin.collected = true;
            score += 100;
        }
    }
}

function updateEnemies() {
    for (const enemy of enemies) {
        if (enemy.dead) {
            continue;
        }

        enemy.x += enemy.vx;
        if (enemy.x < enemy.minX) {
            enemy.x = enemy.minX;
            enemy.vx *= -1;
        } else if (enemy.x > enemy.maxX) {
            enemy.x = enemy.maxX;
            enemy.vx *= -1;
        }

        if (!rectsOverlap(player, enemy)) {
            continue;
        }

        const previousBottom = player.previousY + player.h;
        const enemyTop = enemy.y;
        const stomped = player.vy > 0 && previousBottom <= enemyTop + 8 && player.y + player.h <= enemyTop + enemy.h * 0.7;

        if (stomped) {
            enemy.dead = true;
            score += 200;
            player.vy = CONFIG.jumpVelocity * 0.55;
            player.y = enemy.y - player.h - 1;
            player.onGround = false;
        } else {
            gameState = GAME_STATE.GAMEOVER;
        }
    }
}

function updateCamera() {
    const target = player.x - width * 0.4;
    cameraX = constrain(target, 0, CONFIG.worldWidth - width);
}

function checkFlagClear() {
    const playerRight = player.x + player.w;
    const playerBottom = player.y + player.h;
    const flagRight = flagPole.x + 88;
    const flagBottom = flagPole.y + flagPole.h;

    if (playerRight > flagPole.x + 10 && player.x < flagRight && playerBottom > flagPole.y && player.y < flagBottom) {
        gameState = GAME_STATE.CLEAR;
    }
}

function checkFallingOut() {
    if (player.y > height + 180) {
        gameState = GAME_STATE.GAMEOVER;
    }
}

function keyPressed() {
    if (key === 'r' || key === 'R') {
        resetGame();
        gameState = GAME_STATE.PLAY;
        return;
    }

    if (gameState === GAME_STATE.START && (keyCode === ENTER || keyCode === RETURN)) {
        gameState = GAME_STATE.PLAY;
    }

    if (gameState === GAME_STATE.START && (key === ' ' || keyCode === UP_ARROW)) {
        gameState = GAME_STATE.PLAY;
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function distToRect(cx, cy, radius, rect) {
    const closestX = constrain(cx, rect.x, rect.x + rect.w);
    const closestY = constrain(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= radius * radius;
}
