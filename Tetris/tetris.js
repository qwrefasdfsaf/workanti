const cvs = document.getElementById('tetris-board');
const ctx = cvs.getContext('2d');
const nextCvs = document.getElementById('next-piece');
const nextCtx = nextCvs.getContext('2d');

const ROW = 20;
const COL = 10;
const SQ = 30; // Square size (30px * 10 = 300px width, 30px * 20 = 600px height)
const VACANT = '#000000'; // empty square color

// Game Elements
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const linesElement = document.getElementById('lines');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const resumeBtn = document.getElementById('resume-btn');
const gameOverOverlay = document.getElementById('game-over');
const pauseOverlay = document.getElementById('pause');
const finalScoreElement = document.getElementById('final-score-val');

// Game Variables
let board = [];
let score = 0;
let level = 1;
let lines = 0;
let gameOver = false;
let isPaused = false;
let isPlaying = false;
let animationId;
let dropStart = Date.now();
let dropInterval = 1000; // time in ms before piece drops
let piece;
let nextPiece;

// Initialize Board
function initBoard() {
    board = [];
    for (let r = 0; r < ROW; r++) {
        board[r] = [];
        for (let c = 0; c < COL; c++) {
            board[r][c] = VACANT;
        }
    }
}

// Drawing Helper with Neon Effect
function drawSquare(x, y, color, context = ctx, size = SQ, offset = 0) {
    if (color === VACANT) {
        context.fillStyle = color;
        context.fillRect(x * size + offset, y * size + offset, size, size);
        context.strokeStyle = "rgba(102, 252, 241, 0.05)";
        context.strokeRect(x * size + offset, y * size + offset, size, size);
        return;
    }

    // Fill the inner square
    context.fillStyle = color;
    context.fillRect(x * size + 2 + offset, y * size + 2 + offset, size - 4, size - 4);

    // Add glowing effect (Shadow)
    context.shadowBlur = 15;
    context.shadowColor = color;
    context.fillRect(x * size + 5 + offset, y * size + 5 + offset, size - 10, size - 10);
    context.shadowBlur = 0; // reset for next draws

    // Stroke border
    context.strokeStyle = "rgba(255, 255, 255, 0.4)";
    context.lineWidth = 1;
    context.strokeRect(x * size + 2 + offset, y * size + 2 + offset, size - 4, size - 4);
}

// Draw the Board
function drawBoard() {
    for (let r = 0; r < ROW; r++) {
        for (let c = 0; c < COL; c++) {
            drawSquare(c, r, board[r][c]);
        }
    }
}

// Tetromino Shapes
const I = [[[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]], [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]], [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]]];
const J = [[[1,0,0],[1,1,1],[0,0,0]], [[0,1,1],[0,1,0],[0,1,0]], [[0,0,0],[1,1,1],[0,0,1]], [[0,1,0],[0,1,0],[1,1,0]]];
const L = [[[0,0,1],[1,1,1],[0,0,0]], [[0,1,0],[0,1,0],[0,1,1]], [[0,0,0],[1,1,1],[1,0,0]], [[1,1,0],[0,1,0],[0,1,0]]];
const O = [[[0,0,0],[0,1,1],[0,1,1]]];
const S = [[[0,1,1],[1,1,0],[0,0,0]], [[0,1,0],[0,1,1],[0,0,1]], [[0,0,0],[0,1,1],[1,1,0]], [[1,0,0],[1,1,0],[0,1,0]]];
const T = [[[0,1,0],[1,1,1],[0,0,0]], [[0,1,0],[0,1,1],[0,1,0]], [[0,0,0],[1,1,1],[0,1,0]], [[0,1,0],[1,1,0],[0,1,0]]];
const Z = [[[1,1,0],[0,1,1],[0,0,0]], [[0,0,1],[0,1,1],[0,1,0]], [[0,0,0],[1,1,0],[0,1,1]], [[0,1,0],[1,1,0],[1,0,0]]];

// Pieces and Colors Array
const PIECES = [
    [Z, "#ff0055"], // Pink-Red
    [S, "#00ff00"], // Neon Green
    [T, "#bf00ff"], // Purple
    [O, "#ffff00"], // Yellow
    [L, "#ff8800"], // Orange
    [I, "#00ffff"], // Cyan
    [J, "#0055ff"]  // Blue
];

