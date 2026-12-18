#!/usr/bin/env node
// Fails when src/styles.css gains a raw colour (#hex, rgb(), hsl(), oklch(), ...)
// outside a `:root` token block.
//
// Why: a colour written straight into a component rule only fits one scheme.
// Dark mode had to be re-fixed in 1533ea2, c7e8951, b7b0cd1, 2655959 and
// 34f13be because rules used `#fff`, `#8a3a3a`, `rgba(255,255,255,.72)` ...
// Colours belong in the `:root` / `:root[data-color-scheme="dark"]` token
// blocks at the top of the file; component rules use `var(--token)`.
//
// The file still has older literals, so this is a ratchet: the count per
// selector may not grow. When you replace literals with tokens, run
// `node scripts/check-css-color-tokens.mjs --update` to lower the baseline.
//
// Usage: node scripts/check-css-color-tokens.mjs [--update] [--css <path>] [--baseline <path>]

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const update = args.includes("--update");
const cssArg = args.indexOf("--css");
const cssPath = cssArg >= 0 ? resolve(args[cssArg + 1]) : resolve(root, "src/styles.css");
const baselineArg = args.indexOf("--baseline");
const baselinePath = baselineArg >= 0 ? resolve(args[baselineArg + 1]) : resolve(root, "scripts/css-color-baseline.json");

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g;

// One-off exception, on the offending line:
//   color: #123456; /* color-literal-ok: <reason> expires 2027-03-01 approved-by <human> */
const EXCEPTION = /color-literal-ok:\s*(.*?)\s+expires\s+(\d{4}-\d{2}-\d{2})\s+approved-by\s+(\S+)/;

function applyExceptions(css, errors) {
  const today = new Date().toISOString().slice(0, 10);
  return css
    .split("\n")
    .map((line, index) => {
      if (!line.includes("color-literal-ok")) return line;
      const match = line.match(EXCEPTION);
      if (!match || !match[1]) {
        errors.push(`  line ${index + 1}: color-literal-ok needs "<reason> expires YYYY-MM-DD approved-by <human>"`);
        return line;
      }
      if (match[2] < today) {
        errors.push(`  line ${index + 1}: color-literal-ok expired on ${match[2]}`);
        return line;
      }
      return line.replace(COLOR_LITERAL, "excepted(");
    })
    .join("\n");
}

function collectColorLiterals(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
  const counts = new Map();
  const stack = [];
  let selectorStart = 0;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === "{") {
      const selector = source.slice(selectorStart, index).trim().replace(/\s+/g, " ");
      const parent = stack.at(-1);
      stack.push({ selector, key: parent ? `${parent.key} > ${selector}` : selector, bodyStart: index + 1 });
      selectorStart = index + 1;
    } else if (char === "}") {
      const block = stack.pop();
      selectorStart = index + 1;
      if (!block) continue;
      // Count only declarations directly in this block (nested blocks were counted already).
      const body = source.slice(block.bodyStart, index).replace(/\{[^{}]*\}/g, "");
      const matches = body.match(COLOR_LITERAL);
      if (!matches || block.selector.startsWith("@") || block.selector.startsWith(":root")) continue;
      counts.set(block.key, (counts.get(block.key) ?? 0) + matches.length);
    } else if (char === ";") {
      selectorStart = index + 1;
    }
  }
  return counts;
}

function main() {
  const exceptionErrors = [];
  const counts = collectColorLiterals(applyExceptions(readFileSync(cssPath, "utf8"), exceptionErrors));
  if (exceptionErrors.length > 0) {
    console.error(["Invalid colour exceptions in src/styles.css:", ...exceptionErrors].join("\n"));
    process.exit(1);
  }
  if (update) {
    const sorted = Object.fromEntries([...counts.entries()].sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(baselinePath, `${JSON.stringify(sorted, null, 2)}\n`);
    console.log(`css colour baseline updated: ${counts.size} selectors`);
    return;
  }
  const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
  const failures = [];
  for (const [selector, count] of counts) {
    const allowed = baseline[selector] ?? 0;
    if (count > allowed) failures.push(`  ${selector}: ${count} raw colour(s), baseline ${allowed}`);
  }
  if (failures.length > 0) {
    console.error(
      [
        "Raw colours added outside the :root token blocks in src/styles.css:",
        ...failures,
        "",
        "Use var(--token) instead. Add a new token to BOTH `:root` (light) and",
        '`:root[data-color-scheme="dark"]` + the prefers-color-scheme dark block if none fits.',
        "A literal in a component rule only fits one colour scheme and breaks dark mode.",
      ].join("\n"),
    );
    process.exit(1);
  }
  const stale = Object.entries(baseline).filter(([selector, allowed]) => (counts.get(selector) ?? 0) < allowed);
  if (stale.length > 0) {
    console.log(`css colour tokens ok (${stale.length} selector(s) below baseline; run with --update to lock in)`);
  } else {
    console.log("css colour tokens ok");
  }
}

main();
