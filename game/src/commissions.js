// commissions.js — the job each round asks for.
// A commission names a word length and a letter the word must contain. Forge a
// word that fits and the whole word scores double. Later rounds ask for longer
// words, so the board has to stretch further as the game goes on.
const COMMISSION_LENGTHS = [4, 4, 5, 5, 6, 6, 7, 7];

/** Pick a letter for the commission from the letters actually on the board. */
function pickCommissionLetter(boardLetters, random) {
  // Prefer a mid-frequency consonant — common enough to find, rare enough to
  // make the player hunt. Fall back to whatever the board holds.
  const preferred = boardLetters.filter((l) => "BCDFGHLMNPRST".includes(l));
  const pool = preferred.length > 0 ? preferred : boardLetters;
  return pool[Math.floor(random() * pool.length)];
}

/** The commission for a round (1-based): { length, letter, text }. */
export function commissionForRound(round, boardLetters, random) {
  const length = COMMISSION_LENGTHS[Math.max(0, Math.min(COMMISSION_LENGTHS.length - 1, round - 1))];
  const letter = pickCommissionLetter(boardLetters, random);
  return {
    length,
    letter,
    text: `Forge a ${length}-letter word containing ${letter}`,
  };
}

/** True when a forged word meets the commission: exact length, contains the letter. */
export function meetsCommission(word, commission) {
  return word.length === commission.length && word.includes(commission.letter);
}
