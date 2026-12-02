// Letterforge hand-in for make.fun (Node 22, standard library only).
//
// The game lives in game/ as plain static files a desktop browser opens
// offline. This program hands it in: it copies game/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there,
// the summary the judge reads, using the vendored make.fun dossier library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice and the output must be byte for byte the same.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's own caps, as this bounty publishes them: the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most 993
// files and directories and 48 MiB in all, every game path at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(root, "game"), join(outDir, "game"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; say which cap it hit and stop.
    console.error(`dossier refused (${err.limit ?? "rule"}): ${err.message}`);
    process.exit(1);
  }
  throw err;
}

console.log(`Letterforge handed in to ${outDir}`);
