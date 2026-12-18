#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { buildCatalogData } from "../dist/apps/index.js";

const targetPath = path.resolve("web/src/data/catalog.generated.json");
const checkOnly = process.argv.includes("--check");
const payload = `${JSON.stringify(buildCatalogData(), null, 2)}\n`;

if (checkOnly) {
  const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, "utf8") : "";
  if (existing !== payload) {
    console.error("web/src/data/catalog.generated.json is out of sync with src/apps/. Run `npm run sync:catalog`.");
    process.exit(1);
  }
  console.log("catalog sync ok");
  process.exit(0);
}

fs.mkdirSync(path.dirname(targetPath), { recursive: true });
fs.writeFileSync(targetPath, payload, "utf8");
console.log(`wrote ${path.relative(process.cwd(), targetPath)}`);
