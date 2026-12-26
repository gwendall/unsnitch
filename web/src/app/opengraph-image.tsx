import { ImageResponse } from "next/og";
import { APPS } from "@/data/catalog";

export const alt = "unsnitch - Audit and clean AI desktop bridges on your machine";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const audited = APPS.filter((a) => a.status === "audited").length;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fafafa",
          color: "#0a0a0a",
          padding: "72px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 28,
            fontFamily: "monospace",
            color: "#525252",
          }}
        >
          <span style={{ color: "#0a0a0a", fontWeight: 700 }}>unsnitch.ai</span>
          <span>{audited} audited apps / open source</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: 72,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            See what your AI tools touch. Cut the bridges.
          </div>
          <div style={{ fontSize: 30, color: "#525252", lineHeight: 1.4 }}>
            Offline, zero-dependency CLI &amp; field audit registry for ChatGPT Desktop, Grok Bot,
            Claude Code, T3 Code, and AI-first desktop tools.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#111111",
            color: "#fafafa",
            borderRadius: 12,
            padding: "22px 28px",
            fontFamily: "monospace",
            fontSize: 28,
          }}
        >
          <span>$ curl -fsSL https://unsnitch.ai/run.sh | sh</span>
          <span style={{ color: "#4ade80", fontSize: 22 }}>read-only</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
