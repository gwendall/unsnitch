#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const FORBIDDEN = /[\u2013\u2014]/g;
const SKIP = new Set(["scripts/file_budget.py", "scripts/check-copy.mjs"]);

const files = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .map((f) => f.trim())
  .filter((f) => f.length > 0 && !SKIP.has(f));

const violations = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    if (FORBIDDEN.test(lines[i])) {
      violations.push(`${file}:${i + 1}: ${lines[i].trim()}`);
    }
    FORBIDDEN.lastIndex = 0;
  }
}

if (violations.length > 0) {
  console.error("Found forbidden em-dash or en-dash characters:");
  for (const v of violations) console.error(`  ${v}`);
  process.exit(1);
}

console.log(`copy check ok (${files.length} tracked files)`);
