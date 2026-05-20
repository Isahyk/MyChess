const boardElement = document.querySelector("#board");
const statusElement = document.querySelector("#status");
const resetButton = document.querySelector("#resetButton");
const whiteCapturedElement = document.querySelector("#whiteCaptured");
const blackCapturedElement = document.querySelector("#blackCaptured");

const pieceIcons = {
  white: {
    king: "♔",
    queen: "♕",
    rook: "♖",
    bishop: "♗",
    knight: "♘",
    pawn: "♙"
  },
  black: {
    king: "♚",
    queen: "♛",
    rook: "♜",
    bishop: "♝",
    knight: "♞",
    pawn: "♟"
  }
};

let board;
let selectedSquare = null;
let legalMoves = [];
let currentTurn = "white";
let capturedByWhite = [];
let capturedByBlack = [];
let gameOver = false;

function createInitialBoard() {
  return [
    [
      { type: "rook", color: "black" },
      { type: "knight", color: "black" },
      { type: "bishop", color: "black" },
      { type: "queen", color: "black" },
      { type: "king", color: "black" },
      { type: "bishop", color: "black" },
      { type: "knight", color: "black" },
      { type: "rook", color: "black" }
    ],
    Array.from({ length: 8 }, () => ({ type: "pawn", color: "black" })),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill(null),
    Array.from({ length: 8 }, () => ({ type: "pawn", color: "white" })),
    [
      { type: "rook", color: "white" },
      { type: "knight", color: "white" },
      { type: "bishop", color: "white" },
      { type: "queen", color: "white" },
      { type: "king", color: "white" },
      { type: "bishop", color: "white" },
      { type: "knight", color: "white" },
      { type: "rook", color: "white" }
    ]
  ];
}

function resetGame() {
  board = createInitialBoard();
  selectedSquare = null;
  legalMoves = [];
  currentTurn = "white";
  capturedByWhite = [];
  capturedByBlack = [];
  gameOver = false;
  updateStatus("White to move");
  renderBoard();
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = document.createElement("button");
      const piece = board[row][col];
      const isLight = (row + col) % 2 === 0;
      const isSelected = selectedSquare?.row === row && selectedSquare?.col === col;
      const move = legalMoves.find((item) => item.row === row && item.col === col);

      square.className = `square ${isLight ? "light" : "dark"}`;
      square.dataset.row = row;
      square.dataset.col = col;
      square.setAttribute("aria-label", getSquareLabel(row, col, piece));

      if (isSelected) square.classList.add("selected");
      if (move) square.classList.add(move.capture ? "capture" : "legal");

      if (piece) {
        const pieceElement = document.createElement("span");
        pieceElement.className = `piece ${piece.color}`;
        pieceElement.textContent = pieceIcons[piece.color][piece.type];
        square.append(pieceElement);
      }

      square.addEventListener("click", () => handleSquareClick(row, col));
      boardElement.append(square);
    }
  }

  whiteCapturedElement.textContent = capturedByWhite.map((piece) => pieceIcons[piece.color][piece.type]).join(" ");
  blackCapturedElement.textContent = capturedByBlack.map((piece) => pieceIcons[piece.color][piece.type]).join(" ");
}

function getSquareLabel(row, col, piece) {
  const file = String.fromCharCode(97 + col);
  const rank = 8 - row;
  const pieceText = piece ? `${piece.color} ${piece.type}` : "empty";
  return `${file}${rank}, ${pieceText}`;
}

function handleSquareClick(row, col) {
  if (gameOver) return;

  const clickedPiece = board[row][col];
  const chosenMove = legalMoves.find((move) => move.row === row && move.col === col);

  if (selectedSquare && chosenMove) {
    movePiece(selectedSquare, chosenMove);
    return;
  }

  if (clickedPiece?.color === currentTurn) {
    selectedSquare = { row, col };
    legalMoves = getLegalMoves(row, col);
    renderBoard();
    return;
  }

  selectedSquare = null;
  legalMoves = [];
  renderBoard();
}

