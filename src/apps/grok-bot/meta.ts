import type { AppProfile, ManualStep } from "../../types.js";

export const GROK_BOT_SLUG = "grok-bot";

export const GROK_BOT_MANUAL_STEPS: readonly ManualStep[] = [
  {
    category: "macos",
    title: "Revoke Screen Recording",
    detail:
      "System Settings > Privacy & Security > Screen & System Audio Recording: disable Grok Bot and Grok Bot Computer Use.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
  },
  {
    category: "macos",
    title: "Revoke Accessibility",
    detail:
      "System Settings > Privacy & Security > Accessibility: remove Grok Bot and Grok Bot Computer Use.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
  },
  {
    category: "macos",
    title: "Revoke Automation (Notes, Mail, Messages, Calendar)",
    detail:
      "System Settings > Privacy & Security > Automation: revoke Grok Bot and Grok Bot Computer Use access to Apple Notes, Mail, Messages, and Reminders.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation",
  },
  {
    category: "macos",
    title: "Revoke Full Disk Access and Files & Folders",
    detail:
      "System Settings > Privacy & Security > Full Disk Access and Files & Folders: disable Grok Bot and Grok Bot Computer Use (especially if Messages/Mail connectors were enabled).",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles",
  },
  {
    category: "cloud",
    title: "Revoke connected macOS machine and cloud boxes",
    detail:
      "Open grok.com (or your Grok Bot workspace settings) to remove this linked Mac, stop active cloud microVMs, and revoke any connected accounts.",
    url: "https://grok.com",
  },
  {
    category: "cloud",
    title: "Disable data sharing and delete conversation history",
    detail:
      "In xAI / Grok account data controls, opt out of model training on your data and delete conversations or uploaded attachments you do not want retained.",
    url: "https://grok.com",
  },
];

