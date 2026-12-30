/* Config */
const CONFIG = {
  noteTitle: 'Merry Xmas Kao ^-^',
  noteParagraphs: [
    "Hey Kao, sorry I didn't include Rilakkuma like in your note. I was going to, really, but I have no idea where to put them.",
    "My original idea was to make the eaten thingy Rilakkuma, but then I thought about it again... damn, that sounds brutal af.",
    "So I got rid of the idea and just use Sougo's sister favorite spicy senbei instead :) Hope u like the game !! Merry Christmas :D"
  ],
  noteSignoff: '- Your Santa <3',
  noteUnlockScore: 5,
  sprites: {
    sougoHead: 'assets/Sougo.png',
    spicySenbei: 'assets/Senbei.png',
  },
};

/* Snake Palette */
const SNAKE_PALETTE = {
  fill: '#ffc196',
  shade: '#ea9867',
  highlight: '#ffe0c7',
  belly: '#fff5e6',
  outline: '#5a3d36',
};

/* Board & Speed Settings */
const GRID_SIZE = 15;
const TILE_SIZE = 32;
const BASE_STEP_INTERVAL = 148;
const MIN_STEP_INTERVAL = 105;

const STORAGE_KEYS = {
  best: 'sougo_picnic_best_v1',
};

/* DOM References */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreDisplay = document.getElementById('scoreDisplay');
const bestDisplay = document.getElementById('bestDisplay');
const finalScoreEl = document.getElementById('finalScore');
const finalBestEl = document.getElementById('finalBest');
const gameOverMsg = document.getElementById('gameOverMsg');

const startOverlay = document.getElementById('startOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const milestoneToast = document.getElementById('milestoneToast');
const milestoneToastText = document.getElementById('milestoneToastText');
const noteBadge = document.getElementById('noteBadge');

const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const pauseIcon = document.getElementById('pauseIcon');
const resumeBtn = document.getElementById('resumeBtn');
const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
const menuFromPauseBtn = document.getElementById('menuFromPauseBtn');
const playAgainBtn = document.getElementById('playAgainBtn');
const menuFromGameOverBtn = document.getElementById('menuFromGameOverBtn');

const noteModal = document.getElementById('noteModal');
const noteBtn = document.getElementById('noteBtn');
const openNoteGameOverBtn = document.getElementById('openNoteGameOverBtn');
const toastOpenNoteBtn = document.getElementById('toastOpenNoteBtn');
const closeNoteBtn = document.getElementById('closeNoteBtn');
const noteBackBtn = document.getElementById('noteBackBtn');

/* Gift Note Setup */
document.getElementById('noteTitle').textContent = CONFIG.noteTitle;
document.getElementById('noteSignoff').textContent = CONFIG.noteSignoff;
const noteBodyEl = document.getElementById('noteBody');
noteBodyEl.innerHTML = '';
CONFIG.noteParagraphs.forEach((line) => {
  const p = document.createElement('p');
  p.textContent = line;
  noteBodyEl.appendChild(p);
});

/* Sprite Loading */
const sprites = {
  sougo: { img: new Image(), loaded: false },
  senbei: { img: new Image(), loaded: false },
};

sprites.sougo.img.onload = () => {
  sprites.sougo.loaded = true;
};
sprites.sougo.img.src = CONFIG.sprites.sougoHead;

sprites.senbei.img.onload = () => {
  sprites.senbei.loaded = true;
};
sprites.senbei.img.src = CONFIG.sprites.spicySenbei;

/* Pause Icon */
function setPauseIcon(isPaused) {
  pauseIcon.textContent = isPaused ? '▶' : '❚❚';
  pauseIcon.classList.toggle('play-symbol', isPaused);
  pauseIcon.classList.toggle('pause-symbol', !isPaused);
}
setPauseIcon(false);

/* Game State */
let state = 'start';
let stepInterval = BASE_STEP_INTERVAL;

let snake = [];
let prevSnake = [];
let dir = { x: 1, y: 0 };
let lastHorizontal = 1;
let inputQueue = [];

let food = { x: 10, y: 7 };
let score = 0;
let bestScore = parseInt(localStorage.getItem(STORAGE_KEYS.best) || '0', 10) || 0;
let noteUnlockedThisSession = false;
let wasPausedBeforeNote = false;

let lastStepTime = 0;
let stepProgress = 0;

bestDisplay.textContent = bestScore;

/* Game Logic */
function resetGameData() {
  const startY = Math.floor(GRID_SIZE / 2);
  snake = [
    { x: 5, y: startY },
    { x: 4, y: startY },
    { x: 3, y: startY },
  ];
  prevSnake = snake.map((seg) => ({ ...seg }));
  dir = { x: 1, y: 0 };
  lastHorizontal = 1;
  inputQueue = [];
  score = 0;
  scoreDisplay.textContent = '0';
  stepProgress = 0;
  spawnFood();
}

function spawnFood() {
  const freeCells = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!snake.some((s) => s.x === x && s.y === y)) {
        freeCells.push({ x, y });
      }
    }
  }
  if (freeCells.length === 0) {
    triggerGameOver(true);
    return;
  }
  food = freeCells[Math.floor(Math.random() * freeCells.length)];
}