// Generate Random Piece
function randomPiece() {
    let r = Math.floor(Math.random() * PIECES.length);
    return new Piece(PIECES[r][0], PIECES[r][1]);
}

// The Object Piece
class Piece {
    constructor(tetromino, color) {
        this.tetromino = tetromino;
        this.color = color;
        
        this.tetrominoN = 0; // index of rotation
        this.activeTetromino = this.tetromino[this.tetrominoN];
        
        this.x = 3;
        this.y = -2;
    }
    
    // fill function
    fill(color, context=ctx, size=SQ, offsetX=0, offsetY=0) {
        for(let r=0; r<this.activeTetromino.length; r++) {
            for(let c=0; c<this.activeTetromino.length; c++) {
                // only draw occupied squares
                if(this.activeTetromino[r][c]) {
                    drawSquare(this.x + c + offsetX, this.y + r + offsetY, color, context, size);
                }
            }
        }
    }
    
    // draw a piece to the board
    draw() {
        this.fill(this.color);
    }
    
    // undraw a piece from the board
    unDraw() {
        this.fill(VACANT);
    }
    
    // move Down
    moveDown() {
        if(!this.collision(0, 1, this.activeTetromino)) {
            this.unDraw();
            this.y++;
            this.draw();
        } else {
            this.lock();
            if(!gameOver) {
                piece = nextPiece;
                nextPiece = randomPiece();
                drawNextPiece();
            }
        }
    }
    
    // move Right
    moveRight() {
        if(!this.collision(1, 0, this.activeTetromino)) {
            this.unDraw();
            this.x++;
            this.draw();
        }
    }
    
    // move Left
    moveLeft() {
        if(!this.collision(-1, 0, this.activeTetromino)) {
            this.unDraw();
            this.x--;
            this.draw();
        }
    }
    
    // rotate
    rotate() {
        let nextPattern = this.tetromino[(this.tetrominoN + 1) % this.tetromino.length];
        let kick = 0;
        
        // Wall kick simple implementation
        if(this.collision(0, 0, nextPattern)) {
            if(this.x > COL/2) {
                kick = -1; // kick left
            } else {
                kick = 1; // kick right
            }
        }
        
        if(!this.collision(kick, 0, nextPattern)) {
            this.unDraw();
            this.x += kick;
            this.tetrominoN = (this.tetrominoN + 1) % this.tetromino.length;
            this.activeTetromino = this.tetromino[this.tetrominoN];
            this.draw();
        }
    }
    
    // lock piece
    lock() {
        for(let r=0; r<this.activeTetromino.length; r++) {
            for(let c=0; c<this.activeTetromino.length; c++) {
                if(!this.activeTetromino[r][c]) continue;
                // piece to lock on top = game over
                if(this.y + r < 0) {
                    gameOver = true;
                    showGameOver();
                    break;
                }
                // lock the piece
                board[this.y + r][this.x + c] = this.color;
            }
        }
        
        // remove full rows
        let clearedLines = 0;
        for(let r=0; r<ROW; r++) {
            let isRowFull = true;
            for(let c=0; c<COL; c++) {
                isRowFull = isRowFull && (board[r][c] !== VACANT);
            }
            if(isRowFull) {
                // remove the row
                for(let y = r; y > 1; y--) {
                    for(let c = 0; c < COL; c++) {
                        board[y][c] = board[y-1][c];
                    }
                }
                // top row board[0][..] has no row above it
                for(let c = 0; c < COL; c++) {
                    board[0][c] = VACANT;
                }
                clearedLines++;
            }
        }
        
        if (clearedLines > 0) {
            updateScore(clearedLines);
            drawBoard();
        }
    }
    
    // collision detection
    collision(x, y, futureTetromino) {
        for(let r=0; r<futureTetromino.length; r++) {
            for(let c=0; c<futureTetromino.length; c++) {
                // if square is empty skip
                if(!futureTetromino[r][c]) continue;
                
                let newX = this.x + c + x;
                let newY = this.y + r + y;
                
                // boundaries
                if(newX < 0 || newX >= COL || newY >= ROW) {
                    return true;
                }
                // skip if newY < 0 (piece still outside top)
                if(newY < 0) continue;
                
                // check if locked piece is there
                if(board[newY][newX] !== VACANT) {
                    return true;
                }
            }
        }
        return false;
    }
    
