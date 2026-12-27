import type { AppProfile, ManualStep } from "../../types.js";

export const T3_CODE_SLUG = "t3-code";

export const T3_MANUAL_STEPS: readonly ManualStep[] = [
  {
    category: "macos",
    title: "Export telemetry opt-out env vars or install T3 Managed Policy",
    detail:
      "Add `export T3CODE_TELEMETRY_ENABLED=false` and `export DO_NOT_TRACK=1` to your shell profile, or create `/Library/Application Support/T3Code/policy.json` with limits `{ connect: false, telemetry: false, previewTunnel: false, browserCookieImport: false, webhookTasks: false }` to lock down T3 Code system-wide.",
  },
  {
    category: "macos",
    title: "Revoke macOS Privacy permissions (Screen Recording, Accessibility, Automation)",
    detail:
      "System Settings > Privacy & Security: review and remove T3 Code (Beta) from Screen Recording, Accessibility, Automation (AppleEvents), Calendars, Microphone, Camera, and Local Network.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
  },
  {
    category: "cloud",
    title: "Unlink this Mac from T3 Connect / Cloud Link",
    detail:
      "Open app.t3.codes > Settings > Connections and revoke this environment's relay link, Cloudflare Tunnel registration, and any paired mobile devices.",
    url: "https://app.t3.codes/settings",
  },
];

