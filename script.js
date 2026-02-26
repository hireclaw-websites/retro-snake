/**
 * Retro Snake Game
 * Classic Nokia-style snake game with retro aesthetics
 */

// Game constants
const CANVAS_SIZE = 200;
const GRID_SIZE = 10;
const TILE_COUNT = CANVAS_SIZE / GRID_SIZE;

// Game state
let canvas, ctx;
let snake = [];
let food = {};
let direction = { x: 0, y: 0 };
let nextDirection = { x: 0, y: 0 };
let score = 0;
let highScore = 0;
let gameLoop = null;
let gameSpeed = 150;
let baseSpeed = 150;
let isGameRunning = false;
let isGameOver = false;

// Audio context for retro beeps
let audioContext = null;

// Colors (Nokia 3310 palette)
const COLORS = {
    bg: '#8bac0f',
    dark: '#0f380f',
    mid: '#306230',
    light: '#9bbc0f'
};

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initGame();
});

function initGame() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // Disable anti-aliasing for pixelated look
    ctx.imageSmoothingEnabled = false;
    
    // Load high score from localStorage
    const savedHighScore = localStorage.getItem('snakeHighScore');
    if (savedHighScore) {
        highScore = parseInt(savedHighScore);
        updateHighScoreDisplay();
    }
    
    // Event listeners
    document.addEventListener('keydown', handleKeydown);
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', resetGame);
    
    // Touch controls
    setupTouchControls();
    setupSwipeControls();
    
    // Initial render
    draw();
}

function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playBeep(frequency = 440, duration = 0.1, type = 'square') {
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

function playEatSound() {
    playBeep(600, 0.08, 'square');
    setTimeout(() => playBeep(800, 0.1, 'square'), 50);
}

function playGameOverSound() {
    playBeep(300, 0.2, 'sawtooth');
    setTimeout(() => playBeep(200, 0.3, 'sawtooth'), 150);
    setTimeout(() => playBeep(100, 0.4, 'sawtooth'), 350);
}

function playMoveSound() {
    // Very subtle click for movement
    playBeep(200, 0.02, 'square');
}

function startGame() {
    initAudio();
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    document.getElementById('startScreen').classList.add('hidden');
    resetGameState();
    isGameRunning = true;
    isGameOver = false;
    gameLoop = setInterval(update, gameSpeed);
}

function resetGameState() {
    // Initialize snake in the center
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    gameSpeed = baseSpeed;
    
    spawnFood();
    updateScoreDisplay();
}

function resetGame() {
    clearInterval(gameLoop);
    document.getElementById('gameOver').classList.add('hidden');
    resetGameState();
    isGameRunning = true;
    isGameOver = false;
    gameLoop = setInterval(update, gameSpeed);
}

function spawnFood() {
    do {
        food = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
    } while (isSnakeAt(food.x, food.y));
}

function isSnakeAt(x, y) {
    return snake.some(segment => segment.x === x && segment.y === y);
}

function update() {
    // Apply next direction
    direction = { ...nextDirection };
    
    // Calculate new head position
    const head = { ...snake[0] };
    head.x += direction.x;
    head.y += direction.y;
    
    // Check wall collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver();
        return;
    }
    
    // Check self collision
    if (isSnakeAt(head.x, head.y)) {
        gameOver();
        return;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        updateScoreDisplay();
        playEatSound();
        spawnFood();
        
        // Increase speed
        if (gameSpeed > 50) {
            gameSpeed -= 2;
            clearInterval(gameLoop);
            gameLoop = setInterval(update, gameSpeed);
        }
    } else {
        // Remove tail if no food eaten
        snake.pop();
    }
    
    draw();
}

function gameOver() {
    isGameRunning = false;
    isGameOver = true;
    clearInterval(gameLoop);
    
    playGameOverSound();
    
    // Update high score
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        updateHighScoreDisplay();
    }
    
    // Show game over screen
    document.getElementById('final-score').textContent = score;
    document.getElementById('gameOver').classList.remove('hidden');
}

