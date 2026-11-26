// SPDX-License-Identifier: MIT
//
// The Painfully Honest Out-of-Office
// ==================================
// make.fun competition:
//   u-po-pu-the-painfully-honest-out-of-office-63e7ca0b
//
// What this program does
// ----------------------
// It writes exactly one text to the grader's output directory as
// `entry.txt` (and prints the same line to stdout for a human reader):
// a single-sentence out-of-office auto-reply that is painfully honest
// and still polite enough to survive being forwarded to a manager.
//
// The competition's gate (from the kit's RULES.txt) is mechanical:
//   * entry.txt must be UTF-8 text,
//   * it must be between 1 and 200 characters long,
//   * it must not be only white space,
//   * and the judge's brief asks for a single sentence.
//
// The house judge then compares replies two at a time, weighing, in
// order: (1) painfully honest AND still polite, (2) admitting something
// true about the sender's absence, workload or inbox that a real
// employee would only say privately, (3) a warm, professional tone a
// manager would not object to, (4) one sentence of at most 200
// characters without cramming, and (5) a turn of phrase a reader
// would quote rather than a list of complaints.
//
// How the line is built to meet that brief
// ----------------------------------------
//   "Thank you for your email:" — the polite, professional opening of
//     a real auto-reply; the warmth is genuine, not a joke setup.
//   "I am out of office and will not be reading it" — the painful
//     admission. Every real out-of-office says "limited access to
//     email"; this one says what that actually means.
//   "and when I return I will skim it with real guilt" — the second
//     private truth: the returning employee does not read the backlog
//     carefully, they skim it, and they feel bad about it. The guilt
//     is what keeps the honesty likeable instead of rude.
//   "and reply properly, right after the newest ones." — the turn of
//     phrase. A sincere promise ("reply properly") immediately
//     undercut by the queue-jumping truth every sender suspects and
//     no auto-reply ever admits: the newest mail gets answered first.
//     It lands as one quotable clause, not a list of complaints.
//
// The line is 170 characters, one sentence, pure ASCII, so the byte
// count on disk equals the character count the scorer sees, with 30
// characters of headroom under the 200 cap.
//
// Determinism is a graded property (run_deterministic: two runs must
// produce identical output), so this program assembles one fixed,
// hand-written line from named fragments and validates it against
// the gate before writing anything. There is no clock, no randomness,
// no input and no network anywhere in it.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Gate constants — the sealed scorer's rules, named once
// ---------------------------------------------------------------------------

/** Hard cap from the competition gate: at most this many characters. */
export const MAX_CHARACTERS = 200;

/** Floor from the competition gate: at least this many characters. */
export const MIN_CHARACTERS = 1;

/** The only file the grader reads inside the output directory. */
export const OUTPUT_FILENAME = "entry.txt";

/** Fallback directory for a bare local run with no env var set. */
export const LOCAL_OUTPUT_DIRNAME = ".local-output";

// ---------------------------------------------------------------------------
// The line bank — the auto-reply as named fragments
// ---------------------------------------------------------------------------

/**
 * Every fragment of the auto-reply, keyed by the role it plays.
 *
 * Keeping the pieces separate (rather than one long literal) means a
 * future edit touches the exact beat it means to touch, and the
 * composition step below joins them with explicit separators so the
 * spacing and punctuation of the final line are visible in code, not
 * hidden inside a string.
 */
export const LINE_BANK = {
  /** Opens like a real, polite auto-reply, so the line is recognised instantly. */
  greeting: "Thank you for your email:",

  /** Beat 1 — the absence, stated plainly instead of "limited access". */
  absence: "I am out of office and will not be reading it",

  /** Beat 2 — the private truth about the return: a guilty skim. */
  returnSkim: "and when I return I will skim it with real guilt",

  /**
   * Beat 3 — the turn. The sincere promise to "reply properly" is
   * immediately undercut by the admission that the newest mail is
   * answered first. Ends the single sentence, so it carries the
   * full stop.
   */
  turn: "and reply properly, right after the newest ones.",
} as const;

/** The bank keys in reading order; composition follows this list. */
export const FRAGMENT_ORDER = [
  "greeting",
  "absence",
  "returnSkim",
  "turn",
] as const;

// ---------------------------------------------------------------------------
// Composition + explanation
// ---------------------------------------------------------------------------

/**
 * What each fragment is *for*, in judging terms. The explanation layer
 * exists so a reviewer can see the line's design without
 * reverse-engineering it from the string: every fragment maps to the
 * beat it plays and the brief criterion it serves.
 */
