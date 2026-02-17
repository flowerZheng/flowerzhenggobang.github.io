// ---------- 常量 ----------
const BOARD_SIZE = 15;
const CELL_SIZE = 40;
const MARGIN = 40;
const CANVAS_SIZE = MARGIN * 2 + CELL_SIZE * (BOARD_SIZE - 1); // 640

// 颜色 (用于Canvas绘制)
const BG_COLOR = '#f0d9b5';
const LINE_COLOR = '#3d2b1a';
const BLACK_STONE = '#1e1e1e';
const WHITE_STONE = '#f5f5f5';

// 游戏状态变量
let board = Array(BOARD_SIZE).fill().map(() => Array(BOARD_SIZE).fill(0)); // 0空 1黑 2白
let turn = 1;                // 1: 黑棋, 2: 白棋
let gameOver = false;
let winner = 0;              // 0: 无, 1: 黑胜, 2: 白胜
let gameMode = 'two_player'; // 'two_player' 或 'vs_ai'
let gameState = 'menu';      // 'menu' 或 'playing'

// DOM 元素
const canvas = document.getElementById('boardCanvas');
const ctx = canvas.getContext('2d');
const statusDiv = document.getElementById('status');
const modeTwoBtn = document.getElementById('modeTwoPlayer');
const modeAIBtn = document.getElementById('modeVsAI');
const resetBtn = document.getElementById('resetBtn');
const menuBtn = document.getElementById('menuBtn');

// 音效 (可选)
let moveSound = null;
let winSound = null;

// 尝试加载音效 (浏览器会自动阻止未经用户交互的播放，这里仅加载)
try {
    moveSound = new Audio('assets/move.mp3');
    winSound = new Audio('assets/win.mp3');
} catch (e) {}

// ---------- 初始化 ----------
canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;
drawMenu(); // 先绘制菜单

// ---------- 事件监听 ----------
canvas.addEventListener('click', handleCanvasClick);
modeTwoBtn.addEventListener('click', () => startGame('two_player'));
modeAIBtn.addEventListener('click', () => startGame('vs_ai'));
resetBtn.addEventListener('click', resetGame);
menuBtn.addEventListener('click', () => { gameState = 'menu'; drawMenu(); });

// 键盘事件
window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
        gameState = 'menu';
        drawMenu();
    } else if (e.key === 'r' || e.key === 'R') {
        if (gameState === 'playing') resetGame();
    }
});

// ---------- 工具函数：坐标转换 ----------
function getBoardIndexFromPixels(mx, my) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;   // canvas 物理像素比
    const scaleY = canvas.height / rect.height;

    const canvasX = (mx - rect.left) * scaleX;
    const canvasY = (my - rect.top) * scaleY;

    if (canvasX < MARGIN || canvasX > CANVAS_SIZE - MARGIN ||
        canvasY < MARGIN || canvasY > CANVAS_SIZE - MARGIN) {
        return null; // 超出棋盘边界
    }

    let col = Math.round((canvasX - MARGIN) / CELL_SIZE);
    let row = Math.round((canvasY - MARGIN) / CELL_SIZE);
    col = Math.min(BOARD_SIZE-1, Math.max(0, col));
    row = Math.min(BOARD_SIZE-1, Math.max(0, row));

    // 检查是否真的落在交叉点附近（可选）
    const exactX = MARGIN + col * CELL_SIZE;
    const exactY = MARGIN + row * CELL_SIZE;
    if (Math.abs(canvasX - exactX) > CELL_SIZE/2 || Math.abs(canvasY - exactY) > CELL_SIZE/2) {
        return null; // 点击位置离交叉点太远
    }
    return { row, col };
}

// ---------- 胜负判断 (与Python逻辑相同) ----------
function checkWin(row, col, player) {
    if (player === 0) return false;
    const dirs = [[1,0], [0,1], [1,1], [1,-1]];
    for (let [dx, dy] of dirs) {
        let count = 1;
        // 正方向
        for (let step = 1; step < 5; step++) {
            let nr = row + dx * step, nc = col + dy * step;
            if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
            if (board[nr][nc] === player) count++;
            else break;
        }
        // 负方向
        for (let step = 1; step < 5; step++) {
            let nr = row - dx * step, nc = col - dy * step;
            if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
            if (board[nr][nc] === player) count++;
            else break;
        }
        if (count >= 5) return true;
    }
    return false;
}

