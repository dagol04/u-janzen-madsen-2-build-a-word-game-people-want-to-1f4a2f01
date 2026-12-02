// input.js — mouse, touch and keyboard input for the board.
// Tracing works two ways: click tiles one by one, or press and drag across
// them. Dragging uses elementFromPoint on pointermove so it works with a
// mouse and with a finger alike. Tapping the last tile in the trace undoes it.

function tileAtPoint(board, x, y) {
  const under = document.elementFromPoint(x, y);
  const tile = under ? under.closest(".tile") : null;
  if (!tile || !board.contains(tile)) return null;
  const index = Number(tile.dataset.index);
  return Number.isInteger(index) ? index : null;
}

export function attachBoardInput(board, game, hooks) {
  let tracing = false;

  function pressTile(index) {
    const path = game.path;
    if (path.length > 0 && path[path.length - 1] === index) {
      game.undoTile();
      hooks.onChange();
      return;
    }
    if (game.addTile(index)) {
      hooks.onTile();
      hooks.onChange();
    }
  }

  board.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const index = tileAtPoint(board, event.clientX, event.clientY);
    if (index === null) return;
    tracing = true;
    pressTile(index);
  });

  board.addEventListener("pointermove", (event) => {
    if (!tracing) return;
    const index = tileAtPoint(board, event.clientX, event.clientY);
    if (index === null) return;
    if (game.path.includes(index)) return;
    if (game.addTile(index)) {
      hooks.onTile();
      hooks.onChange();
    }
  });

  window.addEventListener("pointerup", () => {
    tracing = false;
  });
  window.addEventListener("pointercancel", () => {
    tracing = false;
  });
}

export function attachKeyboard(game, hooks) {
  window.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      document.getElementById("btn-forge").click();
      hooks.onChange();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      game.undoTile();
      hooks.onChange();
    } else if (event.key === "Escape") {
      game.clearPath();
      hooks.onChange();
    }
  });
}
