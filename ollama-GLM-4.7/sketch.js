let serial = new Serial();
let gameState = 'START'; // START, PLAY, GAMEOVER, CLEAR
let player;
let platforms = [];
let coins = [];
let enemies = [];
let flag;
let score = 0;
let cameraX = 0;
let input = { left: false, right: false, jump: false };

// シリアル接続
let serialConnected = false;

async function connectSerial() {
    if (!serialConnected) {
        serial.begin(115200);
        console.log('Serial connecting...');
    } else {
        serial.close();
        serialConnected = false;
    }
}

// シリアルデータ受信
serial.gotCSV = function(values) {
    if (values.length >= 3) {
        let leftVal = values[0].trim();
        let rightVal = values[1].trim();
        let jumpVal = values[2].trim();
        
        input.left = (leftVal === '1');
        input.right = (rightVal === '1');
        input.jump = (jumpVal === '1');
    }
};

function setup() {
    createCanvas(800, 600);
    initGame();
}

function initGame() {
    player = {
        x: 100,
        y: 400,
        width: 32,
        height: 48,
        vx: 0,
        vy: 0,
        speed: 5,
        jumpForce: -15,
        grounded: false,
        alive: true
    };
    
    platforms = [];
    coins = [];
    enemies = [];
    score = 0;
    cameraX = 0;
    
    // 地面
    platforms.push({ x: 0, y: 550, width: 3000, height: 50 });
    
    // プラットフォーム
    platforms.push({ x: 300, y: 450, width: 150, height: 30 });
    platforms.push({ x: 550, y: 400, width: 150, height: 30 });
    platforms.push({ x: 800, y: 350, width: 150, height: 30 });
    platforms.push({ x: 1100, y: 450, width: 200, height: 30 });
    platforms.push({ x: 1400, y: 400, width: 150, height: 30 });
    platforms.push({ x: 1700, y: 350, width: 150, height: 30 });
    platforms.push({ x: 2000, y: 450, width: 150, height: 30 });
    platforms.push({ x: 2300, y: 400, width: 150, height: 30 });
    
    // コイン
    coins.push({ x: 350, y: 400, width: 24, height: 24, collected: false });
    coins.push({ x: 600, y: 350, width: 24, height: 24, collected: false });
    coins.push({ x: 850, y: 300, width: 24, height: 24, collected: false });
    coins.push({ x: 1150, y: 400, width: 24, height: 24, collected: false });
    coins.push({ x: 1200, y: 400, width: 24, height: 24, collected: false });
    coins.push({ x: 1450, y: 350, width: 24, height: 24, collected: false });
    coins.push({ x: 1750, y: 300, width: 24, height: 24, collected: false });
    coins.push({ x: 2050, y: 400, width: 24, height: 24, collected: false });
    coins.push({ x: 2350, y: 350, width: 24, height: 24, collected: false });
    
    // 敵
    enemies.push({ x: 400, y: 510, width: 32, height: 40, vx: -2, startX: 350, endX: 500, alive: true });
    enemies.push({ x: 700, y: 510, width: 32, height: 40, vx: -2, startX: 650, endX: 850, alive: true });
    enemies.push({ x: 1000, y: 510, width: 32, height: 40, vx: -2, startX: 950, endX: 1150, alive: true });
    enemies.push({ x: 1300, y: 510, width: 32, height: 40, vx: -2, startX: 1250, endX: 1450, alive: true });
    enemies.push({ x: 1600, y: 510, width: 32, height: 40, vx: -2, startX: 1550, endX: 1750, alive: true });
    enemies.push({ x: 1900, y: 510, width: 32, height: 40, vx: -2, startX: 1850, endX: 2050, alive: true });
    enemies.push({ x: 2200, y: 510, width: 32, height: 40, vx: -2, startX: 2150, endX: 2350, alive: true });
    
    // 旗
    flag = { x: 2700, y: 300, width: 10, height: 250 };
}

function draw() {
    background(135, 206, 235);
    
    // シリアル接続状態チェック
    serialConnected = serial.is_opened || false;
    
    if (gameState === 'START') {
        drawStartScreen();
    } else if (gameState === 'PLAY') {
        update();
        drawGame();
        drawUI();
    } else if (gameState === 'GAMEOVER') {
        drawGame();
        drawGameOverScreen();
    } else if (gameState === 'CLEAR') {
        drawGame();
        drawClearScreen();
    }
}

