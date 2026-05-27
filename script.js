let board = Array.from({ length: 9 }, () => Array(9).fill(0));
let solution = Array.from({ length: 9 }, () => Array(9).fill(0));
let originalMask = Array.from({ length: 9 }, () => Array(9).fill(false));

let selectedRow = -1;
let selectedCol = -1;
let difficulty = 'easy';
let subLevel = 1; 

let mistakes = 0;
const MAX_MISTAKES = 3;

let timerInterval = null;
let secondsElapsed = 0;
let isPaused = false; // YENİ: Duraklatma Durumu

function showLevelSelect() {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('game-arena').classList.remove('hidden');
    // Menüden ilk girişte yepyeni bir bulmaca üretilsin
    initGame(true); 
}

function backToMenu() {
    clearInterval(timerInterval);
    if (isPaused) togglePause(); // Eğer duraklatılmışsa çıkarken düzelt
    document.getElementById('game-arena').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
}

// YENİ: DURAKLATMA MEKANİZMASI
function togglePause() {
    if (mistakes >= MAX_MISTAKES || !document.getElementById('win-overlay').classList.contains('hidden')) return;

    isPaused = !isPaused;
    const boardElement = document.getElementById('sudoku-board');
    const pauseOverlay = document.getElementById('pause-overlay');
    const pauseBtn = document.getElementById('pause-btn');

    if (isPaused) {
        clearInterval(timerInterval);
        boardElement.classList.add('blurred');
        pauseOverlay.classList.remove('hidden');
        pauseBtn.innerText = '▶️';
    } else {
        boardElement.classList.remove('blurred');
        pauseOverlay.classList.add('hidden');
        pauseBtn.innerText = '⏸️';
        
        // Zamanlayıcıyı kaldığı saniyeden yeniden başlat
        const timerElement = document.getElementById('timer');
        timerInterval = setInterval(() => {
            secondsElapsed++;
            let mins = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
            let secs = (secondsElapsed % 60).toString().padStart(2, '0');
            timerElement.innerText = `${mins}:${secs}`;
        }, 1000);
    }
}

function getSquaresToRemove() {
    const base = { 'easy': 35, 'medium': 45, 'hard': 54 };
    return base[difficulty] + (subLevel - 1) * 3;
}

function getLevelKey(diff, sub) {
    return `sudoku_completed_${diff}_${sub}`;
}

function isLevelCompleted(diff, sub) {
    return localStorage.getItem(getLevelKey(diff, sub)) === 'true';
}

function markLevelAsCompleted(diff, sub) {
    localStorage.setItem(getLevelKey(diff, sub), 'true');
}

function renderLevelButtons() {
    ['easy', 'medium', 'hard'].forEach(d => {
        const btn = document.getElementById(`btn-${d}`);
        const allSubsDone = isLevelCompleted(d, 1) && isLevelCompleted(d, 2) && isLevelCompleted(d, 3);
        if (allSubsDone) btn.classList.add('locked'); else btn.classList.remove('locked');
    });

    for (let i = 1; i <= 3; i++) {
        const btn = document.getElementById(`btn-sub-${i}`);
        if (isLevelCompleted(difficulty, i)) {
            btn.classList.add('locked');
            if (subLevel === i) btn.classList.remove('active');
        } else {
            btn.classList.remove('locked');
        }
    }
}

function updateNumberPad() {
    const numPadContainer = document.getElementById('number-pad');
    if (!numPadContainer) return;
    numPadContainer.innerHTML = '';

    const counts = Array(10).fill(0);
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const val = board[r][c];
            if (val !== 0 && val === solution[r][c]) counts[val]++;
        }
    }

    for (let i = 1; i <= 9; i++) {
        const btn = document.createElement('button');
        btn.innerText = counts[i] >= 9 ? `${i} ✓` : i;
        if (counts[i] >= 9) btn.classList.add('completed');
        btn.addEventListener('click', () => handleNumPadInput(i));
        numPadContainer.appendChild(btn);
    }

    const clearBtn = document.createElement('button');
    clearBtn.innerText = '⌫';
    clearBtn.classList.add('clear-btn');
    clearBtn.addEventListener('click', () => handleNumPadInput(0));
    numPadContainer.appendChild(clearBtn);
}

