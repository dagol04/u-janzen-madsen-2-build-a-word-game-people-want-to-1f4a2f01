// main.js — Letterforge bootstrap: build the game, render it, wire the buttons.
// The game starts on its how-to-play card; the first round begins when the
// player closes it.
import { Letterforge } from "./game.js";
import { render } from "./render.js";
import { attachBoardInput, attachKeyboard } from "./input.js";
import { sound } from "./sound.js";

const game = new Letterforge();

function need(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el;
}

const el = {
  score: need("score"),
  round: need("round"),
  attempts: need("attempts"),
  commission: need("commission"),
  commissionText: need("commission-text"),
  board: need("board"),
  currentWord: need("current-word"),
  message: need("message"),
  history: need("history"),
  historyEmpty: need("history-empty"),
  overlayRound: need("overlay-round"),
  roundTitle: need("round-title"),
  roundSummary: need("round-summary"),
  roundDetail: need("round-detail"),
  overlayEnd: need("overlay-end"),
  finalScore: need("final-score"),
  finalRank: need("final-rank"),
  finalDetail: need("final-detail"),
  finalHistory: need("final-history"),
};
const board = el.board;

function draw() {
  render(game, el);
}

function shakeBoard() {
  board.classList.remove("shake");
  // Re-adding the class in the next frame restarts the animation.
  requestAnimationFrame(() => board.classList.add("shake"));
  window.setTimeout(() => board.classList.remove("shake"), 400);
}

function forgeWord() {
  const result = game.submitWord();
  if (!result.ok) {
    if (result.message) {
      sound.error();
      shakeBoard();
    }
    draw();
    return;
  }
  sound.forge(result.met);
  if (result.quenched > 0) sound.quench();
  if (result.roundOver) sound.round();
  draw();
}

const howto = need("overlay-howto");
const closeHowto = need("btn-close-howto");
const showHowto = need("btn-howto");
const forgeButton = need("btn-forge");
const clearButton = need("btn-clear");
const nextRoundButton = need("btn-next-round");
const againButton = need("btn-again");

forgeButton.addEventListener("click", forgeWord);
clearButton.addEventListener("click", () => {
  game.clearPath();
  draw();
});
closeHowto.addEventListener("click", () => {
  howto.hidden = true;
  game.begin();
  draw();
});
showHowto.addEventListener("click", () => {
  howto.hidden = false;
});
nextRoundButton.addEventListener("click", () => {
  game.nextRound();
  sound.round();
  draw();
});
againButton.addEventListener("click", () => {
  game.newGame();
  game.begin();
  draw();
});

attachBoardInput(board, game, { onChange: draw, onTile: () => sound.tile() });
attachKeyboard(game, { onChange: draw, onTile: () => undefined });

// The how-to card greets the player; the forge waits behind it.
howto.hidden = false;
draw();
