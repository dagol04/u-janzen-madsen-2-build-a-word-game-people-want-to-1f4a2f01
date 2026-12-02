// letters.js — how the board is stocked and what each letter is worth.
// Points follow the familiar shape of letter games (rare letters pay more),
// but the weights are tuned for a 4x4 board: plenty of vowels so a word is
// almost always findable, and a sprinkle of rare letters to chase.
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// Weighted bag to draw board letters from. Vowels are heavy on purpose: a
// board with no vowel in it is a dead board, and a dead board is no fun.
const LETTER_BAG = [
  ["E", 12], ["A", 9], ["I", 9], ["O", 8], ["N", 6], ["R", 6], ["T", 6],
  ["L", 4], ["S", 4], ["U", 4], ["D", 4], ["G", 3], ["B", 2], ["C", 2],
  ["M", 2], ["P", 2], ["F", 2], ["H", 2], ["V", 2], ["W", 2], ["Y", 2],
  ["K", 1], ["J", 1], ["X", 1], ["Q", 1], ["Z", 1],
];

const VOWELS = ["A", "E", "I", "O", "U"];

function drawFromBag(random) {
  let total = 0;
  for (const [, weight] of LETTER_BAG) total += weight;
  let roll = random() * total;
  for (const [letter, weight] of LETTER_BAG) {
    roll -= weight;
    if (roll <= 0) return letter;
  }
  return "E";
}

/** Draw one board letter, forcing at least `minVowels` vowels across the board. */
export function drawBoardLetter(random, vowelsSoFar, tilesLeft, minVowels) {
  // If the remaining slots must all be vowels to hit the minimum, draw one.
  if (vowelsSoFar + tilesLeft <= minVowels) {
    return VOWELS[Math.floor(random() * VOWELS.length)];
  }
  return drawFromBag(random);
}

export function letterPoints(letter) {
  return LETTER_POINTS[letter] ?? 1;
}
