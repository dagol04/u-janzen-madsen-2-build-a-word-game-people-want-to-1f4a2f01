// heat.js — the forge's heat rules, the game's central twist.
// Every time a letter is forged it gains one heat. Heat multiplies the
// letter's points, and a white-hot letter used once more "quenches": it drops
// back to cool and pays a flat bonus for the trouble.
export const HEAT_MAX = 3;
export const QUENCH_BONUS = 5;

/** Points multiplier for a tile at this heat: cool x1, warm x2, hot x3, white-hot x4. */
export function heatMultiplier(heat) {
  return 1 + Math.max(0, Math.min(HEAT_MAX, heat));
}

/** The heat a tile has after being used once more. */
export function heatAfterUse(heat) {
  return heat >= HEAT_MAX ? 0 : heat + 1;
}

/** True when using this tile quenches it (it was white-hot). */
export function quenches(heat) {
  return heat >= HEAT_MAX;
}

/** Human words for a heat level, shown in tile titles. */
export function heatName(heat) {
  return ["cool", "warm", "hot", "white-hot"][Math.max(0, Math.min(HEAT_MAX, heat))];
}