function drawStartScreen() {
    background(135, 206, 235);
    
    // タイトル
    fill(255);
    stroke(0);
    strokeWeight(4);
    textSize(48);
    textAlign(CENTER, CENTER);
    text('マリオ風アクションゲーム', width / 2, height / 3);
    
    // 操作説明
    noStroke();
    fill(0);
    textSize(20);
    text('操作方法:', width / 2, height / 2 - 40);
    text('← → : 左右移動', width / 2, height / 2);
    text('スペース / ↑ : ジャンプ', width / 2, height / 2 + 40);
    text('R : リスタート', width / 2, height / 2 + 80);
    
    // スタート指示
    fill(255, 100, 100);
    textSize(32);
    text('Enterキーでスタート', width / 2, height / 2 + 150);
    
    // シリアル接続状態
    fill(0);
    textSize(16);
    text(`シリアル: ${serialConnected ? 'CONNECTED' : 'DISCONNECTED'}`, width / 2, height - 50);
}

function drawGameOverScreen() {
    fill(0, 0, 0, 150);
    rect(0, 0, width, height);
    
    fill(255, 0, 0);
    stroke(0);
    strokeWeight(4);
    textSize(64);
    textAlign(CENTER, CENTER);
    text('GAME OVER', width / 2, height / 3);
    
    noStroke();
    fill(255);
    textSize(32);
    text(`スコア: ${score}`, width / 2, height / 2);
    textSize(24);
    text('Rキーでリスタート', width / 2, height / 2 + 80);
}

function drawClearScreen() {
    fill(0, 0, 0, 150);
    rect(0, 0, width, height);
    
    fill(255, 215, 0);
    stroke(0);
    strokeWeight(4);
    textSize(64);
    textAlign(CENTER, CENTER);
    text('CLEAR!', width / 2, height / 3);
    
    noStroke();
    fill(255);
    textSize(32);
    text(`スコア: ${score}`, width / 2, height / 2);
    textSize(24);
    text('Rキーでリスタート', width / 2, height / 2 + 80);
}

function update() {
    if (!player.alive) return;
    
    // 入力処理
    if (input.left) {
        player.vx = -player.speed;
    } else if (input.right) {
        player.vx = player.speed;
    } else {
        player.vx = 0;
    }
    
    if (input.jump && player.grounded) {
        player.vy = player.jumpForce;
        player.grounded = false;
    }
    
    // 重力
    player.vy += 0.8;
    
    // 位置更新
    player.x += player.vx;
    player.y += player.vy;
    
    // プラットフォームとの衝突
    player.grounded = false;
    for (let platform of platforms) {
        if (player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            player.y + player.height > platform.y &&
            player.y + player.height < platform.y + platform.height + player.vy &&
            player.vy >= 0) {
            player.y = platform.y - player.height;
            player.vy = 0;
            player.grounded = true;
        }
    }
    
    // コイン収集
    for (let coin of coins) {
        if (!coin.collected &&
            player.x + player.width > coin.x &&
            player.x < coin.x + coin.width &&
            player.y + player.height > coin.y &&
            player.y < coin.y + coin.height) {
            coin.collected = true;
            score += 100;
        }
    }
    
    // 敵との衝突
    for (let enemy of enemies) {
        if (!enemy.alive) continue;
        
        // 敵の移動
        enemy.x += enemy.vx;
        if (enemy.x <= enemy.startX || enemy.x >= enemy.endX) {
            enemy.vx *= -1;
        }
        
        // 衝突判定
        if (player.x + player.width > enemy.x &&
            player.x < enemy.x + enemy.width &&
            player.y + player.height > enemy.y &&
            player.y < enemy.y + enemy.height) {
            
            // 上から踏んだ場合
            if (player.vy > 0 && player.y + player.height < enemy.y + enemy.height / 2) {
                enemy.alive = false;
                score += 200;
                player.vy = -10;
            } else {
                // 横から当たった場合
                player.alive = false;
                gameState = 'GAMEOVER';
            }
        }
    }
    
    // 旗との衝突（クリア判定）
    if (player.x + player.width > flag.x &&
        player.x < flag.x + flag.width &&
        player.y + player.height > flag.y) {
        gameState = 'CLEAR';
    }
    
    // 落下判定
    if (player.y > height) {
        player.alive = false;
        gameState = 'GAMEOVER';
    }
    
    // カメラ追従
    cameraX = player.x - width / 3;
    if (cameraX < 0) cameraX = 0;
}

