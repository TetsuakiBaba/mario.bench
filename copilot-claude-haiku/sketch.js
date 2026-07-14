// Game States
const GAME_STATE = {
    START: 'start',
    PLAYING: 'playing',
    CLEAR: 'clear',
    GAME_OVER: 'gameover'
};

// Game Variables
let gameState = GAME_STATE.START;
let player;
let enemies = [];
let coins = [];
let goal;
let score = 0;
let serial;
let isSerialConnected = false;
let serialButtonClicked = false;

// Game Settings
const GRAVITY = 0.6;
const PLAYER_WIDTH = 30;
const PLAYER_HEIGHT = 40;
const TILE_SIZE = 30;
const LEVEL_WIDTH = 1200;
const LEVEL_HEIGHT = 400;

// Input handling
let keys = {
    left: false,
    right: false,
    jump: false
};

// Serial input
let serialLeft = false;
let serialRight = false;
let serialJump = false;

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = PLAYER_WIDTH;
        this.height = PLAYER_HEIGHT;
        this.velocityY = 0;
        this.velocityX = 0;
        this.isJumping = false;
        this.speed = 5;
        this.jumpPower = 12;
    }

    update() {
        // Horizontal movement
        this.velocityX = 0;
        if (keys.left || serialLeft) {
            this.velocityX = -this.speed;
        }
        if (keys.right || serialRight) {
            this.velocityX = this.speed;
        }

        this.x += this.velocityX;

        // Gravity
        this.velocityY += GRAVITY;
        this.y += this.velocityY;

        // Jump
        if ((keys.jump || serialJump) && !this.isJumping) {
            this.velocityY = -this.jumpPower;
            this.isJumping = true;
        }

        // Ground collision
        if (this.y + this.height >= LEVEL_HEIGHT - TILE_SIZE) {
            this.y = LEVEL_HEIGHT - TILE_SIZE - this.height;
            this.velocityY = 0;
            this.isJumping = false;
        }

        // Boundary
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > LEVEL_WIDTH) this.x = LEVEL_WIDTH - this.width;

        // Reset serial input
        serialLeft = false;
        serialRight = false;
        serialJump = false;
    }

    display() {
        fill(255, 0, 0);
        rect(this.x, this.y, this.width, this.height);
        // Eyes
        fill(0);
        circle(this.x + 10, this.y + 10, 5);
        circle(this.x + 20, this.y + 10, 5);
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

class Enemy {
    constructor(x, y, width = 30, height = 30) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.speed = 2;
        this.direction = 1; // 1 for right, -1 for left
        this.minX = x - 100;
        this.maxX = x + 100;
        this.alive = true;
    }

    update() {
        this.x += this.speed * this.direction;

        if (this.x <= this.minX || this.x >= this.maxX) {
            this.direction *= -1;
        }
    }

    display() {
        if (this.alive) {
            fill(100, 150, 0);
            rect(this.x, this.y, this.width, this.height);
            // Eyes
            fill(0);
            circle(this.x + 8, this.y + 8, 4);
            circle(this.x + 22, this.y + 8, 4);
        }
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 15;
        this.collected = false;
    }

    display() {
        if (!this.collected) {
            fill(255, 215, 0);
            circle(this.x, this.y, this.size);
            fill(255, 200, 0);
            circle(this.x, this.y, this.size * 0.6);
        }
    }

    getBounds() {
        return {
            x: this.x - this.size / 2,
            y: this.y - this.size / 2,
            width: this.size,
            height: this.size
        };
    }
}

