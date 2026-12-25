import path from "node:path";

export interface GrokBotTargetPaths {
  readonly grokBotDir: string;
  readonly settingsJson: string;
  readonly localComputerUseGate: string;
  readonly localComputerUseOverlayGate: string;
  readonly macDeviceToolsGate: string;
  readonly macMailToolsGate: string;
  readonly localExecDaemonJson: string;
  readonly localExecSupervisorJson: string;
  readonly localExecConnectionJson: string;
  readonly localExecCredentialJson: string;
  readonly localExecBackendReturnJson: string;
  readonly localExecDaemonLog: string;
  readonly attachmentStagingDir: string;
  readonly computerUseDir: string;
  readonly computerUsePlist: string;
  readonly grokBotApp: string;
  readonly appSupportDir: string;
  readonly sandCacheDir: string;
  readonly sandShipItCacheDir: string;
  readonly sandPlist: string;
}

export function resolveGrokBotPaths(homeDir: string): GrokBotTargetPaths {
  const grokBotDir = path.join(homeDir, ".grokbot");
  return {
    grokBotDir,
    settingsJson: path.join(grokBotDir, "settings.json"),
    localComputerUseGate: path.join(grokBotDir, "local-computer-use-gate.json"),
    localComputerUseOverlayGate: path.join(grokBotDir, "local-computer-use-overlay-gate.json"),
    macDeviceToolsGate: path.join(grokBotDir, "mac-device-tools-gate.json"),
    macMailToolsGate: path.join(grokBotDir, "mac-mail-tools-gate.json"),
    localExecDaemonJson: path.join(grokBotDir, "local-exec-daemon.json"),
    localExecSupervisorJson: path.join(grokBotDir, "local-exec-supervisor.json"),
    localExecConnectionJson: path.join(grokBotDir, "local-exec-daemon-connection.json"),
    localExecCredentialJson: path.join(grokBotDir, "local-exec-daemon-credential.json"),
    localExecBackendReturnJson: path.join(grokBotDir, "local-exec-backend-return.json"),
    localExecDaemonLog: path.join(grokBotDir, "local-exec-daemon.log"),
    attachmentStagingDir: path.join(grokBotDir, "attachment-staging"),
    computerUseDir: path.join(grokBotDir, "computer-use"),
    computerUsePlist: path.join(
      homeDir,
      "Library",
      "Preferences",
      "co.anysphere.grok-bot-computer-use.plist",
    ),
    grokBotApp: "/Applications/Grok Bot.app",
    appSupportDir: path.join(homeDir, "Library", "Application Support", "Grok Bot"),
    sandCacheDir: path.join(homeDir, "Library", "Caches", "com.anysphere.sand"),
    sandShipItCacheDir: path.join(homeDir, "Library", "Caches", "com.anysphere.sand.ShipIt"),
    sandPlist: path.join(homeDir, "Library", "Preferences", "com.anysphere.sand.plist"),
  };
}