function drawGame() {
    push();
    translate(-cameraX, 0);
    
    // 背景雲
    fill(255);
    noStroke();
    ellipse(200, 150, 100, 60);
    ellipse(240, 140, 80, 50);
    ellipse(600, 180, 120, 70);
    ellipse(650, 170, 90, 55);
    ellipse(1000, 130, 110, 65);
    ellipse(1050, 120, 85, 50);
    ellipse(1500, 160, 130, 75);
    ellipse(2000, 140, 100, 60);
    ellipse(2500, 170, 115, 70);
    
    // プラットフォーム
    fill(139, 69, 19);
    stroke(0);
    strokeWeight(2);
    for (let platform of platforms) {
        rect(platform.x, platform.y, platform.width, platform.height);
        // 草
        fill(34, 139, 34);
        for (let i = 0; i < platform.width; i += 20) {
            rect(platform.x + i, platform.y, 15, 10);
        }
        fill(139, 69, 19);
    }
    
    // コイン
    for (let coin of coins) {
        if (!coin.collected) {
            fill(255, 215, 0);
            stroke(255, 165, 0);
            strokeWeight(2);
            ellipse(coin.x + coin.width / 2, coin.y + coin.height / 2, coin.width, coin.height);
            fill(255, 255, 0);
            ellipse(coin.x + coin.width / 2 - 4, coin.y + coin.height / 2 - 4, 8, 8);
        }
    }
    
    // 敵
    for (let enemy of enemies) {
        if (enemy.alive) {
            fill(139, 0, 0);
            stroke(0);
            strokeWeight(2);
            rect(enemy.x, enemy.y, enemy.width, enemy.height, 5);
            // 目
            fill(255);
            ellipse(enemy.x + 10, enemy.y + 12, 12, 12);
            ellipse(enemy.x + 22, enemy.y + 12, 12, 12);
            fill(0);
            ellipse(enemy.x + 12, enemy.y + 12, 6, 6);
            ellipse(enemy.x + 20, enemy.y + 12, 6, 6);
            // 口
            fill(255, 200, 200);
            rect(enemy.x + 8, enemy.y + 28, 16, 6, 3);
        }
    }
    
    // 旗
    fill(100);
    stroke(0);
    strokeWeight(2);
    rect(flag.x, flag.y, flag.width, flag.height);
    fill(255, 0, 0);
    triangle(flag.x + flag.width, flag.y, flag.x + flag.width + 60, flag.y + 30, flag.x + flag.width, flag.y + 60);
    
    // プレイヤー
    if (player.alive) {
        fill(255, 0, 0);
        stroke(0);
        strokeWeight(2);
        rect(player.x, player.y, player.width, player.height, 5);
        // 目
        fill(255);
        ellipse(player.x + 10, player.y + 12, 10, 10);
        ellipse(player.x + 22, player.y + 12, 10, 10);
        fill(0);
        ellipse(player.x + 12, player.y + 12, 5, 5);
        ellipse(player.x + 20, player.y + 12, 5, 5);
        // 口
        fill(255, 200, 200);
        rect(player.x + 8, player.y + 28, 16, 6, 3);
    }
    
    pop();
}

function drawUI() {
    fill(0);
    noStroke();
    textSize(24);
    textAlign(LEFT, TOP);
    text(`スコア: ${score}`, 20, 20);
    
    textSize(16);
    text(`シリアル: ${serialConnected ? 'CONNECTED' : 'DISCONNECTED'}`, 20, 50);
}

function keyPressed() {
    if (gameState === 'START') {
        if (keyCode === ENTER) {
            gameState = 'PLAY';
        }
    } else if (gameState === 'PLAY' || gameState === 'GAMEOVER' || gameState === 'CLEAR') {
        if (key === 'r' || key === 'R') {
            initGame();
            gameState = 'PLAY';
        }
        
        if (gameState === 'PLAY') {
            if (keyCode === LEFT_ARROW) {
                input.left = true;
            }
            if (keyCode === RIGHT_ARROW) {
                input.right = true;
            }
            if (keyCode === UP_ARROW || key === ' ') {
                input.jump = true;
            }
        }
    }
}

function keyReleased() {
    if (gameState === 'PLAY') {
        if (keyCode === LEFT_ARROW) {
            input.left = false;
        }
        if (keyCode === RIGHT_ARROW) {
            input.right = false;
        }
        if (keyCode === UP_ARROW || key === ' ') {
            input.jump = false;
        }
    }
}

// HTMLから呼び出すためのグローバル関数
window.connectSerial = connectSerial;