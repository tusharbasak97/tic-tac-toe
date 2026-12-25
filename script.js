const cells = document.querySelectorAll(".cell");
const boardWrap = document.getElementById("boardWrap");
const statusText = document.getElementById("status");
const resetButton = document.getElementById("resetBtn");
const loader = document.getElementById("loader");
const winLineSvg = document.getElementById("winLine");
const winLineGlow = document.getElementById("winLineGlow");
const winLineCore = document.getElementById("winLineCore");

let board = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let gameIsActive = true;
let computerMoveTimeout = null;

// All possible winning combinations
const winPatterns = [
  [0, 1, 2], // rows
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6], // columns
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8], // diagonals
  [2, 4, 6],
];

// Centers inside the 300x300 viewBox aligned to padded 3x3 grid
const CELL_CENTERS = [
  [54, 54],
  [150, 54],
  [246, 54],
  [54, 150],
  [150, 150],
  [246, 150],
  [54, 246],
  [150, 246],
  [246, 246],
];

const SVG_NS = "http://www.w3.org/2000/svg";

function createPieceSvg(mark) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("piece", mark === "X" ? "piece-x" : "piece-o");

  if (mark === "X") {
    const line1 = document.createElementNS(SVG_NS, "line");
    line1.setAttribute("x1", "18");
    line1.setAttribute("y1", "18");
    line1.setAttribute("x2", "82");
    line1.setAttribute("y2", "82");
    const line2 = document.createElementNS(SVG_NS, "line");
    line2.setAttribute("x1", "82");
    line2.setAttribute("y1", "18");
    line2.setAttribute("x2", "18");
    line2.setAttribute("y2", "82");
    svg.append(line1, line2);
  } else {
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", "50");
    circle.setAttribute("cy", "50");
    circle.setAttribute("r", "36");
    svg.append(circle);
  }
  return svg;
}

function checkDraw() {
  return board.every((cell) => cell !== "");
}

function updatePlayerPosition(index) {
  board[index] = currentPlayer;
}

function showMove(cell, index) {
  const mark = board[index];
  cell.replaceChildren();
  if (mark) {
    cell.append(createPieceSvg(mark));
    cell.setAttribute("data-mark", mark);
    cell.setAttribute("aria-label", `Cell ${index + 1}, ${mark}`);
    cell.disabled = true;
  } else {
    cell.removeAttribute("data-mark");
    cell.setAttribute("aria-label", `Cell ${index + 1}, empty`);
    cell.disabled = false;
  }
}

function setBoardInteractive(interactive) {
  cells.forEach((cell, idx) => {
    cell.disabled = !interactive || board[idx] !== "";
  });
}

function drawWinLine(pattern, winner) {
  if (!winLineSvg || !winLineGlow || !winLineCore) return;
  const [x1, y1] = CELL_CENTERS[pattern[0]];
  const [x2, y2] = CELL_CENTERS[pattern[2]];
  [winLineGlow, winLineCore].forEach((line) => {
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
  });
  winLineSvg.setAttribute("data-winner", winner);
  winLineSvg.classList.remove("hidden");
}

function clearWinLine() {
  if (!winLineSvg) return;
  winLineSvg.classList.add("hidden");
  winLineSvg.removeAttribute("data-winner");
}

function highlightWinningCells(pattern) {
  pattern.forEach((idx) => {
    cells[idx]?.classList.add("is-win");
  });
}

function findWinningPattern() {
  return winPatterns.find(([a, b, c]) => {
    return board[a] && board[a] === board[b] && board[b] === board[c];
  });
}

function playTurn(cell, index) {
  updatePlayerPosition(index);
  showMove(cell, index);
}

function showStatusMessage(message, tone = currentPlayer) {
  statusText.textContent = message;
  statusText.setAttribute("data-tone", tone);
}

function switchPlayer() {
  currentPlayer = currentPlayer === "X" ? "O" : "X";
  showStatusMessage(`It's ${currentPlayer}'s turn`, currentPlayer);
}

function endGame(message, tone) {
  gameIsActive = false;
  setBoardInteractive(false);
  showStatusMessage(message, tone);
}

function checkGameResult() {
  const winningPattern = findWinningPattern();
  if (winningPattern) {
    highlightWinningCells(winningPattern);
    drawWinLine(winningPattern, currentPlayer);
    endGame(`Player ${currentPlayer} wins!`, currentPlayer);
  } else if (checkDraw()) {
    endGame("It's a draw!", "draw");
  } else {
    switchPlayer();
  }
}

function isMoveAllowed(index) {
  return Number.isInteger(index) && index >= 0 && index < 9 && board[index] === "" && gameIsActive;
}