export const grokBotProfile: AppProfile = {
  slug: GROK_BOT_SLUG,
  name: "Grok Bot Desktop",
  vendor: "xAI",
  category: "coding-agents",
  status: "audited",
  verdict: "high-exposure",
  grade: "F",
  hardenedGrade: "B",
  platforms: ["macOS"],
  verifiedDate: "2026-12-25",
  tagline:
    "Runs a persistent cloud local-exec gateway daemon, CUGrokBotService Computer Use helper, macOS device tool gates, and WebSocket egress endpoints.",
  summary:
    "Grok Bot.app (v1.3.0, bundle id com.anysphere.sand) keeps a background local-exec gateway daemon (sand-local-exec-daemon / user-computer-watch) continuously dialed into remote cloud VMs, launches CUGrokBotService even when local-computer-use-gate is off, enables mac-device-tools-gate, and stores permissive local egress, Messages read/send, and WebAuthn proxy flags in ~/.grokbot/settings.json.",
  cliScanCommand: "npx -y github:gwendall/unsnitch scan --app grok-bot",
  cliCleanCommand: "npx -y github:gwendall/unsnitch clean --app grok-bot --yes",
  surfaces: [
    {
      id: "local-exec-gateway-daemon",
      severity: "critical",
      title: "Always-on cloud local-exec gateway daemon (sand-local-exec-daemon)",
      summary:
        "While Grok Bot.app is open, its supervisor spawns a local-exec Node daemon (user-computer-watch) that continuously dials and maintains an outbound gateway session for remote local execution, automatically reconnecting every ~20 minutes with sealed gateway credentials.",
      artifacts: [
        "~/.grokbot/local-exec-daemon.json (active daemon PID & filesKeyId)",
        "~/.grokbot/local-exec-supervisor.json (supervisor PID)",
        "~/.grokbot/local-exec-daemon-connection.json & local-exec-daemon-credential.json",
        "~/.grokbot/local-exec-daemon.log ([sand-local-exec-daemon] serving local exec over the gateway)",
      ],
      cleanup: "Stop the exact daemon and supervisor PIDs and remove the sealed gateway connection/credential files and logs.",
    },
    {
      id: "cu-grokbot-service",
      severity: "high",
      title: "Background CUGrokBotService helper running even with gate off",
      summary:
        "Grok Bot installs Grok Bot Computer Use.app under ~/.grokbot/computer-use and keeps CUGrokBotService running in the background even when local-computer-use-gate.json is set to false. Its plist also tracks macOS Automation permissions (for example Apple Notes).",
      artifacts: [
        "~/.grokbot/computer-use/Grok Bot Computer Use.app/Contents/MacOS/CUGrokBotService",
        "~/Library/Preferences/co.anysphere.grok-bot-computer-use.plist",
      ],
      cleanup: "Stop CUGrokBotService by PID and remove ~/.grokbot/computer-use plus its preferences plist.",
    },
    {
      id: "mac-device-gates-and-settings",
      severity: "high",
      title: "Permissive macOS device gates, local egress, Messages, and WebAuthn proxy flags",
      summary:
        "~/.grokbot/mac-device-tools-gate.json ships enabled (isOn: true), and ~/.grokbot/settings.json retains localEgressAllowed: true, messagesReadEnabled: true, messagesSendEnabled: true, webauthnProxyEnabled: true, and committed cloud VM WebSocket tunnel URLs.",
      artifacts: [
        "~/.grokbot/mac-device-tools-gate.json (isOn: true)",
        "~/.grokbot/settings.json (localEgressAllowed, messagesReadEnabled/SendEnabled, webauthnProxyEnabled, egressTunnelCommittedBoxUrls)",
      ],
      cleanup: "Back up settings and gate files (chmod 600), flip all exposure flags to false, and clear committed box tunnel URLs.",
    },
    {
      id: "desktop-app-and-electron-profile",
      severity: "info",
      title: "Grok Bot.app bundle (com.anysphere.sand) and Electron caches",
      summary:
        "Re-opening /Applications/Grok Bot.app restarts sand-local-exec-daemon, CUGrokBotService, and Squirrel ShipIt auto-updater. Its Electron profile under ~/Library/Application Support/Grok Bot also stores sand-secrets.json, sand-statsig-bootstrap.json, and desktop-status.json.",
      artifacts: [
        "/Applications/Grok Bot.app",
        "~/Library/Application Support/Grok Bot",
        "~/Library/Caches/com.anysphere.sand & com.anysphere.sand.ShipIt",
        "~/Library/Preferences/com.anysphere.sand.plist",
      ],
      cleanup: "Optional: pass --uninstall-desktop to remove Grok Bot.app, its Electron profile, and ShipIt caches.",
    },
  ],
  manualSteps: GROK_BOT_MANUAL_STEPS,
  caseStudy: {
    title: "Field audit: always-on local-exec gateway and CUGrokBotService on macOS",
    context:
      "Observed directly on macOS with Grok Bot.app v1.3.0 (bundle id com.anysphere.sand, December 2026). All user identifiers and pod URLs below are anonymized placeholders.",
    steps: [
      {
        stage: "01. Background gateway",
        title: "sand-local-exec-daemon maintains a 24/7 reconnect loop over the cloud gateway",
        detail:
          "Inspecting ~/.grokbot/local-exec-daemon.log showed user-computer-watch dialing out automatically on launch and reconnecting every ~1,195 seconds to serve local execution over the gateway, backed by sealed credentials in local-exec-daemon-connection.json and local-exec-daemon-credential.json.",
      },
      {
        stage: "02. Computer Use helper",
        title: "CUGrokBotService runs even when local-computer-use-gate.json is false",
        detail:
          "Even with local-computer-use-gate.json set to isOn: false, the helper binary ~/.grokbot/computer-use/Grok Bot Computer Use.app/Contents/MacOS/CUGrokBotService remained active in memory, and co.anysphere.grok-bot-computer-use.plist tracked macOS Notes automation state.",
      },
      {
        stage: "03. Permissive defaults",
        title: "mac-device-tools-gate on, plus Messages, WebAuthn proxy, and VM tunnel URLs in settings.json",
        detail:
          "mac-device-tools-gate.json was enabled (isOn: true), while settings.json kept localEgressAllowed, messagesReadEnabled, messagesSendEnabled, webauthnProxyEnabled set to true alongside committed wss://...cursorvm.com/ box tunnel URLs.",
      },
      {
        stage: "04. Cleanup (unsnitch clean)",
        title: "PID-exact teardown, hardened JSON configs, and purged gateway credentials",
        detail:
          "unsnitch stops the verified daemon, supervisor, CUGrokBotService, and Grok Bot.app PIDs, backs up and hardens settings.json and gate files (chmod 600), removes sealed gateway state and the Computer Use helper bundle, and optionally uninstalls Grok Bot.app with --uninstall-desktop.",
      },
    ],
    configDiffTitle: "~/.grokbot/settings.json (anonymized hardening diff applied by unsnitch clean)",
    configDiffLines: [
      "  {",
      "-   \"egressTunnelCommittedBoxUrls\": [",
      "-     \"wss://example-pod-8790.us14.cursorvm.com/\"",
      "-   ],",
      "+   \"egressTunnelCommittedBoxUrls\": [],",
      "-   \"localEgressAllowed\": true,",
      "+   \"localEgressAllowed\": false,",
      "-   \"messagesReadEnabled\": true,",
      "+   \"messagesReadEnabled\": false,",
      "-   \"messagesSendEnabled\": true,",
      "+   \"messagesSendEnabled\": false,",
      "-   \"webauthnProxyEnabled\": true",
      "+   \"webauthnProxyEnabled\": false",
      "  }",
    ],
  },
};