    // Drop piece immediately (Hard Drop)
    hardDrop() {
        this.unDraw();
        while(!this.collision(0, 1, this.activeTetromino)) {
            this.y++;
            score += 2; // bonus for hard drop
        }
        scoreElement.innerHTML = score;
        this.draw();
        this.lock();
        if(!gameOver) {
            piece = nextPiece;
            nextPiece = randomPiece();
            drawNextPiece();
        }
    }
}

// Draw Next Piece
function drawNextPiece() {
    nextCtx.clearRect(0, 0, nextCvs.width, nextCvs.height);
    
    // Calculate offsets to center the piece in the 120x120 canvas
    let offset_x = (nextCvs.width - nextPiece.activeTetromino[0].length * SQ) / 2 / SQ;
    let offset_y = (nextCvs.height - nextPiece.activeTetromino.length * SQ) / 2 / SQ;
    
    for(let r=0; r<nextPiece.activeTetromino.length; r++) {
        for(let c=0; c<nextPiece.activeTetromino.length; c++) {
            if(nextPiece.activeTetromino[r][c]) {
                drawSquare(c + offset_x, r + offset_y, nextPiece.color, nextCtx, SQ);
            }
        }
    }
}

// Update Score & Level
function updateScore(clearedLines) {
    lines += clearedLines;
    
    let points = 0;
    if(clearedLines === 1) points = 100 * level;
    else if(clearedLines === 2) points = 300 * level;
    else if(clearedLines === 3) points = 500 * level;
    else if(clearedLines === 4) points = 800 * level;
    
    score += points;
    
    // Level up every 10 lines
    level = Math.floor(lines / 10) + 1;
    // Speed increases with level
    dropInterval = Math.max(100, 1000 - (level - 1) * 100);
    
    scoreElement.innerHTML = score;
    levelElement.innerHTML = level;
    linesElement.innerHTML = lines;
}

// Stop Game Loop
function stopGame() {
    cancelAnimationFrame(animationId);
}

// The Game Loop
function drop() {
    if (gameOver || isPaused) return;

    let now = Date.now();
    let delta = now - dropStart;
    
    if(delta > dropInterval) {
        piece.moveDown();
        dropStart = Date.now();
    }
    
    animationId = requestAnimationFrame(drop);
}

function showGameOver() {
    isPlaying = false;
    stopGame();
    finalScoreElement.innerHTML = score;
    gameOverOverlay.classList.remove('hidden');
    startBtn.innerText = 'START';
}

function togglePause() {
    if (!isPlaying || gameOver) return;
    
    isPaused = !isPaused;
    if (isPaused) {
        stopGame();
        pauseOverlay.classList.remove('hidden');
        startBtn.innerText = 'RESUME';
    } else {
        pauseOverlay.classList.add('hidden');
        startBtn.innerText = 'PAUSE';
        dropStart = Date.now();
        drop();
    }
}

// Start/Reset Game
function startGame() {
    if (isPlaying) {
        togglePause();
        return;
    }

    // Reset variables
    initBoard();
    drawBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropInterval = 1000;
    
    scoreElement.innerHTML = score;
    levelElement.innerHTML = level;
    linesElement.innerHTML = lines;
    
    gameOverOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    
    gameOver = false;
    isPaused = false;
    isPlaying = true;
    startBtn.innerText = 'PAUSE';
    
    piece = randomPiece();
    nextPiece = randomPiece();
    drawNextPiece();
    
    dropStart = Date.now();
    drop();
}

// Controller Logic
document.addEventListener('keydown', (e) => {
    if(!isPlaying || gameOver || isPaused) return;

    switch(e.key) {
        case "ArrowLeft":
            piece.moveLeft();
            break;
        case "ArrowUp":
            piece.rotate();
            break;
        case "ArrowRight":
            piece.moveRight();
            break;
        case "ArrowDown":
            piece.moveDown();
            break;
        case " ": // Spacebar
            piece.hardDrop();
            break;
    }
});

// Button Events
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
resumeBtn.addEventListener('click', togglePause);

// Initial Draw
initBoard();
drawBoard();
