import fs from "node:fs";
import path from "node:path";
import type { ActionExecutionResult, CleanAction } from "../types.js";

function timestampTag(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return [
    now.getUTCFullYear(),
    pad(now.getUTCMonth() + 1),
    pad(now.getUTCDate()),
    "-",
    pad(now.getUTCHours()),
    pad(now.getUTCMinutes()),
    pad(now.getUTCSeconds()),
  ].join("");
}

function isSafeRemovalPath(targetPath: string, homeDir: string): boolean {
  const resolved = path.resolve(targetPath);
  const resolvedHome = path.resolve(homeDir);
  if (resolved === "/" || resolved === resolvedHome || resolved === "/Applications") {
    return false;
  }
  const allowedPrefixes = [
    path.join(resolvedHome, ".codex", "computer-use"),
    path.join(resolvedHome, ".codex", "memories", "extensions", "skysight"),
    path.join(resolvedHome, "Library", "Caches", "com.openai."),
    path.join(resolvedHome, "Library", "Preferences", "com.openai."),
    path.join(resolvedHome, "Library", "Application Support", "Codex"),
    path.join(resolvedHome, "Library", "Application Support", "com.openai.codex"),
    "/Applications/ChatGPT.app",
    path.join(resolvedHome, ".grokbot", "computer-use"),
    path.join(resolvedHome, ".grokbot", "local-exec-"),
    path.join(resolvedHome, ".grokbot", "attachment-staging"),
    path.join(resolvedHome, "Library", "Preferences", "co.anysphere.grok-bot-computer-use.plist"),
    path.join(resolvedHome, "Library", "Preferences", "com.anysphere.sand.plist"),
    path.join(resolvedHome, "Library", "Caches", "com.anysphere.sand"),
    path.join(resolvedHome, "Library", "Application Support", "Grok Bot"),
    "/Applications/Grok Bot.app",
    path.join(resolvedHome, ".claude", "telemetry"),
    path.join(resolvedHome, ".claude", "feedback"),
    path.join(resolvedHome, ".claude", "chrome"),
    path.join(resolvedHome, ".claude", "daemon"),
    path.join(resolvedHome, ".claude", "daemon.log"),
    path.join(resolvedHome, ".claude", "daemon-auth-"),
    path.join(
      resolvedHome,
      "Library",
      "Application Support",
      "Google",
      "Chrome",
      "NativeMessagingHosts",
      "com.anthropic.claude_code_browser_extension.json",
    ),
    path.join(resolvedHome, "Library", "Application Support", "Claude"),
    path.join(resolvedHome, "Library", "Logs", "Claude"),
    "/Applications/Claude.app",
    path.join(resolvedHome, ".t3", "userdata", "clerk-tokens.json"),
    path.join(resolvedHome, ".t3", "userdata", "secrets", "cloud-link-ed25519-key-pair.bin"),
    path.join(resolvedHome, ".t3", "userdata", "anonymous-id"),
    path.join(resolvedHome, ".t3", "usage-host-id"),
    path.join(resolvedHome, ".t3", "userdata", "usage-scan-cache-"),
    path.join(resolvedHome, ".t3", "userdata", "usage-antigravity-cache-"),
    path.join(resolvedHome, ".t3", "userdata", "logs"),
    path.join(resolvedHome, "Library", "Application Support", "t3code-v2"),
    path.join(resolvedHome, "Library", "Application Support", "t3code-backend-recovery"),
    path.join(resolvedHome, "Library", "Caches", "com.t3tools.t3code"),
    path.join(resolvedHome, "Library", "Caches", "t3code-updater"),
    path.join(resolvedHome, "Library", "Preferences", "com.t3tools.t3code.plist"),
    "/Applications/T3 Code (Beta).app",
    "/Applications/T3 Code.app",
    path.join(resolvedHome, ".local", "share", "opencode", "tunnels"),
    path.join(resolvedHome, ".local", "state", "opencode", "tunnels"),
  ];
  return allowedPrefixes.some(
    (prefix) => resolved === prefix || resolved.startsWith(`${prefix}${path.sep}`) || resolved.startsWith(prefix),
  );
}

export interface ExecutorOptions {
  readonly homeDir: string;
  readonly dryRun: boolean;
  readonly now?: Date;
  readonly signalProcess?: (pid: number) => void;
}

function defaultSignalProcess(pid: number): void {
  if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid) {
    throw new Error(`Refusing to signal unsafe pid ${pid}`);
  }
  process.kill(pid, "SIGTERM");
}

export function executeActionPlan(
  actions: readonly CleanAction[],
  opts: ExecutorOptions,
): readonly ActionExecutionResult[] {
  const now = opts.now ?? new Date();
  const tag = timestampTag(now);
  const signalProcess = opts.signalProcess ?? defaultSignalProcess;
  const results: ActionExecutionResult[] = [];

  for (const action of actions) {
    if (opts.dryRun) {
      results.push({ action, status: "skipped" });
      continue;
    }

    if (action.kind === "stop-process") {
      try {
        signalProcess(action.pid);
        results.push({ action, status: "applied" });
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (code === "ESRCH") {
          results.push({ action, status: "skipped", error: "process already exited" });
        } else {
          results.push({
            action,
            status: "failed",
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
      continue;
    }

    if (action.kind === "rewrite-file") {
      try {
        const realTarget = fs.existsSync(action.path)
          ? fs.realpathSync(action.path)
          : action.path;
        let backupPath: string | undefined;
        if (action.backup && fs.existsSync(realTarget)) {
          backupPath = `${realTarget}.bak-${tag}`;
          fs.copyFileSync(realTarget, backupPath);
          fs.chmodSync(backupPath, action.mode);
        }
        fs.writeFileSync(realTarget, action.after, { encoding: "utf8", mode: action.mode });
        fs.chmodSync(realTarget, action.mode);
        results.push({
          action,
          status: "applied",
          ...(backupPath ? { backupPath } : {}),
        });
      } catch (err) {
        results.push({
          action,
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        });
      }
      continue;
    }

    if (action.kind === "remove-path") {
      if (!isSafeRemovalPath(action.path, opts.homeDir)) {
        results.push({
          action,
          status: "failed",
          error: `Refusing to remove non-allowlisted path: ${action.path}`,
        });
        continue;
      }
      try {
        if (!fs.existsSync(action.path)) {
          results.push({ action, status: "skipped", error: "path not found" });
          continue;
        }
        fs.rmSync(action.path, { recursive: action.recursive, force: true });
        results.push({ action, status: "applied" });
      } catch (err) {
        results.push({
          action,
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  return results;
}
