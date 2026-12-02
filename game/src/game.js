// game.js — Letterforge's state machine: board, rounds, scoring, commissions.
// Everything the player does goes through here; the DOM layer only renders
// this state and forwards input. No DOM access in this file at all.
import { WORDS, MIN_WORD_LEN, MAX_WORD_LEN } from "./words.js";
import { drawBoardLetter, letterPoints } from "./letters.js";
import { QUENCH_BONUS, heatAfterUse, heatMultiplier, quenches } from "./heat.js";
import { commissionForRound, meetsCommission } from "./commissions.js";

export const BOARD_SIZE = 4;
export const TILE_COUNT = BOARD_SIZE * BOARD_SIZE;
export const TOTAL_ROUNDS = 8;
export const WORDS_PER_ROUND = 3;
export const FRESH_TILES_PER_ROUND = 4;
export const MIN_VOWELS_ON_BOARD = 5;

// Rank cutoffs, tuned for a game of 24 forged words: a plain 4-letter word
// through cool tiles scores around 4–8, heat and commissions lift the best
// rounds far above that.
const RANKS = [
  [340, { name: "Legend of the Forge", line: "The anvil sings your name. A legendary smith." }],
  [220, { name: "Master Smith", line: "Clean strikes, hot letters, commissions met. Masterful." }],
  [120, { name: "Journeyman Smith", line: "Solid work — the forge is warming to you." }],
  [0, { name: "Apprentice", line: "Every master starts at the anvil. Forge again." }],
];

export class Letterforge {
  constructor(random = Math.random) {
    this._random = random;
    this.tiles = [];
    this.phase = "howto";
    this.round = 1;
    this.score = 0;
    this.attemptsLeft = WORDS_PER_ROUND;
    this.commission = { length: 4, letter: "A", text: "" };
    this.commissionMet = false;
    this.path = [];
    this.history = [];
    this.roundScore = 0;
    this.roundWords = 0;
    this.message = "";
    this.messageKind = "info";
    this.lastRoundSummary = "";
    this.lastRoundDetail = "";
    this.newGame();
  }

  newGame() {
    this.score = 0;
    this.round = 1;
    this.history = [];
    this.tiles = this.buildBoard();
    this.phase = "howto";
    this.commission = commissionForRound(1, this.tiles.map((t) => t.letter), this._random);
    this.setMessage("Read the rules, then start forging.", "info");
  }

  /** Leave the how-to screen and start round 1. */
  begin() {
    if (this.phase !== "howto") return;
    this.startRound();
  }

  /** A fresh 4x4 board, guaranteed at least five vowels so words are findable. */
  buildBoard() {
    const tiles = [];
    let vowels = 0;
    for (let i = 0; i < TILE_COUNT; i++) {
      const letter = drawBoardLetter(this._random, vowels, TILE_COUNT - i, MIN_VOWELS_ON_BOARD);
      if ("AEIOU".includes(letter)) vowels++;
      tiles.push({ letter, heat: 0, fresh: false });
    }
    return tiles;
  }

  /** Begin a round: fresh letters drop in, a new commission is dealt. */
  startRound() {
    if (this.round > 1) this.refreshTiles(FRESH_TILES_PER_ROUND);
    this.commission = commissionForRound(this.round, this.tiles.map((t) => t.letter), this._random);
    this.commissionMet = false;
    this.attemptsLeft = WORDS_PER_ROUND;
    this.roundScore = 0;
    this.roundWords = 0;
    this.path = [];
    this.phase = "play";
    this.setMessage(`Round ${this.round} — ${this.commission.text}.`, "info");
  }