function isValid(grid, row, col, num) {
    for (let x = 0; x < 9; x++) {
        if (grid[row][x] === num || grid[x][col] === num) return false;
    }
    let startRow = row - row % 3, startCol = col - col % 3;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            if (grid[i + startRow][j + startCol] === num) return false;
        }
    }
    return true;
}

function solveSudoku(grid) {
    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (grid[row][col] === 0) {
                let nums = [1,2,3,4,5,6,7,8,9].sort(() => Math.random() - 0.5);
                for (let num of nums) {
                    if (isValid(grid, row, col, num)) {
                        grid[row][col] = num;
                        if (solveSudoku(grid)) return true;
                        grid[row][col] = 0;
                    }
                }
                return false;
            }
        }
    }
    return true;
}

function generatePuzzle() {
    solution = Array.from({ length: 9 }, () => Array(9).fill(0));
    solveSudoku(solution);

    board = solution.map(row => [...row]);
    originalMask = Array.from({ length: 9 }, () => Array(9).fill(true));

    let squaresToRemove = getSquaresToRemove();
    while (squaresToRemove > 0) {
        let r = Math.floor(Math.random() * 9);
        let c = Math.floor(Math.random() * 9);
        if (board[r][c] !== 0) {
            board[r][c] = 0;
            originalMask[r][c] = false;
            squaresToRemove--;
        }
    }
}

function drawBoard() {
    const boardContainer = document.getElementById('sudoku-board');
    boardContainer.innerHTML = '';

    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            
            const val = board[r][c];
            cell.innerText = val !== 0 ? val : '';

            if (originalMask[r][c]) cell.classList.add('original');

            if (r === selectedRow && c === selectedCol) {
                cell.classList.add('selected');
            } else if (r === selectedRow || c === selectedCol || (Math.floor(r/3) === Math.floor(selectedRow/3) && Math.floor(c/3) === Math.floor(selectedCol/3))) {
                cell.classList.add('highlighted');
            }

            if (val !== 0 && !originalMask[r][c] && val !== solution[r][c]) {
                cell.classList.add('wrong');
            }

            cell.addEventListener('click', () => {
                if (!isPaused && mistakes < MAX_MISTAKES && document.getElementById('win-overlay').classList.contains('hidden')) {
                    selectCell(r, c);
                }
            });
            boardContainer.appendChild(cell);
        }
    }
    updateNumberPad();
}

function selectCell(row, col) {
    selectedRow = row;
    selectedCol = col;
    drawBoard();
}

function handleInput(value) {
    if (isPaused || mistakes >= MAX_MISTAKES) return;
    if (selectedRow === -1 || selectedCol === -1) return;
    if (originalMask[selectedRow][selectedCol]) return;

    const previousValue = board[selectedRow][selectedCol];
    
    if (value !== 0 && value !== solution[selectedRow][selectedCol] && previousValue !== value) {
        mistakes++;
        updateLivesDisplay();
        if (mistakes >= MAX_MISTAKES) {
            handleGameOver();
            board[selectedRow][selectedCol] = value;
            drawBoard();
            return;
        }
    }

    board[selectedRow][selectedCol] = value;
    drawBoard();
    checkWinCondition();
}

function updateLivesDisplay() {
    const livesContainer = document.getElementById('lives-display');
    let hearts = '';
    for (let i = 0; i < MAX_MISTAKES; i++) {
        hearts += (i < mistakes) ? '💔 ' : '❤️ ';
    }
    livesContainer.innerText = hearts.trim();
}

function handleGameOver() {
    clearInterval(timerInterval);
    document.getElementById('game-over-overlay').classList.remove('hidden');
}

