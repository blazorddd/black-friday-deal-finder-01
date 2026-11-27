// The Real Deal: the program that hands this entry in (Node 22, standard
// library only). The site itself is plain static files in app/ next to this
// file, with 3 or 4 screenshots of it running in screenshots/. This program
// copies both folders into the output directory and writes dossier.json there
// with the vendored make.fun library, which is the summary the judge reads:
// the screenshots, the first load's files and bytes, and the site's source.
//
// vendor/makefun-frontend.ts is the kit's copy and must stay exactly as it
// is: the scorer rebuilds the dossier with its own copy and compares the two
// byte for byte. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output, so a local run looks like:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice and both runs must write the same bytes, so nothing
// here depends on the time, on randomness, or on the machine it runs on.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// The repository root: the folder this file sits in.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Guardrail caps from the competition's gate (see RULES.txt): at most 4
// screenshots of at most 256 KiB each, app/ at most 993 files and 16 MiB,
// and the dossier text at most 163840 bytes. buildDossier enforces them and
// refuses to write a dossier for an entry past its limits.
const DOSSIER_OPTIONS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function mustExist(path, what) {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error("missing " + what + ": " + path);
  }
}

function copyFolder(name) {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mustExist(from, name + "/");
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

// The site first, then its screenshots, then the dossier that describes them.
mkdirSync(outputDir, { recursive: true });
copyFolder("app");
copyFolder("screenshots");
writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, DOSSIER_OPTIONS));
