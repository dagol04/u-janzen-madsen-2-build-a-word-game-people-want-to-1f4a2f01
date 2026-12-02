// render.js — turns Letterforge state into DOM. It never changes the game;
// it only reads it. Called after every action, and it rebuilds the small
// panels from scratch each time (the board tiles are updated in place so a
// drag-trace never loses the tile under the pointer).
import { letterPoints } from "./letters.js";
import { heatName } from "./heat.js";
import { TOTAL_ROUNDS } from "./game.js";

function tileElement(index) {
  const tile = document.createElement("div");
  tile.className = "tile";
  tile.dataset.index = String(index);
  tile.setAttribute("role", "gridcell");
  const letter = document.createElement("span");
  letter.className = "tile-letter";
  const points = document.createElement("small");
  points.className = "tile-points";
  const pips = document.createElement("span");
  pips.className = "heat-pips";
  pips.innerHTML = "<i></i><i></i><i></i>";
  tile.append(letter, points, pips);
  return tile;
}

function historyItem(entry) {
  const li = document.createElement("li");
  const word = document.createElement("b");
  word.textContent = entry.word;
  li.append(word, " — ");
  const pts = document.createElement("span");
  pts.className = "pts";
  pts.textContent = `${entry.points} pts`;
  li.append(pts);
  if (entry.met) {
    const star = document.createElement("span");
    star.className = "met";
    star.textContent = " ★ commission";
    li.append(star);
  }
  const round = document.createElement("span");
  round.className = "muted";
  round.textContent = ` (round ${entry.round})`;
  li.append(round);
  return li;
}

export function render(game, el) {
  el.score.textContent = String(game.score);
  el.round.textContent = `${Math.min(game.round, TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}`;
  el.attempts.textContent = String(game.attemptsLeft);

  el.commissionText.textContent = game.commission.text;
  el.commission.classList.toggle("done", game.commissionMet);

  // Board: build once, then update each tile in place.
  if (el.board.children.length !== game.tiles.length) {
    el.board.replaceChildren();
    for (let i = 0; i < game.tiles.length; i++) el.board.append(tileElement(i));
  }
  const selected = new Set(game.path);
  for (let i = 0; i < game.tiles.length; i++) {
    const tile = game.tiles[i];
    const node = el.board.children[i];
    node.querySelector(".tile-letter").textContent = tile.letter;
    node.querySelector(".tile-points").textContent = `${letterPoints(tile.letter)} pt`;
    node.classList.toggle("selected", selected.has(i));
    node.classList.toggle("heat-1", tile.heat === 1);
    node.classList.toggle("heat-2", tile.heat === 2);
    node.classList.toggle("heat-3", tile.heat >= 3);
    node.classList.toggle("fresh", tile.fresh);
    node.title = `${tile.letter} — ${heatName(tile.heat)}`;
    tile.fresh = false;
  }

  // Current traced word, with its live point preview.
  const word = game.currentWord();
  el.currentWord.replaceChildren();
  if (word.length === 0) {
    const hint = document.createElement("span");
    hint.className = "placeholder";
    hint.textContent = "Trace letters on the board…";
    el.currentWord.append(hint);
  } else {
    el.currentWord.append(document.createTextNode(word));
    const pts = document.createElement("span");
    pts.className = "pts";
    const preview = game.previewPoints();
    const met = game.commission.text !== "" && word.length === game.commission.length && word.includes(game.commission.letter);
    pts.textContent = `· ${met ? preview * 2 : preview} pts${met ? " ★" : ""}`;
    el.currentWord.append(pts);
  }

  el.message.textContent = game.message;
  el.message.className = `message ${game.messageKind}`;

  el.history.replaceChildren();
  for (const entry of game.history) el.history.append(historyItem(entry));
  el.historyEmpty.hidden = game.history.length > 0;

  // Round-end and game-over cards.
  if (game.phase === "roundEnd") {
    el.roundTitle.textContent = `Round ${game.round} complete`;
    el.roundSummary.textContent = game.lastRoundSummary;
    el.roundDetail.textContent = game.lastRoundDetail;
    el.overlayRound.hidden = false;
  } else {
    el.overlayRound.hidden = true;
  }

  if (game.phase === "over") {
    const rank = game.rank();
    const best = game.bestWord();
    el.finalScore.textContent = String(game.score);
    el.finalRank.textContent = rank.name;
    el.finalDetail.textContent =
      `${rank.line} Best word: ${best ? `“${best.word}” for ${best.points} points` : "none forged"}. ` +
      `${game.history.length} words forged across ${TOTAL_ROUNDS} rounds.`;
    el.finalHistory.replaceChildren();
    for (const entry of game.history) el.finalHistory.append(historyItem(entry));
    el.overlayEnd.hidden = false;
  } else {
    el.overlayEnd.hidden = true;
  }
}
