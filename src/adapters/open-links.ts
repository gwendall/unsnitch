import { execFileSync } from "node:child_process";
import type { ManualStep } from "../types.js";

export function openManualStepLinks(
  steps: readonly ManualStep[],
  category: "macos" | "cloud" | "all",
  platform: string = process.platform,
): readonly string[] {
  if (platform !== "darwin") {
    return [];
  }
  const opened: string[] = [];
  for (const step of steps) {
    if (category !== "all" && step.category !== category) continue;
    if (!step.url) continue;
    try {
      execFileSync("open", [step.url], { stdio: "ignore" });
      opened.push(step.url);
    } catch {
      // Ignore individual URL open failures so remaining links still open.
    }
  }
  return opened;
}