function onCellClick(event) {
  if (currentPlayer !== "X" || !gameIsActive) {
    return;
  }
  const cell = event.currentTarget;
  const index = parseInt(cell.getAttribute("data-index"), 10);
  if (!isMoveAllowed(index)) return;
  playTurn(cell, index);
  checkGameResult();

  if (gameIsActive) {
    setBoardInteractive(false);
    showLoader(true);
    computerMoveTimeout = setTimeout(computerMove, 650);
  }
}

function minimax(boardState, player, depth = 0) {
  const newBoard = [...boardState];
  const availableSpots = newBoard
    .map((cell, index) => (cell === "" ? index : null))
    .filter((val) => val !== null);

  if (checkWinPlayer(newBoard, "X")) {
    return { score: depth - 10 };
  } else if (checkWinPlayer(newBoard, "O")) {
    return { score: 10 - depth };
  } else if (availableSpots.length === 0) {
    return { score: 0 };
  }

  const moves = [];
  for (let i = 0; i < availableSpots.length; i++) {
    const move = {};
    move.index = availableSpots[i];
    newBoard[availableSpots[i]] = player;

    const result = minimax(newBoard, player === "O" ? "X" : "O", depth + 1);
    move.score = result.score;

    newBoard[availableSpots[i]] = "";
    moves.push(move);
  }

  let bestMove = 0;
  if (player === "O") {
    let bestScore = -10000;
    for (let i = 0; i < moves.length; i++) {
      if (moves[i].score > bestScore) {
        bestScore = moves[i].score;
        bestMove = i;
      }
    }
  } else {
    let bestScore = 10000;
    for (let i = 0; i < moves.length; i++) {
      if (moves[i].score < bestScore) {
        bestScore = moves[i].score;
        bestMove = i;
      }
    }
  }
  return moves[bestMove];
}

function checkWinPlayer(currentBoard, player) {
  return winPatterns.some(([a, b, c]) => {
    return (
      currentBoard[a] === player &&
      currentBoard[b] === player &&
      currentBoard[c] === player
    );
  });
}

function findBestMove() {
  return minimax(board, "O").index;
}

function computerMove() {
  computerMoveTimeout = null;
  if (!gameIsActive) return;
  const bestMove = findBestMove();
  if (bestMove === undefined) {
    showLoader(false);
    setBoardInteractive(true);
    return;
  }

  const cellElement = document.querySelector(`[data-index='${bestMove}']`);
  if (!cellElement) {
    showLoader(false);
    setBoardInteractive(true);
    return;
  }
  playTurn(cellElement, bestMove);
  checkGameResult();
  showLoader(false);
  if (gameIsActive) {
    setBoardInteractive(true);
  }
}

function showLoader(show) {
  if (show) {
    loader.classList.remove("hidden");
    statusText.classList.add("hidden");
  } else {
    loader.classList.add("hidden");
    statusText.classList.remove("hidden");
  }
}

function resetGame() {
  if (computerMoveTimeout) {
    clearTimeout(computerMoveTimeout);
    computerMoveTimeout = null;
  }
  showLoader(false);
  clearWinLine();

  board = ["", "", "", "", "", "", "", "", ""];
  currentPlayer = "X";
  gameIsActive = true;

  cells.forEach((cell, idx) => {
    cell.replaceChildren();
    cell.removeAttribute("data-mark");
    cell.classList.remove("is-win");
    cell.setAttribute("aria-label", `Cell ${idx + 1}, empty`);
    cell.disabled = false;
  });

  showStatusMessage(`It's ${currentPlayer}'s turn`, currentPlayer);
}

function setupTilt() {
  if (!boardWrap) return;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  const MAX_TILT = 7;

  window.addEventListener("pointermove", (e) => {
    const rect = boardWrap.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width * 0.9)));
    const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height * 0.9)));

    const tiltX = (5 - dy * MAX_TILT).toFixed(2);
    const tiltY = (dx * MAX_TILT).toFixed(2);
    boardWrap.style.setProperty("--tilt-x", `${tiltX}deg`);
    boardWrap.style.setProperty("--tilt-y", `${tiltY}deg`);

    const px = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const py = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    boardWrap.style.setProperty("--spot-x", `${px.toFixed(1)}%`);
    boardWrap.style.setProperty("--spot-y", `${py.toFixed(1)}%`);
  });

  document.addEventListener("pointerleave", () => {
    boardWrap.style.setProperty("--tilt-x", "7deg");
    boardWrap.style.setProperty("--tilt-y", "0deg");
    boardWrap.style.setProperty("--spot-x", "50%");
    boardWrap.style.setProperty("--spot-y", "18%");
  });
}

function setupEventListeners() {
  cells.forEach((cell) => {
    cell.addEventListener("click", onCellClick);
  });
  resetButton.addEventListener("click", resetGame);
}

function startGame() {
  setupEventListeners();
  setupTilt();
  showStatusMessage(`It's ${currentPlayer}'s turn`, currentPlayer);
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

startGame();
