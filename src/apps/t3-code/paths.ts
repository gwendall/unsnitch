import path from "node:path";

export interface T3CodeTargetPaths {
  readonly t3Dir: string;
  readonly userdataDir: string;
  readonly settingsJson: string;
  readonly clerkTokensJson: string;
  readonly cloudLinkKeyPair: string;
  readonly anonymousId: string;
  readonly usageHostId: string;
  readonly usageScanCache: string;
  readonly usageAntigravityCache: string;
  readonly logsDir: string;
  readonly desktopAppBeta: string;
  readonly desktopAppStable: string;
  readonly appSupportV2: string;
  readonly appSupportRecovery: string;
  readonly cacheDir: string;
  readonly updaterCacheDir: string;
  readonly shipItCacheDir: string;
  readonly plist: string;
}

export function resolveT3CodePaths(homeDir: string): T3CodeTargetPaths {
  const t3Dir = path.join(homeDir, ".t3");
  const userdataDir = path.join(t3Dir, "userdata");
  return {
    t3Dir,
    userdataDir,
    settingsJson: path.join(userdataDir, "settings.json"),
    clerkTokensJson: path.join(userdataDir, "clerk-tokens.json"),
    cloudLinkKeyPair: path.join(userdataDir, "secrets", "cloud-link-ed25519-key-pair.bin"),
    anonymousId: path.join(userdataDir, "anonymous-id"),
    usageHostId: path.join(t3Dir, "usage-host-id"),
    usageScanCache: path.join(userdataDir, "usage-scan-cache-v18.json"),
    usageAntigravityCache: path.join(userdataDir, "usage-antigravity-cache-v1.json"),
    logsDir: path.join(userdataDir, "logs"),
    desktopAppBeta: "/Applications/T3 Code (Beta).app",
    desktopAppStable: "/Applications/T3 Code.app",
    appSupportV2: path.join(homeDir, "Library", "Application Support", "t3code-v2"),
    appSupportRecovery: path.join(
      homeDir,
      "Library",
      "Application Support",
      "t3code-backend-recovery",
    ),
    cacheDir: path.join(homeDir, "Library", "Caches", "com.t3tools.t3code"),
    updaterCacheDir: path.join(homeDir, "Library", "Caches", "t3code-updater"),
    shipItCacheDir: path.join(homeDir, "Library", "Caches", "com.t3tools.t3code.ShipIt"),
    plist: path.join(homeDir, "Library", "Preferences", "com.t3tools.t3code.plist"),
  };
}