  /** Swap a few random tiles for fresh letters (heat resets with them). */
  refreshTiles(count) {
    const indices = [...this.tiles.keys()];
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(this._random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    let vowels = this.tiles.filter((t) => "AEIOU".includes(t.letter)).length;
    for (const idx of indices.slice(0, count)) {
      const old = this.tiles[idx];
      if ("AEIOU".includes(old.letter)) vowels--;
      const letter = drawBoardLetter(this._random, vowels, count, 0);
      if ("AEIOU".includes(letter)) vowels++;
      this.tiles[idx] = { letter, heat: 0, fresh: true };
    }
  }

  /** The eight neighbours of a tile (up, down, sideways, diagonal). */
  neighbours(index) {
    const row = Math.floor(index / BOARD_SIZE);
    const col = index % BOARD_SIZE;
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) out.push(r * BOARD_SIZE + c);
      }
    }
    return out;
  }

  canAddTile(index) {
    if (this.phase !== "play") return false;
    if (this.path.includes(index)) return false;
    if (this.path.length === 0) return true;
    return this.neighbours(this.path[this.path.length - 1]).includes(index);
  }

  addTile(index) {
    if (!this.canAddTile(index)) return false;
    this.path.push(index);
    return true;
  }

  undoTile() {
    this.path.pop();
  }

  clearPath() {
    this.path = [];
  }

  currentWord() {
    return this.path.map((i) => this.tiles[i].letter).join("");
  }

  /** Points the traced word would score right now, before any doubling. */
  previewPoints() {
    let total = 0;
    for (const i of this.path) {
      const tile = this.tiles[i];
      total += letterPoints(tile.letter) * heatMultiplier(tile.heat);
      if (quenches(tile.heat)) total += QUENCH_BONUS;
    }
    return total;
  }

  submitWord() {
    const word = this.currentWord();
    if (this.phase !== "play") {
      return { ok: false, message: "", kind: "info" };
    }
    if (word.length < MIN_WORD_LEN) {
      return { ok: false, message: `“${word || "…"}” is too short — words need at least ${MIN_WORD_LEN} letters.`, kind: "bad" };
    }
    if (word.length > MAX_WORD_LEN) {
      return { ok: false, message: `“${word}” is longer than the forge allows.`, kind: "bad" };
    }
    if (!WORDS.has(word.toLowerCase())) {
      return { ok: false, message: `“${word}” is not in the wordbook — try another.`, kind: "bad" };
    }
    if (this.history.some((entry) => entry.word === word)) {
      return { ok: false, message: `“${word}” is already forged — find a new word.`, kind: "bad" };
    }

    const met = meetsCommission(word, this.commission);
    let points = this.previewPoints();
    let quenched = 0;
    for (const i of this.path) {
      const tile = this.tiles[i];
      if (quenches(tile.heat)) quenched++;
      tile.heat = heatAfterUse(tile.heat);
      tile.fresh = false;
    }
    if (met) {
      points *= 2;
      this.commissionMet = true;
    }
    this.score += points;
    this.roundScore += points;
    this.roundWords++;
    this.attemptsLeft--;
    this.history.unshift({ word, points, met, round: this.round });

    const roundOver = this.attemptsLeft <= 0;
    const message = met
      ? `Commission met! “${word}” scores ${points} (doubled).`
      : `“${word}” forged for ${points}.`;
    this.setMessage(message, met ? "good" : "info");
    this.clearPath();

    if (roundOver) this.endRound();
    return {
      ok: true,
      message,
      kind: met ? "good" : "info",
      word,
      points,
      met,
      quenched,
      roundOver,
      gameOver: this.phase === "over",
    };
  }

  endRound() {
    this.lastRoundSummary = `Round ${this.round}: ${this.roundScore} points from ${this.roundWords} word${this.roundWords === 1 ? "" : "s"}.`;
    this.lastRoundDetail = this.commissionMet
      ? `Commission met — “${this.commission.text}”. Total so far: ${this.score}.`
      : `Commission missed — it asked for ${this.commission.text.toLowerCase()}. Total so far: ${this.score}.`;
    if (this.round >= TOTAL_ROUNDS) {
      this.phase = "over";
    } else {
      this.phase = "roundEnd";
    }
  }

  nextRound() {
    if (this.phase !== "roundEnd") return;
    this.round++;
    this.startRound();
  }

  bestWord() {
    if (this.history.length === 0) return null;
    return this.history.reduce((best, w) => (w.points > best.points ? w : best), this.history[0]);
  }

  rank() {
    for (const [cutoff, rank] of RANKS) {
      if (this.score >= cutoff) return rank;
    }
    return RANKS[RANKS.length - 1][1];
  }

  setMessage(message, kind) {
    this.message = message;
    this.messageKind = kind;
  }
}
