import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import type { FileEntry, ProcessEntry, SystemSnapshot } from "../types.js";

const MAX_READ_BYTES = 512 * 1024;

export function parsePsOutput(raw: string): readonly ProcessEntry[] {
  const entries: ProcessEntry[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = /^(\d+)\s+(.+)$/.exec(trimmed);
    if (!match) continue;
    const pid = Number.parseInt(match[1] ?? "", 10);
    const command = match[2] ?? "";
    if (!Number.isFinite(pid) || pid <= 0) continue;
    entries.push({ pid, command });
  }
  return entries;
}

function readProcessList(psFixturePath?: string): readonly ProcessEntry[] {
  if (psFixturePath) {
    const raw = fs.readFileSync(psFixturePath, "utf8");
    return parsePsOutput(raw);
  }
  try {
    const raw = execFileSync("ps", ["-axo", "pid=,command="], {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    });
    return parsePsOutput(raw);
  } catch {
    return [];
  }
}

function inspectFile(targetPath: string, readContent: boolean): FileEntry {
  try {
    const stat = fs.statSync(targetPath);
    const isDirectory = stat.isDirectory();
    if (isDirectory) {
      return { path: targetPath, exists: true, isDirectory: true };
    }
    let content: string | undefined;
    if (readContent && stat.size <= MAX_READ_BYTES) {
      content = fs.readFileSync(targetPath, "utf8");
    }
    return {
      path: targetPath,
      exists: true,
      isDirectory: false,
      sizeBytes: stat.size,
      mode: stat.mode & 0o777,
      ...(content !== undefined ? { content } : {}),
    };
  } catch {
    return { path: targetPath, exists: false, isDirectory: false };
  }
}

export interface SnapshotCaptureOptions {
  readonly homeDir?: string;
  readonly platform?: string;
  readonly psFixturePath?: string;
  readonly skipApplicationsPath?: boolean;
}

export function captureSystemSnapshot(
  inspectPaths: readonly string[],
  readContentPaths: readonly string[],
  opts: SnapshotCaptureOptions = {},
): SystemSnapshot {
  const homeDir = opts.homeDir ?? os.homedir();
  const platform = opts.platform ?? process.platform;
  const readSet = new Set(readContentPaths);
  const files: Record<string, FileEntry> = {};

  for (const target of inspectPaths) {
    if (opts.skipApplicationsPath && target.startsWith("/Applications/")) {
      files[target] = { path: target, exists: false, isDirectory: false };
      continue;
    }
    files[target] = inspectFile(target, readSet.has(target));
  }

  return {
    homeDir,
    platform,
    nowIso: new Date().toISOString(),
    processes: readProcessList(opts.psFixturePath),
    files,
  };
}