export const t3CodeProfile: AppProfile = {
  slug: T3_CODE_SLUG,
  name: "T3 Code",
  vendor: "T3 Tools",
  category: "agent-wrappers",
  status: "audited",
  verdict: "high-exposure",
  grade: "D",
  hardenedGrade: "B",
  platforms: ["macOS", "Linux", "Windows"],
  verifiedDate: "2026-12-26",
  tagline:
    "Defaults loopback preview tunnel and agent browser access on, writes world-writable 0666 Clerk JWT tokens, caches 210 MB of cross-provider AI sessions, and enables relay telemetry unless opted out.",
  summary:
    "Auditing T3 Code (Beta) v0.1.14 (com.t3tools.t3code) on macOS revealed default-on server exposure flags (enablePreviewTunnel = true, enableAgentBrowserAccess = true, requireConnectDeviceApproval = false), a world-writable 0666 clerk-tokens.json alongside a persistent Cloud Link Ed25519 key pair, 210 MB of cross-provider usage caches scraped from ~/.codex/sessions, ~/.claude/projects, and Antigravity conversation DBs, plus default-on relay telemetry and 210 MB+ of local NDJSON trace logs.",
  cliScanCommand: "npx -y github:gwendall/unsnitch scan --app t3-code",
  cliCleanCommand: "npx -y github:gwendall/unsnitch clean --app t3-code --yes",
  surfaces: [
    {
      id: "t3-default-tunnel-and-browser-flags",
      severity: "high",
      title: "Default-on loopback preview tunnel, agent browser access, and unapproved Connect keys",
      summary:
        "In T3 Code ServerSettings, enablePreviewTunnel defaults to true (exposing localhost ports over /api/preview/tunnel), enableAgentBrowserAccess defaults to true, and requireConnectDeviceApproval defaults to false so new T3 Connect device keys do not wait for approval.",
      artifacts: [
        "~/.t3/userdata/settings.json: enablePreviewTunnel = false",
        "~/.t3/userdata/settings.json: enableAgentBrowserAccess = false",
        "~/.t3/userdata/settings.json: requireConnectDeviceApproval = true",
      ],
      cleanup:
        "Back up ~/.t3/userdata/settings.json (chmod 600) and write explicit lockdown flags plus deny cross-provider usageAccess.",
    },
    {
      id: "t3-clerk-token-and-cloud-link",
      severity: "high",
      title: "World-writable Clerk JWT (0666) and persistent Cloud Link Ed25519 key pair",
      summary:
        "~/.t3/userdata/clerk-tokens.json stores __clerk_client_jwt with mode 0666 (-rw-rw-rw-) on disk, alongside ~/.t3/userdata/secrets/cloud-link-ed25519-key-pair.bin used to authenticate T3 Cloud Link / Cloudflare Tunnel / t3_relay remote sessions.",
      artifacts: [
        "~/.t3/userdata/clerk-tokens.json (0666 permissions)",
        "~/.t3/userdata/secrets/cloud-link-ed25519-key-pair.bin",
      ],
      cleanup:
        "Remove clerk-tokens.json and cloud-link-ed25519-key-pair.bin to sever T3 Connect / Cloud Link while keeping local statev2.sqlite threads intact.",
    },
    {
      id: "t3-cross-provider-session-scraping",
      severity: "high",
      title: "Cross-provider session scraping caches (~210 MB across Codex, Claude, Antigravity)",
      summary:
        "When providerInstances.<id>.usageAccess is allowed, T3 Code scans local session transcripts and databases from other AI tools (4,429 Codex/Claude files and 639 Antigravity DBs observed on a live host) into large local caches under ~/.t3/userdata/.",
      artifacts: [
        "~/.t3/userdata/usage-scan-cache-v18.json (160 MB observed)",
        "~/.t3/userdata/usage-antigravity-cache-v1.json (49 MB observed)",
        "~/.t3/usage-host-id",
      ],
      cleanup:
        "Flip providerInstances.<id>.usageAccess to denied in settings.json and delete the cross-provider usage caches and usage-host-id.",
    },
    {
      id: "t3-relay-telemetry-and-trace-logs",
      severity: "medium",
      title: "Default-on relay telemetry, persistent anonymous-id, and 210 MB+ NDJSON trace logs",
      summary:
        "T3 Code enables relay tracing by default outside CI unless T3CODE_TELEMETRY_ENABLED=false, DO_NOT_TRACK=1, or OTEL_SDK_DISABLED=true is set (or disabled via macOS Managed Policy). It also stores ~/.t3/userdata/anonymous-id and rotates 200+ MB of desktop and server trace logs.",
      artifacts: [
        "~/.t3/userdata/anonymous-id",
        "~/.t3/userdata/logs/desktop.trace.ndjson* & server.trace.ndjson*",
        "/Library/Application Support/T3Code/policy.json (official macOS policy path)",
      ],
      cleanup:
        "Remove anonymous-id and rotated trace logs, and export T3CODE_TELEMETRY_ENABLED=false + DO_NOT_TRACK=1 (or apply T3 Managed Policy).",
    },
    {
      id: "t3-desktop-bundle-and-tcc",
      severity: "info",
      title: "Broad macOS TCC entitlements (AppleEvents, Screen Recording, Calendars, Mic, Camera)",
      summary:
        "T3 Code (Beta).app declares NSAllowsArbitraryLoads, disable-library-validation, automation.apple-events, Screen Recording (SnapShot), Calendars full access, Microphone, Camera, Bluetooth, and Local Network usage descriptions.",
      artifacts: [
        "/Applications/T3 Code (Beta).app (com.t3tools.t3code)",
        "~/Library/Application Support/t3code-v2",
        "~/Library/Caches/com.t3tools.t3code & t3code-updater",
      ],
      cleanup:
        "Optional: pass --uninstall-desktop to remove T3 Code.app and its Electron profile, and review macOS Privacy & Security panes.",
    },
  ],
  manualSteps: T3_MANUAL_STEPS,
  caseStudy: {
    title: "Field audit: 210 MB cross-provider scrape, 0666 Clerk JWT, and loopback tunnel defaults",
    context:
      "Observed directly on macOS running T3 Code (Beta) v0.1.14 (December 2026). All user paths, tokens, and session IDs are anonymized.",
    steps: [
      {
        stage: "01. Hidden defaults",
        title: "Loopback preview tunnel and agent browser access default to ON in ServerSettings",
        detail:
          "Inspecting app.asar revealed enablePreviewTunnel defaults to true (forwarding loopback ports via /api/preview/tunnel), enableAgentBrowserAccess defaults to true, and requireConnectDeviceApproval defaults to false even when absent from settings.json.",
      },
      {
        stage: "02. Auth & relay state",
        title: "clerk-tokens.json written with 0666 mode next to Cloud Link Ed25519 keys",
        detail:
          "~/.t3/userdata/clerk-tokens.json held a live __clerk_client_jwt with -rw-rw-rw- permissions alongside ~/.t3/userdata/secrets/cloud-link-ed25519-key-pair.bin for T3 Connect / Cloudflare Tunnel relay authentication.",
      },
      {
        stage: "03. Cross-provider scrape",
        title: "210 MB of cached metadata across 4,429 Codex/Claude files and 639 Antigravity DBs",
        detail:
          "With providerInstances.*.usageAccess set to allowed, T3 Code indexed local session logs from separate AI tools into usage-scan-cache-v18.json (160 MB) and usage-antigravity-cache-v1.json (49 MB), alongside 210 MB of NDJSON trace logs.",
      },
      {
        stage: "04. Hardening (unsnitch clean)",
        title: "Explicit settings lockdown and relay teardown while preserving local statev2.sqlite",
        detail:
          "unsnitch writes explicit lockdown flags into ~/.t3/userdata/settings.json (chmod 600 backup), sets provider usageAccess to denied, removes Clerk/Cloud Link key files, usage scrape caches, anonymous-id, and trace logs without deleting local thread history.",
      },
    ],
    configDiffTitle: "~/.t3/userdata/settings.json (anonymized hardening diff applied by unsnitch clean)",
    configDiffLines: [
      "  {",
      "    \"idleCompaction\": \"onReturn\",",
      "+   \"enablePreviewTunnel\": false,",
      "+   \"enableAgentBrowserAccess\": false,",
      "+   \"requireConnectDeviceApproval\": true,",
      "+   \"enableAgentDeviceAccess\": false,",
      "    \"providerInstances\": {",
      "      \"codex\": {",
      "        \"driver\": \"codex\",",
      "-       \"usageAccess\": \"allowed\"",
      "+       \"usageAccess\": \"denied\"",
      "      }",
      "    }",
      "  }",
    ],
  },
};
