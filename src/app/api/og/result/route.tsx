import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { decodeResultSearchParams } from "@/lib/security/resultToken";
import { getScenarioById } from "@/games/production-down/scenarios";

export async function GET(request: NextRequest) {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const result = decodeResultSearchParams(searchParams);

  const scenario = result ? getScenarioById(result.scenarioId) : undefined;
  const title = scenario?.title ?? "Production Down";
  const scoreText = result ? `${result.score} / 100` : "Incident Report";
  const gradeText = result ? `Grade ${result.grade}` : "SkillVerse";
  const statusText = result
    ? result.outcome === "resolved"
      ? "SERVICE RESTORED"
      : "SLA BREACHED"
    : "SIMULATION";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#090d16",
          color: "#f8fafc",
          padding: "56px",
          fontFamily: "sans-serif",
          border: "8px solid #10b981",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#34d399" }}>
            SkillVerse · Production Down
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              padding: "8px 20px",
              borderRadius: 999,
              backgroundColor: result?.outcome === "resolved" ? "#064e3b" : "#4c0519",
              color: result?.outcome === "resolved" ? "#6ee7b7" : "#fda4af",
            }}
          >
            {statusText}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: "flex", gap: 36, marginTop: 12 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 20, color: "#94a3b8" }}>Score</span>
              <span style={{ fontSize: 44, fontWeight: 800, color: "#ffffff" }}>{scoreText}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 20, color: "#94a3b8" }}>Rank</span>
              <span style={{ fontSize: 44, fontWeight: 800, color: "#38bdf8" }}>{gradeText}</span>
            </div>
            {result && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 20, color: "#94a3b8" }}>Time / Budget</span>
                <span style={{ fontSize: 44, fontWeight: 800, color: "#e2e8f0" }}>
                  {result.elapsedSec}s · ${result.budgetLeft}
                </span>
              </div>
            )}
          </div>
        </div>

        <div style={{ fontSize: 22, color: "#64748b" }}>
          Debug real-world outages in your browser · skillverse
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
