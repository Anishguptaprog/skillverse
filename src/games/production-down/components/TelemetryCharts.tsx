"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MetricKey, MetricsSnapshot } from "../types";

interface TelemetryChartsProps {
  history: MetricsSnapshot[];
  relevantMetrics: MetricKey[];
}

export function TelemetryCharts({ history, relevantMetrics }: TelemetryChartsProps) {
  const data = history.map((point) => ({
    time: `${point.elapsedSeconds}s`,
    latencyMs: point.latencyMs,
    errorRate: point.errorRate,
    dbCpu: point.dbCpu,
    appCpu: point.appCpu,
    cacheHitRate: point.cacheHitRate,
    queueBacklog: point.queueBacklog,
    systemHealth: point.systemHealth,
  }));

  const showQueue = relevantMetrics.includes("queueBacklog");
  const showCache = relevantMetrics.includes("cacheHitRate");

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Latency (ms) & Health (%)
          </h3>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
              <YAxis yAxisId="left" stroke="#64748b" fontSize={11} width={44} />
              <YAxis yAxisId="right" orientation="right" domain={[0, 100]} stroke="#64748b" fontSize={11} width={32} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  fontSize: "12px",
                }}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="latencyMs"
                name="Latency (ms)"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.15}
                isAnimationActive={false}
              />
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="systemHealth"
                name="Health (%)"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.08}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {showQueue
              ? "Queue Backlog & Error Rate"
              : showCache
                ? "DB CPU vs. Cache Hit Rate (%)"
                : "DB CPU vs. App CPU (%)"}
          </h3>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
              <YAxis yAxisId="left" stroke="#64748b" fontSize={11} width={44} />
              {showQueue && (
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} stroke="#64748b" fontSize={11} width={32} />
              )}
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  fontSize: "12px",
                }}
              />
              {/* Series must be direct children: recharts 2 skips fragments on React 19. */}
              <Area
                yAxisId="left"
                type="monotone"
                dataKey={showQueue ? "queueBacklog" : "dbCpu"}
                name={showQueue ? "Queue Backlog" : "DB CPU %"}
                stroke={showQueue ? "#38bdf8" : "#f43f5e"}
                fill={showQueue ? "#38bdf8" : "#f43f5e"}
                fillOpacity={0.15}
                isAnimationActive={false}
              />
              <Area
                yAxisId={showQueue ? "right" : "left"}
                type="monotone"
                dataKey={showQueue ? "errorRate" : showCache ? "cacheHitRate" : "appCpu"}
                name={showQueue ? "Error Rate %" : showCache ? "Cache Hit %" : "App CPU %"}
                stroke={showQueue ? "#f43f5e" : "#10b981"}
                fill={showQueue ? "#f43f5e" : "#10b981"}
                fillOpacity={0.15}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