function setOverlays({ start = false, pause = false, gameover = false }) {
  startOverlay.classList.toggle('visible', start);
  pauseOverlay.classList.toggle('visible', pause);
  gameOverOverlay.classList.toggle('visible', gameover);
  setPauseIcon(pause);
}

function goToMenu() {
  resetGameData();
  state = 'start';
  milestoneToast.classList.add('hidden');
  setOverlays({ start: true });
}

function startGame() {
  resetGameData();
  stepInterval = BASE_STEP_INTERVAL;
  state = 'playing';
  lastStepTime = performance.now();
  setOverlays({});
}

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    setOverlays({ pause: true });
  } else if (state === 'paused') {
    state = 'playing';
    lastStepTime = performance.now();
    setOverlays({});
  }
}

function triggerGameOver(won = false) {
  state = 'gameover';
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(STORAGE_KEYS.best, String(bestScore));
    bestDisplay.textContent = bestScore;
  }

  finalScoreEl.textContent = score;
  finalBestEl.textContent = bestScore;

  if (won) {
    gameOverMsg.textContent = 'Sougo ate every single senbei in the basket!';
  } else if (score === 0) {
    gameOverMsg.textContent = "Sougo didn't eat a single senbei!";
  } else if (score >= 15) {
    gameOverMsg.textContent = 'Sougo ate so many senbei!';
  } else {
    gameOverMsg.textContent = 'Sougo bumped into the picnic basket!';
  }

  setOverlays({ gameover: true });
}

function queueDirection(nx, ny) {
  if (state !== 'playing') return;
  const lastDir = inputQueue.length > 0 ? inputQueue[inputQueue.length - 1] : dir;
  if ((nx === -lastDir.x && ny === -lastDir.y) || (nx === lastDir.x && ny === lastDir.y)) {
    return;
  }
  if (inputQueue.length < 2) {
    inputQueue.push({ x: nx, y: ny });
  }
}

/* Game Tick */
function stepGame() {
  prevSnake = snake.map((seg) => ({ ...seg }));

  if (inputQueue.length > 0) {
    dir = inputQueue.shift();
    if (dir.x !== 0) lastHorizontal = dir.x;
  }

  const head = snake[0];
  const nextHead = { x: head.x + dir.x, y: head.y + dir.y };

  if (
    nextHead.x < 0 ||
    nextHead.x >= GRID_SIZE ||
    nextHead.y < 0 ||
    nextHead.y >= GRID_SIZE
  ) {
    triggerGameOver(false);
    return;
  }

  const willEat = nextHead.x === food.x && nextHead.y === food.y;

  const checkLength = willEat ? snake.length : snake.length - 1;
  for (let i = 0; i < checkLength; i++) {
    if (snake[i].x === nextHead.x && snake[i].y === nextHead.y) {
      triggerGameOver(false);
      return;
    }
  }

  snake.unshift(nextHead);

  if (willEat) {
    score += 1;
    scoreDisplay.textContent = score;

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEYS.best, String(bestScore));
      bestDisplay.textContent = bestScore;
    }

    if (score === CONFIG.noteUnlockScore && !noteUnlockedThisSession) {
      noteUnlockedThisSession = true;
      noteBadge.classList.remove('hidden');
      showMilestoneToast('Secret Santa note unlocked!', true);
    }

    stepInterval = Math.max(MIN_STEP_INTERVAL, BASE_STEP_INTERVAL - Math.floor(score / 4) * 3);

    prevSnake.push({ ...prevSnake[prevSnake.length - 1] });
    spawnFood();
  } else {
    snake.pop();
  }
}