function draw() {
    // Clear canvas with background color
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw border
    ctx.strokeStyle = COLORS.dark;
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw food (apple style)
    const foodX = food.x * GRID_SIZE;
    const foodY = food.y * GRID_SIZE;
    
    // Food body
    ctx.fillStyle = COLORS.dark;
    ctx.fillRect(foodX + 2, foodY + 2, GRID_SIZE - 4, GRID_SIZE - 4);
    
    // Food highlight (pixelated shine)
    ctx.fillStyle = COLORS.light;
    ctx.fillRect(foodX + 3, foodY + 3, 2, 2);
    
    // Draw snake
    snake.forEach((segment, index) => {
        const segX = segment.x * GRID_SIZE;
        const segY = segment.y * GRID_SIZE;
        
        if (index === 0) {
            // Head - darker
            ctx.fillStyle = COLORS.dark;
            ctx.fillRect(segX + 1, segY + 1, GRID_SIZE - 2, GRID_SIZE - 2);
            
            // Eyes based on direction
            ctx.fillStyle = COLORS.bg;
            if (direction.x === 1) { // Right
                ctx.fillRect(segX + 5, segY + 2, 2, 2);
                ctx.fillRect(segX + 5, segY + 6, 2, 2);
            } else if (direction.x === -1) { // Left
                ctx.fillRect(segX + 3, segY + 2, 2, 2);
                ctx.fillRect(segX + 3, segY + 6, 2, 2);
            } else if (direction.y === -1) { // Up
                ctx.fillRect(segX + 2, segY + 3, 2, 2);
                ctx.fillRect(segX + 6, segY + 3, 2, 2);
            } else { // Down
                ctx.fillRect(segX + 2, segY + 5, 2, 2);
                ctx.fillRect(segX + 6, segY + 5, 2, 2);
            }
        } else {
            // Body
            ctx.fillStyle = COLORS.mid;
            ctx.fillRect(segX + 1, segY + 1, GRID_SIZE - 2, GRID_SIZE - 2);
            
            // Segment highlight
            ctx.fillStyle = COLORS.dark;
            ctx.fillRect(segX + 2, segY + 2, GRID_SIZE - 4, GRID_SIZE - 4);
        }
    });
    
    // Draw grid overlay (subtle)
    ctx.strokeStyle = 'rgba(15, 56, 15, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= TILE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * GRID_SIZE);
        ctx.stroke();
    }
}

function handleKeydown(e) {
    if (!isGameRunning || isGameOver) {
        if (e.key === 'Enter' || e.key === ' ') {
            if (document.getElementById('startScreen').classList.contains('hidden') === false) {
                startGame();
            } else if (isGameOver) {
                resetGame();
            }
        }
        return;
    }
    
    switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (direction.y === 0) {
                nextDirection = { x: 0, y: -1 };
            }
            e.preventDefault();
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (direction.y === 0) {
                nextDirection = { x: 0, y: 1 };
            }
            e.preventDefault();
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (direction.x === 0) {
                nextDirection = { x: -1, y: 0 };
            }
            e.preventDefault();
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (direction.x === 0) {
                nextDirection = { x: 1, y: 0 };
            }
            e.preventDefault();
            break;
    }
}

function setupTouchControls() {
    const dpadButtons = document.querySelectorAll('.d-btn[data-dir]');
    
    dpadButtons.forEach(btn => {
        const dir = btn.dataset.dir;
        
        const handlePress = (e) => {
            e.preventDefault();
            if (!isGameRunning || isGameOver) return;
            
            btn.classList.add('active');
            
            switch(dir) {
                case 'up':
                    if (direction.y === 0) nextDirection = { x: 0, y: -1 };
                    break;
                case 'down':
                    if (direction.y === 0) nextDirection = { x: 0, y: 1 };
                    break;
                case 'left':
                    if (direction.x === 0) nextDirection = { x: -1, y: 0 };
                    break;
                case 'right':
                    if (direction.x === 0) nextDirection = { x: 1, y: 0 };
                    break;
            }
        };
        
        const handleRelease = (e) => {
            e.preventDefault();
            btn.classList.remove('active');
        };
        
        btn.addEventListener('touchstart', handlePress, { passive: false });
        btn.addEventListener('touchend', handleRelease);
        btn.addEventListener('mousedown', handlePress);
        btn.addEventListener('mouseup', handleRelease);
        btn.addEventListener('mouseleave', handleRelease);
    });
}

function setupSwipeControls() {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    
    const minSwipeDistance = 30;
    
    canvas.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    
    canvas.addEventListener('touchend', (e) => {
        if (!isGameRunning || isGameOver) return;
        
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        
        handleSwipe();
    }, { passive: true });
    
    function handleSwipe() {
        const dx = touchEndX - touchStartX;
        const dy = touchEndY - touchStartY;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            // Horizontal swipe
            if (Math.abs(dx) > minSwipeDistance) {
                if (dx > 0 && direction.x === 0) {
                    nextDirection = { x: 1, y: 0 };
                } else if (dx < 0 && direction.x === 0) {
                    nextDirection = { x: -1, y: 0 };
                }
            }
        } else {
            // Vertical swipe
            if (Math.abs(dy) > minSwipeDistance) {
                if (dy > 0 && direction.y === 0) {
                    nextDirection = { x: 0, y: 1 };
                } else if (dy < 0 && direction.y === 0) {
                    nextDirection = { x: 0, y: -1 };
                }
            }
        }
    }
}

function updateScoreDisplay() {
    document.getElementById('score').textContent = score;
}

function updateHighScoreDisplay() {
    document.getElementById('high-score').textContent = highScore;
}