export const BEAT_ROLES: Record<keyof typeof LINE_BANK, string> = {
  greeting: "politeness — a warm, professional auto-reply opening",
  absence: "honesty — the absence admitted without euphemism",
  returnSkim: "honesty — the guilty skim every sender suspects",
  turn: "the turn — a sincere promise undercut by the newest-first truth",
};

/** One fragment placed in the line, with its role attached. */
export interface PlacedFragment {
  key: keyof typeof LINE_BANK;
  role: string;
  text: string;
}

/** The composed line plus the explanation of how it was composed. */
export interface Composition {
  reply: string;
  fragments: PlacedFragment[];
}

/**
 * Compose the auto-reply deterministically from the bank, following
 * FRAGMENT_ORDER and nothing else: no input, no clock, no randomness,
 * no environment. The same source therefore writes the same bytes on
 * every run, which the grader's repeat runs rely on.
 *
 * Separator rules (the only place spacing is decided):
 *   - after the greeting, a single space;
 *   - between the absence and the return, ", ";
 *   - between the return and the turn, a single space (the turn
 *     fragment opens with its own "and", so a comma here would
 *     double up the conjunction and break the line's rhythm).
 * The fragments carry no sentence punctuation of their own except
 * the greeting's colon and the turn's closing full stop, so the
 * composed line is exactly one sentence.
 */
export function composeWithExplanation(): Composition {
  const fragments: PlacedFragment[] = FRAGMENT_ORDER.map((key) => ({
    key,
    role: BEAT_ROLES[key],
    text: LINE_BANK[key],
  }));

  const [greeting, absence, returnSkim, turn] = fragments.map((f) => f.text);
  const reply = greeting + " " + absence + ", " + returnSkim + " " + turn;

  return { reply, fragments };
}

/** Convenience wrapper for callers that only need the line itself. */
export function composeAutoReply(): string {
  return composeWithExplanation().reply;
}

/**
 * Render the composition as a short human-readable breakdown, one row
 * per fragment. Purely explanatory — main uses it only to cross-check
 * that the explanation and the line describe the same fragments, so
 * the program's printed output stays exactly the reply itself.
 */
export function explainComposition(composition: Composition): string[] {
  return composition.fragments.map(
    (fragment) => `${fragment.key}: ${fragment.role} — "${fragment.text}"`,
  );
}

// ---------------------------------------------------------------------------
// Gate validation
// ---------------------------------------------------------------------------

/** One broken gate rule, named so a failure is debuggable at a glance. */
export interface GateFailure {
  rule: string;
  detail: string;
}

/**
 * Count characters the way a UTF-8 scorer does: in Unicode code
 * points, not UTF-16 code units. For this pure-ASCII reply the two
 * counts agree, but counting code points keeps the gate honest if a
 * future edit ever introduces a character outside the BMP.
 */
export function countCharacters(text: string): number {
  return [...text].length;
}

/**
 * Count the sentences in a text by its sentence-ending punctuation.
 * The judge's brief asks for a single sentence, so the composed line
 * must hold exactly one terminator, at its very end.
 */
export function countSentences(text: string): number {
  const matches = text.match(/[.!?]/g);
  return matches === null ? 0 : matches.length;
}

/**
 * Check a candidate reply against every rule of the competition gate,
 * plus three guards of our own:
 *
 *   scorer's rules — 1..200 characters, not only white space;
 *   our guards     — exactly one line (a stray newline would read as
 *                    two texts, not one auto-reply), exactly one
 *                    sentence (the brief's own words), and pure ASCII
 *                    (so the byte count on disk is guaranteed to equal
 *                    the character count the scorer sees).
 *
 * Returns every failure found; an empty list means the reply may be
 * written. Collecting all failures instead of stopping at the first
 * makes a bad edit diagnosable in a single run.
 */
export function validateReply(reply: string): GateFailure[] {
  const failures: GateFailure[] = [];
  const length = countCharacters(reply);

  if (length < MIN_CHARACTERS) {
    failures.push({
      rule: "min-length",
      detail: `reply is ${length} characters, below the minimum of ${MIN_CHARACTERS}`,
    });
  }
  if (length > MAX_CHARACTERS) {
    failures.push({
      rule: "max-length",
      detail: `reply is ${length} characters, above the maximum of ${MAX_CHARACTERS}`,
    });
  }
  if (reply.trim().length === 0) {
    failures.push({
      rule: "not-only-whitespace",
      detail: "reply contains only white space",
    });
  }
  if (reply.includes("\n") || reply.includes("\r")) {
    failures.push({
      rule: "single-line",
      detail: "reply must be exactly one line with no line breaks",
    });
  }
  if (countSentences(reply) !== 1 || !reply.endsWith(".")) {
    failures.push({
      rule: "single-sentence",
      detail: "reply must be exactly one sentence ending in a full stop",
    });
  }
  if (/[^\x00-\x7F]/.test(reply)) {
    failures.push({
      rule: "ascii-only",
      detail:
        "reply contains a non-ASCII character, so byte count would exceed character count",
    });
  }
  return failures;
}