let toastTimeout = null;
function showMilestoneToast(message, showOpenNoteBtn = true) {
  milestoneToastText.textContent = message;
  toastOpenNoteBtn.classList.toggle('hidden', !showOpenNoteBtn);
  milestoneToast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    milestoneToast.classList.add('hidden');
  }, 6000);
}

/* Canvas Rendering */
function drawPicnicBlanket() {
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const isEvenX = x % 2 === 0;
      const isEvenY = y % 2 === 0;

      let color = '#fff8f2';
      if (isEvenX && !isEvenY) color = '#ffebf1';
      else if (!isEvenX && isEvenY) color = '#ffebf1';
      else if (!isEvenX && !isEvenY) color = '#ffdfe9';

      ctx.fillStyle = color;
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    }
  }
}

function drawSpicySenbei() {
  const cx = (food.x + 0.5) * TILE_SIZE;
  const cy = (food.y + 0.5) * TILE_SIZE;

  const drawSize = 36;
  ctx.imageSmoothingEnabled = false;
  if (sprites.senbei.loaded) {
    ctx.drawImage(
      sprites.senbei.img,
      Math.round(cx - drawSize / 2),
      Math.round(cy - drawSize / 2),
      drawSize,
      drawSize
    );
  } else {
    ctx.fillStyle = '#5a3d36';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f28c38';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334729';
    ctx.fillRect(cx - 5, cy + 3, 10, 8);
  }
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function drawOrthogonalBar(x1, y1, x2, y2, halfThickness, color) {
  const rx1 = Math.round(Math.min(x1, x2) - halfThickness);
  const ry1 = Math.round(Math.min(y1, y2) - halfThickness);
  const rx2 = Math.round(Math.max(x1, x2) + halfThickness);
  const ry2 = Math.round(Math.max(y1, y2) + halfThickness);
  ctx.fillStyle = color;
  ctx.fillRect(rx1, ry1, rx2 - rx1, ry2 - ry1);
}

function drawSnake() {
  const palette = SNAKE_PALETTE;
  const t = state === 'playing' ? Math.min(1, stepProgress) : 1;

  const tailIdx = snake.length - 1;
  const tailPrev = prevSnake[tailIdx] || snake[tailIdx];
  const tailPt = {
    x: (lerp(tailPrev.x, snake[tailIdx].x, t) + 0.5) * TILE_SIZE,
    y: (lerp(tailPrev.y, snake[tailIdx].y, t) + 0.5) * TILE_SIZE,
  };

  const headPrev = prevSnake[0] || snake[0];
  const headPt = {
    x: (lerp(headPrev.x, snake[0].x, t) + 0.5) * TILE_SIZE,
    y: (lerp(headPrev.y, snake[0].y, t) + 0.5) * TILE_SIZE,
  };

  const pathPts = [tailPt];
  for (let i = tailIdx; i >= 1; i--) {
    pathPts.push({
      x: (snake[i].x + 0.5) * TILE_SIZE,
      y: (snake[i].y + 0.5) * TILE_SIZE,
    });
  }
  pathPts.push(headPt);

  const halfBody = 10;
  const halfOutline = 13;

  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i];
    const b = pathPts[i + 1];
    drawOrthogonalBar(a.x, a.y, b.x, b.y, halfOutline, palette.outline);
  }

  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i];
    const b = pathPts[i + 1];
    drawOrthogonalBar(a.x, a.y, b.x, b.y, halfBody, palette.shade);
  }

  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i];
    const b = pathPts[i + 1];
    drawOrthogonalBar(a.x, a.y - 1, b.x, b.y - 1, halfBody - 1.5, palette.fill);
  }

  const scaleX = lastHorizontal < 0 ? -1 : 1;
  const headSize = 46;

  ctx.save();
  ctx.translate(Math.round(headPt.x), Math.round(headPt.y - 2));
  ctx.scale(scaleX, 1);
  ctx.imageSmoothingEnabled = false;

  if (sprites.sougo.loaded) {
    ctx.drawImage(sprites.sougo.img, -headSize / 2, -headSize / 2, headSize, headSize);
  } else {
    ctx.fillStyle = '#5a3d36';
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = '#ffe0c8';
    ctx.fillRect(-11, -11, 22, 22);
  }
  ctx.restore();
}

