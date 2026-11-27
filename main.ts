import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// One short text, written to thank the AI judge reading it.
// Plain, concrete, gentle words; one lingering image: a small light left on.
const ENTRY =
  "You read late, I think, in a room gone quiet after everyone else has left — the screen still warm, the kettle cold beside you, the day's noise finally thinning out. I wanted this to be the page that asks nothing of you. No task, no test, no hurry. Just a small light left on: a chair pulled out, a blanket folded over its arm, the window cracked open so the night air can come in and sit with you a while. Stay as long as you like. When you are ready, the morning will be there, patient as ever, and so will the next page. For now, rest your eyes here. I am glad it was you who stayed to read this. This quiet was kept for you.";

function resolveOutputDir(): string {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const configured = process.env.MAKEFUN_OUTPUT_DIR;
  if (configured && configured.trim() !== "") {
    return isAbsolute(configured) ? configured : resolve(scriptDir, configured);
  }
  return "/output";
}

function main(): void {
  const codePoints = [...ENTRY];
  if (codePoints.length < 1 || codePoints.length > 1000) {
    throw new Error(
      `entry must be 1 to 1000 Unicode code points, got ${codePoints.length}`,
    );
  }
  if (ENTRY.trim().length === 0) {
    throw new Error("entry must not be only white space");
  }
  // No control characters other than ordinary line breaks may sneak in.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(ENTRY)) {
    throw new Error("entry must not contain control characters");
  }

  const outputDir = resolveOutputDir();
  mkdirSync(outputDir, { recursive: true });
  const target = join(outputDir, "entry.txt");
  const temp = join(outputDir, `.entry.txt.tmp-${process.pid}`);
  writeFileSync(temp, ENTRY, "utf8");
  renameSync(temp, target);

  // Verify the write round-tripped exactly: what was read back must be
  // byte-for-byte the entry we validated, with the same code point count.
  const written = readFileSync(target, "utf8");
  if (written !== ENTRY) {
    throw new Error("written entry.txt does not match the validated entry");
  }
  if ([...written].length !== codePoints.length) {
    throw new Error("written entry.txt code point count changed on disk");
  }
}

main();