function movePiece(from, to) {
  const movingPiece = board[from.row][from.col];
  const capturedPiece = board[to.row][to.col];

  if (capturedPiece) {
    if (movingPiece.color === "white") capturedByWhite.push(capturedPiece);
    else capturedByBlack.push(capturedPiece);

    if (capturedPiece.type === "king") {
      board[to.row][to.col] = movingPiece;
      board[from.row][from.col] = null;
      endGame(`${capitalize(movingPiece.color)} wins by capturing the king`);
      return;
    }
  }

  board[to.row][to.col] = promotePawnIfNeeded(movingPiece, to.row);
  board[from.row][from.col] = null;
  currentTurn = currentTurn === "white" ? "black" : "white";
  selectedSquare = null;
  legalMoves = [];
  updateStatus(`${capitalize(currentTurn)} to move`);
  renderBoard();
}

function promotePawnIfNeeded(piece, row) {
  if (piece.type === "pawn" && (row === 0 || row === 7)) {
    return { type: "queen", color: piece.color };
  }

  return piece;
}

function endGame(message) {
  gameOver = true;
  selectedSquare = null;
  legalMoves = [];
  updateStatus(message);
  renderBoard();
}

function getLegalMoves(row, col) {
  const piece = board[row][col];
  if (!piece) return [];

  if (piece.type === "pawn") return getPawnMoves(row, col, piece.color);
  if (piece.type === "knight") return getKnightMoves(row, col, piece.color);
  if (piece.type === "bishop") return getSlidingMoves(row, col, piece.color, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  if (piece.type === "rook") return getSlidingMoves(row, col, piece.color, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
  if (piece.type === "queen") return getSlidingMoves(row, col, piece.color, [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
  if (piece.type === "king") return getKingMoves(row, col, piece.color);

  return [];
}

function getPawnMoves(row, col, color) {
  const moves = [];
  const direction = color === "white" ? -1 : 1;
  const startRow = color === "white" ? 6 : 1;
  const oneStep = row + direction;
  const twoSteps = row + direction * 2;

  if (isInsideBoard(oneStep, col) && !board[oneStep][col]) {
    moves.push({ row: oneStep, col, capture: false });

    if (row === startRow && !board[twoSteps][col]) {
      moves.push({ row: twoSteps, col, capture: false });
    }
  }

  for (const colOffset of [-1, 1]) {
    const targetRow = row + direction;
    const targetCol = col + colOffset;
    const target = board[targetRow]?.[targetCol];

    if (target && target.color !== color) {
      moves.push({ row: targetRow, col: targetCol, capture: true });
    }
  }

  return moves;
}

function getKnightMoves(row, col, color) {
  const offsets = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
  return offsets
    .map(([rowOffset, colOffset]) => ({ row: row + rowOffset, col: col + colOffset }))
    .filter((move) => isValidDestination(move.row, move.col, color))
    .map((move) => ({ ...move, capture: Boolean(board[move.row][move.col]) }));
}

function getKingMoves(row, col, color) {
  const moves = [];

  for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
    for (let colOffset = -1; colOffset <= 1; colOffset++) {
      if (rowOffset === 0 && colOffset === 0) continue;

      const targetRow = row + rowOffset;
      const targetCol = col + colOffset;

      if (isValidDestination(targetRow, targetCol, color)) {
        moves.push({
          row: targetRow,
          col: targetCol,
          capture: Boolean(board[targetRow][targetCol])
        });
      }
    }
  }

  return moves;
}

function getSlidingMoves(row, col, color, directions) {
  const moves = [];

  for (const [rowDirection, colDirection] of directions) {
    let targetRow = row + rowDirection;
    let targetCol = col + colDirection;

    while (isInsideBoard(targetRow, targetCol)) {
      const target = board[targetRow][targetCol];

      if (!target) {
        moves.push({ row: targetRow, col: targetCol, capture: false });
      } else {
        if (target.color !== color) {
          moves.push({ row: targetRow, col: targetCol, capture: true });
        }
        break;
      }

      targetRow += rowDirection;
      targetCol += colDirection;
    }
  }

  return moves;
}

function isValidDestination(row, col, color) {
  if (!isInsideBoard(row, col)) return false;
  return !board[row][col] || board[row][col].color !== color;
}

function isInsideBoard(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function updateStatus(message) {
  statusElement.textContent = message;
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

resetButton.addEventListener("click", resetGame);
resetGame();