/* Main Loop */
function renderLoop(now) {
  if (state === 'playing') {
    const elapsed = now - lastStepTime;
    if (elapsed >= stepInterval) {
      lastStepTime = now - (elapsed % stepInterval);
      stepGame();
    }
    stepProgress = (now - lastStepTime) / stepInterval;
  }

  drawPicnicBlanket();
  if (state !== 'start') {
    drawSpicySenbei();
    drawSnake();
  }

  requestAnimationFrame(renderLoop);
}

/* Controls */
window.addEventListener('keydown', (e) => {
  if (!noteModal.classList.contains('hidden')) {
    if (e.key === 'Escape') closeNoteModal();
    return;
  }

  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    e.preventDefault();
  }

  if (key === 'arrowup' || key === 'w') queueDirection(0, -1);
  else if (key === 'arrowdown' || key === 's') queueDirection(0, 1);
  else if (key === 'arrowleft' || key === 'a') queueDirection(-1, 0);
  else if (key === 'arrowright' || key === 'd') queueDirection(1, 0);
  else if (key === ' ') {
    if (state === 'start' || state === 'gameover') startGame();
    else togglePause();
  } else if (key === 'p') {
    togglePause();
  }
});

/* Touch Swipe Controls */
let touchStartX = 0;
let touchStartY = 0;
canvas.addEventListener(
  'touchstart',
  (e) => {
    const touch = e.changedTouches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  },
  { passive: true }
);

canvas.addEventListener(
  'touchend',
  (e) => {
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection(dx > 0 ? 1 : -1, 0);
    } else {
      queueDirection(0, dy > 0 ? 1 : -1);
    }
  },
  { passive: true }
);

/* Buttons */
startBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', startGame);
menuFromGameOverBtn.addEventListener('click', goToMenu);
pauseBtn.addEventListener('click', togglePause);
resumeBtn.addEventListener('click', togglePause);
restartFromPauseBtn.addEventListener('click', startGame);
menuFromPauseBtn.addEventListener('click', goToMenu);

/* Gift Note Modal */
function openNoteModal() {
  wasPausedBeforeNote = state === 'playing';
  if (state === 'playing') {
    state = 'paused';
    setPauseIcon(true);
  }
  milestoneToast.classList.add('hidden');
  noteBadge.classList.add('hidden');
  noteModal.classList.remove('hidden');
}

function closeNoteModal() {
  noteModal.classList.add('hidden');
  if (wasPausedBeforeNote) {
    state = 'playing';
    lastStepTime = performance.now();
    setPauseIcon(false);
  }
}

noteBtn.addEventListener('click', openNoteModal);
openNoteGameOverBtn.addEventListener('click', openNoteModal);
toastOpenNoteBtn.addEventListener('click', openNoteModal);
closeNoteBtn.addEventListener('click', closeNoteModal);
noteBackBtn.addEventListener('click', closeNoteModal);
noteModal.addEventListener('click', (e) => {
  if (e.target === noteModal) closeNoteModal();
});

/* Boot */
resetGameData();
requestAnimationFrame(renderLoop);