// AYNI SEVİYEYİ/SUDOKUYU SIFIRLAYIP BAŞTAN OYNAMA MOTORU
function restartCurrentLevel() {
    // Aynı matris düzenini koru, sadece kullanıcının girdiği yerleri temizle
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (!originalMask[r][c]) {
                board[r][c] = 0;
            }
        }
    }
    // Yeni bulmaca üretmeden oyunu sıfırla
    initGame(false);
}

function loadNextAvailableLevel() {
    if (subLevel < 3) {
        subLevel++;
    } else {
        subLevel = 1;
        if (difficulty === 'easy') difficulty = 'medium';
        else if (difficulty === 'medium') difficulty = 'hard';
    }
    
    document.querySelectorAll('.diff-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-${difficulty}`).classList.add('active');
    document.querySelectorAll('.sub-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-sub-${subLevel}`).classList.add('active');
    
    // Yeni seviyeye geçildiği için mecburen yeni bulmaca üretilir
    initGame(true);
}

function handleNumPadInput(num) {
    handleInput(num);
}

window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '9') handleInput(parseInt(e.key));
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') handleInput(0);
});

// Üst butonlardan zorluk değişirse YENİ bulmaca üret
function changeDifficulty(level) {
    if (isLevelCompleted(level, 1) && isLevelCompleted(level, 2) && isLevelCompleted(level, 3)) return;

    difficulty = level;
    for (let i = 1; i <= 3; i++) {
        if (!isLevelCompleted(level, i)) { subLevel = i; break; }
    }

    document.querySelectorAll('.diff-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-${level}`).classList.add('active');
    document.querySelectorAll('.sub-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-sub-${subLevel}`).classList.add('active');
    initGame(true);
}

// Üst butonlardan alt kademe değişirse YENİ bulmaca üret
function changeSubLevel(level) {
    if (isLevelCompleted(difficulty, level)) return; 
    subLevel = level;
    document.querySelectorAll('.sub-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-sub-${level}`).classList.add('active');
    initGame(true);
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    secondsElapsed = 0;
    const timerElement = document.getElementById('timer');
    
    timerInterval = setInterval(() => {
        secondsElapsed++;
        let mins = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
        let secs = (secondsElapsed % 60).toString().padStart(2, '0');
        timerElement.innerText = `${mins}:${secs}`;
    }, 1000);
}

function checkWinCondition() {
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (board[r][c] !== solution[r][c]) return;
        }
    }
    clearInterval(timerInterval);
    markLevelAsCompleted(difficulty, subLevel);
    renderLevelButtons();

    document.getElementById('win-time-text').innerText = `Completed in ${document.getElementById('timer').innerText}!`;
    document.getElementById('win-overlay').classList.remove('hidden');
}

// GELİŞMİŞ HAZIRLIK MOTORU: shouldGenerateNew kontrolü ekli
function initGame(shouldGenerateNew = true) {
    selectedRow = -1;
    selectedCol = -1;
    mistakes = 0;
    isPaused = false;
    
    updateLivesDisplay();
    document.getElementById('game-over-overlay').classList.add('hidden');
    document.getElementById('win-overlay').classList.add('hidden');
    document.getElementById('pause-overlay').classList.add('hidden');
    
    const boardElement = document.getElementById('sudoku-board');
    if (boardElement) boardElement.classList.remove('blurred');
    
    const pauseBtn = document.getElementById('pause-btn');
    if (pauseBtn) pauseBtn.innerText = '⏸️';

    renderLevelButtons();
    
    // Eğer seviye butonlarından veya ana menüden geldiysek yepyeni sudoku üret
    // Eğer elendik ve "Try Again" dediysek ya da "Restart" bastıysak ESKİ sudokuyu koru
    if (shouldGenerateNew) {
        generatePuzzle();
    }
    
    drawBoard();
    startTimer();
}

document.addEventListener('DOMContentLoaded', () => {
    renderLevelButtons();
});