// ---------- 重置棋盘 ----------
function resetGame() {
    board = Array(BOARD_SIZE).fill().map(() => Array(BOARD_SIZE).fill(0));
    turn = 1;
    gameOver = false;
    winner = 0;
    drawBoard();
    updateStatus();
}

// ---------- 开始游戏 (从菜单选择模式) ----------
function startGame(mode) {
    gameMode = mode;
    gameState = 'playing';
    resetGame();
}

// ---------- 落子处理 ----------
function placeStone(row, col, player) {
    if (gameOver) return false;
    if (board[row][col] !== 0) return false;
    if (player !== turn) return false; // 确保是当前玩家

    board[row][col] = player;
    if (moveSound) moveSound.play().catch(()=>{}); // 可能自动播放被浏览器阻止，忽略错误

    if (checkWin(row, col, player)) {
        gameOver = true;
        winner = player;
        if (winSound) winSound.play().catch(()=>{});
        drawBoard();
        updateStatus();
        return true; // 落子成功并结束
    }

    // 切换玩家
    turn = (player === 1) ? 2 : 1;
    drawBoard();
    updateStatus();
    return true;
}

// ---------- 更新状态栏文字 ----------
function updateStatus() {
    if (gameOver) {
        if (winner === 1) statusDiv.textContent = '黑棋胜利！';
        else if (winner === 2) statusDiv.textContent = '白棋胜利！';
        else statusDiv.textContent = '平局';
    } else {
        if (gameMode === 'two_player') {
            statusDiv.textContent = (turn === 1) ? '黑棋回合' : '白棋回合';
        } else {
            statusDiv.textContent = (turn === 1) ? '你的回合 (黑棋)' : '电脑思考中...';
        }
    }
}

// ---------- 绘制菜单 ----------
function drawMenu() {
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.font = 'bold 40px "Microsoft YaHei"';
    ctx.fillStyle = '#3d2b1a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('五子棋', CANVAS_SIZE/2, 150);

    ctx.font = '28px "Microsoft YaHei"';
    ctx.fillStyle = '#5e3e28';
    ctx.fillText('点击下方按钮开始', CANVAS_SIZE/2, 300);

    // 按钮已经在侧边栏，画布上无需按钮，但可以画一些装饰
}

// ---------- 绘制棋盘 ----------
function drawBoard() {
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 画网格线
    ctx.strokeStyle = LINE_COLOR;
    ctx.lineWidth = 2;
    for (let i = 0; i < BOARD_SIZE; i++) {
        const x = MARGIN + i * CELL_SIZE;
        const y = MARGIN + i * CELL_SIZE;
        // 竖线
        ctx.beginPath();
        ctx.moveTo(x, MARGIN);
        ctx.lineTo(x, CANVAS_SIZE - MARGIN);
        ctx.stroke();
        // 横线
        ctx.beginPath();
        ctx.moveTo(MARGIN, y);
        ctx.lineTo(CANVAS_SIZE - MARGIN, y);
        ctx.stroke();
    }

    // 画星位 (天元、小目)
    const starPoints = [[3,3], [11,3], [7,7], [3,11], [11,11]];
    ctx.fillStyle = LINE_COLOR;
    for (let [r,c] of starPoints) {
        const x = MARGIN + c * CELL_SIZE;
        const y = MARGIN + r * CELL_SIZE;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, 2*Math.PI);
        ctx.fill();
    }

    // 画棋子
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] === 0) continue;
            const x = MARGIN + c * CELL_SIZE;
            const y = MARGIN + r * CELL_SIZE;
            const gradient = ctx.createRadialGradient(x-5, y-5, 5, x, y, CELL_SIZE/2);
            if (board[r][c] === 1) { // 黑棋
                gradient.addColorStop(0, '#666');
                gradient.addColorStop(1, '#111');
                ctx.fillStyle = gradient;
            } else { // 白棋
                gradient.addColorStop(0, '#f9f9f9');
                gradient.addColorStop(1, '#ccc');
                ctx.fillStyle = gradient;
            }
            ctx.beginPath();
            ctx.arc(x, y, CELL_SIZE/2 - 2, 0, 2*Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    // 如果游戏结束，显示遮罩文字 (可选)
    if (gameOver) {
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        ctx.globalAlpha = 1;
        ctx.font = 'bold 32px "Microsoft YaHei"';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let msg = winner === 1 ? '黑胜' : (winner === 2 ? '白胜' : '平局');
        ctx.fillText(msg, CANVAS_SIZE/2, CANVAS_SIZE/2);
    }

    updateStatus(); // 状态栏由外部更新，但这里调用确保同步
}

