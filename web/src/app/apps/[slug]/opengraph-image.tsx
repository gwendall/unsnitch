import { ImageResponse } from "next/og";
import {
  APP_CATEGORY_LABELS,
  APPS,
  PRIVACY_GRADE_LABELS,
  getApp,
  type PrivacyGrade,
} from "@/data/catalog";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const OG_GRADE_COLORS: Readonly<
  Record<PrivacyGrade, { readonly bg: string; readonly fg: string; readonly chip: string }>
> = {
  A: { bg: "#f0fdf4", fg: "#166534", chip: "#166534" },
  B: { bg: "#f0fdfa", fg: "#115e59", chip: "#0f766e" },
  C: { bg: "#fefce8", fg: "#854d0e", chip: "#a16207" },
  D: { bg: "#fff7ed", fg: "#9a3412", chip: "#c2410c" },
  F: { bg: "#fef2f2", fg: "#991b1b", chip: "#991b1b" },
};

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
  const grade = app?.grade;
  const gradeLabel = grade ? PRIVACY_GRADE_LABELS[grade].toUpperCase() : "QUEUED";
  const colors = grade
    ? OG_GRADE_COLORS[grade]
    : { bg: "#f5f5f5", fg: "#525252", chip: "#525252" };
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
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {app?.hardenedGrade ? (
              <span style={{ fontSize: 20, color: "#525252" }}>
                after clean: {app.hardenedGrade}
              </span>
            ) : null}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                backgroundColor: colors.bg,
                color: colors.fg,
                border: "1px solid #d4d4d4",
                borderRadius: 10,
                padding: "8px 18px",
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              {grade ? (
                <span
                  style={{
                    backgroundColor: colors.chip,
                    color: "#ffffff",
                    borderRadius: 6,
                    padding: "2px 12px",
                    fontSize: 28,
                    fontWeight: 700,
                  }}
                >
                  {grade}
                </span>
              ) : null}
              <span>{gradeLabel}</span>
            </div>
          </div>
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
