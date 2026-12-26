import { ImageResponse } from "next/og";
import { APP_CATEGORY_LABELS, APPS, getApp } from "@/data/catalog";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return APPS.map((app) => ({ slug: app.slug }));
}

export default async function AppOpenGraphImage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;
  const app = getApp(slug);

  const title = app ? app.name : "unsnitch";
  const vendor = app
    ? `${app.vendor} / ${APP_CATEGORY_LABELS[app.category]} / ${app.platforms.join(", ")}`
    : "unsnitch.ai";
  const isAudited = app?.status === "audited";
  const status = !isAudited
    ? "QUEUED"
    : app?.verdict === "high-exposure"
      ? "HIGH EXPOSURE"
      : app?.verdict === "moderate-exposure"
        ? "MODERATE"
        : app?.verdict === "clean"
          ? "CLEAN"
          : "AUDITED";
  const badgeBg =
    status === "HIGH EXPOSURE"
      ? "#fef2f2"
      : status === "MODERATE"
        ? "#fefce8"
        : status === "CLEAN" || status === "AUDITED"
          ? "#f0fdf4"
          : "#f5f5f5";
  const badgeColor =
    status === "HIGH EXPOSURE"
      ? "#991b1b"
      : status === "MODERATE"
        ? "#854d0e"
        : status === "CLEAN" || status === "AUDITED"
          ? "#166534"
          : "#525252";
  const tagline = app?.tagline ?? "Audit and clean AI desktop bridges on your machine.";
  const cmd = app?.cliScanCommand ?? "curl -fsSL https://unsnitch.ai/run.sh | sh";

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
            fontFamily: "monospace",
            fontSize: 26,
          }}
        >
          <span style={{ fontWeight: 700 }}>unsnitch.ai</span>
          <span
            style={{
              backgroundColor: badgeBg,
              color: badgeColor,
              border: "1px solid #d4d4d4",
              borderRadius: 8,
              padding: "6px 16px",
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            {status}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontFamily: "monospace", fontSize: 26, color: "#525252" }}>{vendor}</div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: 28, color: "#525252", lineHeight: 1.4 }}>{tagline}</div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            backgroundColor: "#111111",
            color: "#fafafa",
            borderRadius: 12,
            padding: "20px 26px",
            fontFamily: "monospace",
            fontSize: 24,
          }}
        >
          <span>$ {cmd}</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