class Goal {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 80;
    }

    display() {
        fill(255, 0, 255);
        rect(this.x, this.y, this.width, this.height);
        fill(0);
        textAlign(CENTER, CENTER);
        textSize(20);
        text('FLAG', this.x + this.width / 2, this.y + this.height / 2);
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function initGame() {
    player = new Player(50, 200);
    enemies = [
        new Enemy(300, 300, 30, 30),
        new Enemy(600, 280, 30, 30),
        new Enemy(900, 300, 30, 30)
    ];
    coins = [
        new Coin(200, 280),
        new Coin(450, 250),
        new Coin(700, 270),
        new Coin(1000, 250)
    ];
    goal = new Goal(1100, 200);
    score = 0;
    gameState = GAME_STATE.PLAYING;
}

function drawGround() {
    fill(34, 139, 34);
    rect(0, LEVEL_HEIGHT - TILE_SIZE, LEVEL_WIDTH, TILE_SIZE);
}

function drawStartScreen() {
    background(135, 206, 235);
    textAlign(CENTER, CENTER);
    
    // Title
    fill(0);
    textSize(60);
    text('MARIO GAME', width / 2, 80);
    
    // Instructions
    fill(0);
    textSize(20);
    text('← → : Move', width / 2, 180);
    text('SPACE / ↑ : Jump', width / 2, 220);
    text('Coins: +100 | Enemy: +200', width / 2, 260);
    
    // Serial Button
    if (serialButtonClicked === false) {
        fill(100, 200, 100);
        rect(width / 2 - 100, 320, 200, 50);
        fill(0);
        textSize(18);
        text('Connect Serial', width / 2, 345);
    } else {
        fill(200, 100, 100);
        rect(width / 2 - 100, 320, 200, 50);
        fill(0);
        textSize(18);
        text('Connecting...', width / 2, 345);
    }
    
    // Start instruction
    fill(0);
    textSize(16);
    text('Press SPACE or ENTER to Start', width / 2, 430);
}

function drawPlayScreen() {
    background(135, 206, 235);
    
    drawGround();
    
    // Draw score and serial status
    fill(0);
    textSize(16);
    textAlign(LEFT);
    text('Score: ' + score, 10, 20);
    let serialStatus = isSerialConnected ? 'CONNECTED' : 'DISCONNECTED';
    text('Serial: ' + serialStatus, 10, 40);
    
    // Draw game objects
    drawGround();
    for (let coin of coins) {
        coin.display();
    }
    for (let enemy of enemies) {
        enemy.display();
    }
    goal.display();
    player.display();
}

function drawClearScreen() {
    background(135, 206, 235);
    textAlign(CENTER, CENTER);
    fill(0);
    textSize(60);
    text('CLEAR!', width / 2, height / 2 - 50);
    textSize(30);
    text('Score: ' + score, width / 2, height / 2 + 50);
    textSize(20);
    text('Press R to Restart', width / 2, height / 2 + 120);
}

function drawGameOverScreen() {
    background(135, 206, 235);
    textAlign(CENTER, CENTER);
    fill(0);
    textSize(60);
    text('GAME OVER', width / 2, height / 2 - 50);
    textSize(30);
    text('Score: ' + score, width / 2, height / 2 + 50);
    textSize(20);
    text('Press R to Restart', width / 2, height / 2 + 120);
}

function setup() {
    let container = document.getElementById('canvas-container');
    createCanvas(800, 500);
    container.appendChild(canvas);
    
    // Serial setup
    serial = new Serial();
    serial.gotCSV = function(values) {
        if (values.length >= 3) {
            let left = parseInt(values[0].trim());
            let right = parseInt(values[1].trim());
            let jump = parseInt(values[2].trim());
            
            serialLeft = (left === 1);
            serialRight = (right === 1);
            serialJump = (jump === 1);
        }
    };
}

function draw() {
    if (gameState === GAME_STATE.START) {
        drawStartScreen();
    } else if (gameState === GAME_STATE.PLAYING) {
        drawPlayScreen();
        
        // Update player
        player.update();
        
        // Update enemies
        for (let enemy of enemies) {
            enemy.update();
        }
        
        // Collision detection - Coins
        for (let coin of coins) {
            if (!coin.collected && checkCollision(player.getBounds(), coin.getBounds())) {
                coin.collected = true;
                score += 100;
            }
        }
        
        // Collision detection - Enemies (from top)
        for (let enemy of enemies) {
            if (enemy.alive && checkCollision(player.getBounds(), enemy.getBounds())) {
                // Check if player is above enemy
                if (player.y + player.height - player.velocityY <= enemy.y + enemy.height / 2) {
                    enemy.alive = false;
                    player.velocityY = -8; // Bounce
                    score += 200;
                } else {
                    // Hit from side
                    gameState = GAME_STATE.GAME_OVER;
                }
            }
        }
        
        // Collision detection - Goal
        if (checkCollision(player.getBounds(), goal.getBounds())) {
            gameState = GAME_STATE.CLEAR;
        }
    } else if (gameState === GAME_STATE.CLEAR) {
        drawClearScreen();
    } else if (gameState === GAME_STATE.GAME_OVER) {
        drawGameOverScreen();
    }
}

function keyPressed() {
    if (keyCode === LEFT_ARROW) {
        keys.left = true;
    } else if (keyCode === RIGHT_ARROW) {
        keys.right = true;
    } else if (key === ' ' || keyCode === UP_ARROW) {
        keys.jump = true;
    }
    
    // Start game
    if (gameState === GAME_STATE.START && (key === ' ' || keyCode === ENTER)) {
        if (!serialButtonClicked) {
            initGame();
        }
    }
    
    // Restart game
    if ((gameState === GAME_STATE.CLEAR || gameState === GAME_STATE.GAME_OVER) && 
        (key === 'r' || key === 'R')) {
        gameState = GAME_STATE.START;
    }
    
    // Serial connect button
    if (gameState === GAME_STATE.START && 
        mouseX > width / 2 - 100 && mouseX < width / 2 + 100 &&
        mouseY > 320 && mouseY < 370) {
        handleSerialConnect();
    }
}

function keyReleased() {
    if (keyCode === LEFT_ARROW) {
        keys.left = false;
    } else if (keyCode === RIGHT_ARROW) {
        keys.right = false;
    } else if (key === ' ' || keyCode === UP_ARROW) {
        keys.jump = false;
    }
}

function mousePressed() {
    if (gameState === GAME_STATE.START) {
        // Check if serial button clicked
        if (mouseX > width / 2 - 100 && mouseX < width / 2 + 100 &&
            mouseY > 320 && mouseY < 370) {
            handleSerialConnect();
            return false;
        }
    }
}

function handleSerialConnect() {
    if (!serialButtonClicked) {
        serialButtonClicked = true;
        serial.begin(115200);
    }
}

// Check serial connection every frame
function updateSerialStatus() {
    if (serial && serial.is_opened !== undefined) {
        isSerialConnected = serial.is_opened;
    }
}

// Override draw to include serial status check
let originalDraw = draw;
draw = function() {
    updateSerialStatus();
    originalDraw();
};