// ---------- AI 评分函数 (与Python逻辑一致) ----------
function evaluateDirection(row, col, player, dx, dy) {
    // 注意：这里需要访问当前 board 状态，并且假设 (row,col) 尚未下子
    let count = 1; // 假设已经下了一子
    let openEnd1 = true;
    // 正方向
    for (let step = 1; step < 5; step++) {
        let nr = row + dx * step, nc = col + dy * step;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) {
            openEnd1 = false;
            break;
        }
        if (board[nr][nc] === player) count++;
        else if (board[nr][nc] === 0) break;
        else { openEnd1 = false; break; } // 对方棋子
    }
    // 负方向
    let openEnd2 = true;
    for (let step = 1; step < 5; step++) {
        let nr = row - dx * step, nc = col - dy * step;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) {
            openEnd2 = false;
            break;
        }
        if (board[nr][nc] === player) count++;
        else if (board[nr][nc] === 0) break;
        else { openEnd2 = false; break; }
    }

    // 评分映射
    if (count >= 5) return 100000;
    if (count === 4) {
        if (openEnd1 && openEnd2) return 10000;
        else if (openEnd1 || openEnd2) return 1000;
    }
    if (count === 3) {
        if (openEnd1 && openEnd2) return 1000;
        else if (openEnd1 || openEnd2) return 100;
    }
    if (count === 2) {
        if (openEnd1 && openEnd2) return 100;
        else if (openEnd1 || openEnd2) return 10;
    }
    if (count === 1) return 1;
    return 0;
}

function evaluatePosition(row, col, player) {
    if (board[row][col] !== 0) return -1;
    let total = 0;
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];
    for (let [dx, dy] of dirs) {
        total += evaluateDirection(row, col, player, dx, dy);
    }
    return total;
}

function aiMove() {
    if (gameOver) return;
    let maxScore = -1;
    let bestMoves = [];

    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] !== 0) continue;
            let offensive = evaluatePosition(r, c, 2); // AI 是白棋
            let defensive = evaluatePosition(r, c, 1); // 对手黑棋的威胁
            let total = offensive + defensive;
            if (total > maxScore) {
                maxScore = total;
                bestMoves = [[r, c]];
            } else if (total === maxScore) {
                bestMoves.push([r, c]);
            }
        }
    }

    if (bestMoves.length > 0) {
        let [row, col] = bestMoves[Math.floor(Math.random() * bestMoves.length)];
        placeStone(row, col, 2); // 白棋落子
    } else {
        // 棋盘满了，平局
        gameOver = true;
        winner = 0;
        drawBoard();
        updateStatus();
    }
}

// ---------- 处理画布点击 ----------
function handleCanvasClick(e) {
    if (gameState !== 'playing') return;
    const pos = getBoardIndexFromPixels(e.clientX, e.clientY);
    if (!pos) return;

    const { row, col } = pos;

    if (gameOver) {
        // 游戏结束后点击画布可重置（同一模式）
        resetGame();
        return;
    }

    if (gameMode === 'two_player') {
        // 双人模式：当前玩家落子
        placeStone(row, col, turn);
    } else if (gameMode === 'vs_ai') {
        // 人机模式：只有玩家回合（黑棋）可以点击
        if (turn === 1) {
            if (placeStone(row, col, 1)) {
                // 玩家落子后，如果游戏未结束，则让AI走
                if (!gameOver) {
                    setTimeout(() => aiMove(), 200); // 延迟一点，让玩家看到落子效果
                }
            }
        }
    }
}

// 初始绘制菜单
drawMenu();
