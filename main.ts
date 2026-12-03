// The One-Line Laugh-Off entry: one funny line, any topic.
// Writes the line to ${MAKEFUN_OUTPUT_DIR}/entry.txt (default /output),
// with no trailing newline, so the file is exactly the line: 131 chars.
// Deterministic, no network, no secrets, reads nothing outside this repo.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "My passport photo looks so miserable that border control once asked if I was travelling against my will. I was. It was a work trip.";

// Gate for this bounty (one-line text entry): /output/entry.txt must be
// UTF-8 text of 1 to 200 characters, not only whitespace, a single line.
// Keep it ASCII-only so bytes equal characters (helps the size
// tie-break) and fail loudly instead of producing a bad entry.
function validateEntry(text: string): void {
  if (text.length < 1 || text.length > 200) {
    throw new Error(
      `Entry must be 1-200 characters, got ${text.length}`,
    );
  }
  if (text.trim() === "") {
    throw new Error("Entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("Entry must be a single line");
  }
  if (!/^[\x00-\x7F]*$/.test(text)) {
    throw new Error("Entry must be ASCII-only so bytes equal characters");
  }
  if (text !== text.trim()) {
    throw new Error("Entry must not start or end with whitespace");
  }
  if (!text.endsWith(".")) {
    throw new Error("Entry must end with a period");
  }
  // Originality guard: the field is saturated with a few appliance
  // jokes (checked against all 259 listed submission titles on
  // 2026-12-03). Refuse any line that leans on one of them, so a
  // stale draft can never ship as a near-copy of an existing entry.
  const CLICHE = [
    "roomba",
    "smart fridge",
    "washing machine",
    "password manager",
    "alexa",
    "standing desk",
    "smartwatch",
    "locksmith",
    "minibar",
  ];
  for (const c of CLICHE) {
    if (text.toLowerCase().includes(c)) {
      throw new Error(`Entry leans on a saturated field cliché: ${c}`);
    }
  }
}

validateEntry(ENTRY);

const outDir =
  process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
// Atomic write: write a temp file in the same directory, then rename,
// so a reader never sees a half-written entry.
const tmpPath = join(outDir, ".entry.txt.tmp");
writeFileSync(tmpPath, ENTRY, "utf8");
const outPath = join(outDir, "entry.txt");
renameSync(tmpPath, outPath);
// Byte-level read-back verification: the file on disk must be exactly
// the entry's UTF-8 bytes — same length, same bytes, no trailing newline.
const onDisk = readFileSync(outPath);
const expected = Buffer.from(ENTRY, "utf8");
if (!onDisk.equals(expected)) {
  throw new Error(
    `Read-back mismatch: disk has ${onDisk.length} bytes, expected ${expected.length}`,
  );
}
if (onDisk[onDisk.length - 1] === 0x0a) {
  throw new Error("entry.txt must not end with a trailing newline");
}
