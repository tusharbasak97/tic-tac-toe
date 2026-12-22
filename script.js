const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");
const resetButton = document.getElementById("resetBtn");
const loader = document.getElementById("loader");

let board = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let gameIsActive = true;
let computerMoveTimeout = null;

// All possible winning combinations
const winPatterns = [
  [0, 1, 2], //rows
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6], // columns
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8], // diagonals
  [2, 4, 6],
];

function checkWin() {
  return winPatterns.some(([a, b, c]) => {
    return board[a] && board[a] === board[b] && board[b] === board[c];
  });
}

function checkDraw() {
  return board.every((cell) => cell !== "");
}

function updatePlayerPosition(index) {
  board[index] = currentPlayer;
}

function showMove(cell, index) {
  cell.textContent = board[index];
}

function playTurn(cell, index) {
  updatePlayerPosition(index);
  showMove(cell, index);
}

function showStatusMessage(message) {
  statusText.textContent = message;
}

function switchPlayer() {
  if (currentPlayer === "X") {
    currentPlayer = "O";
  } else {
    currentPlayer = "X";
  }
  showStatusMessage(`It's ${currentPlayer}'s turn`);
}

function endGame(message) {
  gameIsActive = false;
  showStatusMessage(message);
}

function checkGameResult() {
  if (checkWin()) {
    endGame(`Player ${currentPlayer} wins!`);
  } else if (checkDraw()) {
    endGame("It's a draw!");
  } else {
    switchPlayer();
  }
}

function isMoveAllowed(index) {
  return board[index] === "" && gameIsActive;
}

function onCellClick(event) {
  if (currentPlayer !== "X" || !gameIsActive) {
    return;
  }
  const index = parseInt(event.target.getAttribute("data-index"));
  if (!isMoveAllowed(index)) return;
  playTurn(event.target, index);
  checkGameResult();

  if (gameIsActive) {
    showLoader(true);
    computerMoveTimeout = setTimeout(computerMove, 900);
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

    if (player === "O") {
      const result = minimax(newBoard, "X", depth + 1);
      move.score = result.score;
    } else {
      const result = minimax(newBoard, "O", depth + 1);
      move.score = result.score;
    }

    newBoard[availableSpots[i]] = "";
    moves.push(move);
  }

  let bestMove;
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
    return;
  }

  const cellElement = document.querySelector(`[data-index='${bestMove}']`);
  playTurn(cellElement, bestMove);
  checkGameResult();
  showLoader(false);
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

  board = ["", "", "", "", "", "", "", "", ""];
  currentPlayer = "X";
  gameIsActive = true;

  cells.forEach((cell) => {
    cell.textContent = "";
  });

  showStatusMessage(`It's ${currentPlayer}'s turn`);
}

function setupEventListeners() {
  cells.forEach((cell) => {
    cell.addEventListener("click", onCellClick);
  });
  resetButton.addEventListener("click", resetGame);
}

function startGame() {
  setupEventListeners();
  showStatusMessage(`It's ${currentPlayer}'s turn`);
  // Update copyright year automatically
  document.getElementById('currentYear').textContent = new Date().getFullYear();
}

startGame();
