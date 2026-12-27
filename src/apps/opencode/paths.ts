import path from "node:path";

export interface OpenCodeTargetPaths {
  readonly configDir: string;
  readonly configJson: string;
  readonly configJsonc: string;
  readonly serviceConfigJson: string;
  readonly stateDir: string;
  readonly serviceStateJson: string;
  readonly dataDir: string;
  readonly authJson: string;
  readonly dbPath: string;
  readonly tunnelDataDir: string;
  readonly tunnelStateDir: string;
}

export function resolveOpenCodePaths(homeDir: string): OpenCodeTargetPaths {
  const configDir = path.join(homeDir, ".config", "opencode");
  const stateDir = path.join(homeDir, ".local", "state", "opencode");
  const dataDir = path.join(homeDir, ".local", "share", "opencode");
  return {
    configDir,
    configJson: path.join(configDir, "opencode.json"),
    configJsonc: path.join(configDir, "opencode.jsonc"),
    serviceConfigJson: path.join(configDir, "service.json"),
    stateDir,
    serviceStateJson: path.join(stateDir, "service.json"),
    dataDir,
    authJson: path.join(dataDir, "auth.json"),
    dbPath: path.join(dataDir, "opencode.db"),
    tunnelDataDir: path.join(dataDir, "tunnels"),
    tunnelStateDir: path.join(stateDir, "tunnels"),
  };
}