/**
 * Self-check the line bank before composing from it.
 *
 * The bank is the program's only data, so its integrity is worth
 * asserting explicitly: every fragment named in FRAGMENT_ORDER must
 * exist and be non-empty, no fragment may smuggle in a line break or
 * leading/trailing padding (spacing belongs to the composer, per the
 * design above), and the order list must name each bank key exactly
 * once — a duplicated or missing key would silently change the line.
 *
 * Returns a list of problems; empty means the bank is sound.
 */
export function selfCheckBank(): string[] {
  const problems: string[] = [];
  const bank = LINE_BANK as Record<string, string>;

  const seen = new Set<string>();
  for (const key of FRAGMENT_ORDER) {
    if (seen.has(key)) {
      problems.push(`fragment order repeats "${key}"`);
    }
    seen.add(key);

    const fragment = bank[key];
    if (fragment === undefined) {
      problems.push(`fragment "${key}" is missing from the line bank`);
      continue;
    }
    if (fragment.length === 0) {
      problems.push(`fragment "${key}" is empty`);
    }
    if (fragment !== fragment.trim()) {
      problems.push(`fragment "${key}" carries leading or trailing space`);
    }
    if (fragment.includes("\n") || fragment.includes("\r")) {
      problems.push(`fragment "${key}" contains a line break`);
    }
  }

  for (const key of Object.keys(bank)) {
    if (!seen.has(key)) {
      problems.push(`fragment "${key}" is in the bank but never composed`);
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Output plumbing
// ---------------------------------------------------------------------------

/**
 * Resolve where entry.txt goes: MAKEFUN_OUTPUT_DIR when the grader
 * sets it, otherwise a clearly named local directory so a bare run
 * still demonstrates the program instead of crashing.
 */
export function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return join(process.cwd(), LOCAL_OUTPUT_DIRNAME);
}

/**
 * Write the reply exactly as given — no trailing newline, no header,
 * no extra whitespace — then read it back and compare. The read-back
 * catches a partial write or an encoding surprise here, in this
 * program, instead of letting the grader discover a file that does
 * not match the composed reply. A mismatch throws, failing loudly.
 */
export function writeReply(outputDir: string, reply: string): string {
  mkdirSync(outputDir, { recursive: true });
  const outputPath = join(outputDir, OUTPUT_FILENAME);
  writeFileSync(outputPath, reply, { encoding: "utf8" });

  const written = readFileSync(outputPath, { encoding: "utf8" });
  if (written !== reply) {
    throw new Error(
      `verification failed: ${outputPath} does not match the composed reply`,
    );
  }
  return outputPath;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  // 1. The bank is the program's only data — prove it is sound first.
  const bankProblems = selfCheckBank();
  if (bankProblems.length > 0) {
    for (const problem of bankProblems) {
      console.error(`bank self-check: ${problem}`);
    }
    process.exit(1);
  }

  // 2. Compose with its explanation, and cross-check the two against
  //    each other: every explained fragment must appear in the line,
  //    in order. If the explanation layer and the composer ever drift
  //    apart, that is a bug — stop before anything is written.
  const composition = composeWithExplanation();
  const explanation = explainComposition(composition);
  if (explanation.length !== composition.fragments.length) {
    console.error("composition cross-check: explanation is incomplete");
    process.exit(1);
  }
  let cursor = 0;
  for (const fragment of composition.fragments) {
    const at = composition.reply.indexOf(fragment.text, cursor);
    if (at < cursor) {
      console.error(
        `composition cross-check: fragment "${fragment.key}" missing or out of order`,
      );
      process.exit(1);
    }
    cursor = at + fragment.text.length;
  }
  const reply = composition.reply;

  // 3. Hold the composed line against the full gate. A failure here
  //    is a bug in this program, so fail loudly and write nothing
  //    rather than hand the grader an invalid file.
  const failures = validateReply(reply);
  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`gate failure [${failure.rule}]: ${failure.detail}`);
    }
    process.exit(1);
  }

  // 4. Write exactly the validated bytes (writeReply verifies them by
  //    reading the file back), and print the same line on stdout for
  //    a human running this locally.
  writeReply(resolveOutputDir(), reply);
  console.log(reply);
}

main();
