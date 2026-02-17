const timeDisplay = document.getElementById("timeDisplay");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const lapBtn = document.getElementById("lapBtn");
const clearLapsBtn = document.getElementById("clearLapsBtn");

const lapsList = document.getElementById("lapsList");
const lapsEmpty = document.getElementById("lapsEmpty");

let isRunning = false;
let rafId = null;
let hasStarted = false;
let accumulatedMs = 0;
let startMark = 0;

let lapCount = 0;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatTime(elapsedMs) {
  const totalCentiseconds = Math.floor(elapsedMs / 10);
  const cs = totalCentiseconds % 100;

  const totalSeconds = Math.floor(elapsedMs / 1000);
  const seconds = totalSeconds % 60;

  const minutes = Math.floor(totalSeconds / 60);

  return `${pad2(minutes)}:${pad2(seconds)}:${pad2(cs)}`;
}

function updateTimeDisplay(elapsedMs) {
  timeDisplay.textContent = formatTime(elapsedMs);
}

function getElapsedMs(now = performance.now()) {
  if (!isRunning) return accumulatedMs;
  return accumulatedMs + (now - startMark);
}

function setUiForRunning(running) {
  startBtn.disabled = running;
  pauseBtn.disabled = !running;
  lapBtn.disabled = !hasStarted;
}

function setLapsUiState() {
  const hasLaps = lapsList.children.length > 0;
  lapsEmpty.style.display = hasLaps ? "none" : "block";
  clearLapsBtn.disabled = !hasLaps;
}

function tick() {
  const now = performance.now();
  updateTimeDisplay(getElapsedMs(now));
  rafId = requestAnimationFrame(tick);
}

function start() {
  if (isRunning) return;
  isRunning = true;
  hasStarted = true;
  startMark = performance.now();

  setUiForRunning(true);
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
}

function pause() {
  if (!isRunning) return;
  const now = performance.now();
  accumulatedMs = getElapsedMs(now);

  isRunning = false;
  setUiForRunning(false);

  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  updateTimeDisplay(accumulatedMs);
}

function reset() {
  isRunning = false;
  hasStarted = false;
  accumulatedMs = 0;
  startMark = 0;

  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  updateTimeDisplay(0);
  setUiForRunning(false);
  clearLaps();
}

function addLap() {
  if (!hasStarted) return;

  const elapsedMs = getElapsedMs();
  lapCount += 1;

  const li = document.createElement("li");
  li.textContent = `Lap ${lapCount} — ${formatTime(elapsedMs)}`;
  lapsList.prepend(li);
  setLapsUiState();
}

function clearLaps() {
  lapsList.replaceChildren();
  lapCount = 0;
  setLapsUiState();
}

startBtn.addEventListener("click", start);
pauseBtn.addEventListener("click", pause);
resetBtn.addEventListener("click", reset);
lapBtn.addEventListener("click", addLap);
clearLapsBtn.addEventListener("click", clearLaps);
document.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (e.code === "Space") {
    e.preventDefault();
    isRunning ? pause() : start();
  }

  if (e.key.toLowerCase() === "l") {
    addLap();
  }

  if (e.key.toLowerCase() === "r") {
    reset();
  }
});
updateTimeDisplay(0);
setUiForRunning(false);
setLapsUiState();

const canvas = document.getElementById("grid");
const ctx = canvas.getContext("2d");
const buttonWrap = document.querySelector(".controls");
const safeZoneEl = document.getElementById("cursorSafeZone");
const SAFE_ZONE_INSET = 8;
let isInSafeZone = false;
let safeZoneRect = null;

function isPointInRect(x, y, rect) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function updateSafeZoneOverlay() {
  if (!buttonWrap || !safeZoneEl) {
    safeZoneRect = null;
    return;
  }

  const r = buttonWrap.getBoundingClientRect();
  const rect = {
    left: r.left + SAFE_ZONE_INSET,
    top: r.top + SAFE_ZONE_INSET,
    right: r.right - SAFE_ZONE_INSET,
    bottom: r.bottom - SAFE_ZONE_INSET,
  };
  rect.right = Math.max(rect.right, rect.left);
  rect.bottom = Math.max(rect.bottom, rect.top);

  safeZoneRect = rect;

  safeZoneEl.style.left = `${rect.left}px`;
  safeZoneEl.style.top = `${rect.top}px`;
  safeZoneEl.style.width = `${rect.right - rect.left}px`;
  safeZoneEl.style.height = `${rect.bottom - rect.top}px`;
}

let width = (canvas.width = window.innerWidth);
let height = (canvas.height = window.innerHeight);

let mouse = { x: -9999, y: -9999 };
const squareSize = 80;
const grid = [];

function initGrid() {
  grid.length = 0;
  for (let x = 0; x < width; x += squareSize) {
    for (let y = 0; y < height; y += squareSize) {
      grid.push({
        x,
        y,
        alpha: 0,
        fading: false,
        lastTouched: 0,
      });
    }
  }
}

function getCellAt(x, y) {
  return grid.find(
    (cell) =>
      x >= cell.x &&
      x < cell.x + squareSize &&
      y >= cell.y &&
      y < cell.y + squareSize
  );
}

window.addEventListener("resize", () => {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  initGrid();
  updateSafeZoneOverlay();
});
window.addEventListener("scroll", updateSafeZoneOverlay, { passive: true });

window.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  updateSafeZoneOverlay();
  if (safeZoneRect) {
    isInSafeZone = isPointInRect(mouse.x, mouse.y, safeZoneRect);
  } else {
    isInSafeZone = false;
  }

  const cell = getCellAt(mouse.x, mouse.y);
  if (isInSafeZone) return;
  if (cell && cell.alpha === 0) {
    cell.alpha = 1;
    cell.lastTouched = Date.now();
    cell.fading = false;
  }
});

function drawGrid() {
  ctx.clearRect(0, 0, width, height);
  const now = Date.now();
  updateSafeZoneOverlay();

  for (let i = 0; i < grid.length; i++) {
    const cell = grid[i];
    if (cell.alpha > 0 && !cell.fading && now - cell.lastTouched > 500) {
      cell.fading = true;
    }

    if (cell.fading) {
      cell.alpha -= 0.02;
      if (cell.alpha <= 0) {
        cell.alpha = 0;
        cell.fading = false;
      }
    }

    if (cell.alpha > 0) {
      const centerX = cell.x + squareSize / 2;
      const centerY = cell.y + squareSize / 2;
      if (safeZoneRect && isPointInRect(centerX, centerY, safeZoneRect)) {
        continue;
      }

      const drawAlpha = cell.alpha;

      const gradient = ctx.createRadialGradient(
        centerX,
        centerY,
        5,
        centerX,
        centerY,
        squareSize
      );
      gradient.addColorStop(0, `rgba(168, 85, 247, ${drawAlpha})`);
      gradient.addColorStop(1, `rgba(168, 85, 247, 0)`);

      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(cell.x + 0.5, cell.y + 0.5, squareSize - 1, squareSize - 1);
    }
  }

  requestAnimationFrame(drawGrid);
}

initGrid();
drawGrid();
