"use client";

import { motion } from "motion/react";
import { Database, Globe, Layers, Server, Zap } from "lucide-react";
import type { MetricsSnapshot, SimulationState } from "../types";

interface SystemTopologyProps {
  scenarioId: string;
  metrics: MetricsSnapshot;
  parameters: SimulationState["parameters"];
  selectedSource: string | null;
  onSelectSource: (source: string | null) => void;
}

type NodeStatus = "healthy" | "warn" | "critical";

function statusStyles(status: NodeStatus) {
  if (status === "critical") {
    return {
      ring: "border-rose-500/70 bg-rose-950/50 shadow-[0_0_20px_rgba(244,63,94,0.28)]",
      dot: "bg-rose-400",
      text: "text-rose-300",
      pulse: true,
    };
  }
  if (status === "warn") {
    return {
      ring: "border-amber-500/60 bg-amber-950/40 shadow-[0_0_15px_rgba(245,158,11,0.2)]",
      dot: "bg-amber-400",
      text: "text-amber-300",
      pulse: false,
    };
  }
  return {
    ring: "border-emerald-500/40 bg-slate-900/90 shadow-[0_0_12px_rgba(16,185,129,0.12)]",
    dot: "bg-emerald-400",
    text: "text-emerald-300",
    pulse: false,
  };
}

export function SystemTopology({
  scenarioId,
  metrics,
  parameters,
  selectedSource,
  onSelectSource,
}: SystemTopologyProps) {
  const isQueue = scenarioId === "never-ending-queue";

  const gatewayStatus: NodeStatus =
    metrics.errorRate > 15 ? "critical" : metrics.errorRate > 4 ? "warn" : "healthy";
  const appStatus: NodeStatus =
    metrics.appCpu > 85 ? "critical" : metrics.appCpu > 65 ? "warn" : "healthy";
  const cacheOrQueueStatus: NodeStatus = isQueue
    ? metrics.queueBacklog > 3000
      ? "critical"
      : metrics.queueBacklog > 1000
        ? "warn"
        : "healthy"
    : metrics.cacheHitRate < 40
      ? "critical"
      : metrics.cacheHitRate < 75
        ? "warn"
        : "healthy";
  const dbStatus: NodeStatus =
    metrics.dbCpu > 85 ? "critical" : metrics.dbCpu > 65 ? "warn" : "healthy";

  const toggle = (src: string) =>
    onSelectSource(selectedSource === src ? null : src);

  const pulseDuration = Math.max(0.6, 2.4 - metrics.rps / 1500);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Live System Topology
          </h3>
        </div>
        <span className="text-[11px] text-slate-500">
          {selectedSource ? `Filtering logs: ${selectedSource}` : "Click node to filter logs"}
        </span>
      </div>

      {/* Desktop/Tablet Topology Flow */}
      <div className="relative flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <TopologyNode
          title="Traffic"
          metric={`${metrics.rps} rps`}
          sub={`${metrics.errorRate.toFixed(1)}% err`}
          status={gatewayStatus}
          icon={<Globe className="h-4 w-4" />}
          active={selectedSource === null}
          onClick={() => onSelectSource(null)}
        />

        <TrafficLink duration={pulseDuration} hot={gatewayStatus !== "healthy"} />

        <TopologyNode
          title={isQueue ? "Auth API" : "App Pods"}
          metric={`CPU ${metrics.appCpu.toFixed(0)}%`}
          sub={`${parameters.appCapacity} pods`}
          status={appStatus}
          icon={<Server className="h-4 w-4" />}
          active={selectedSource === "app"}
          onClick={() => toggle("app")}
        />

        <TrafficLink
          duration={pulseDuration * 0.9}
          hot={cacheOrQueueStatus !== "healthy"}
        />

        <TopologyNode
          title={isQueue ? "Queue" : "Redis Cache"}
          metric={
            isQueue
              ? `${metrics.queueBacklog} msgs`
              : `${metrics.cacheHitRate.toFixed(0)}% hit`
          }
          sub={
            isQueue
              ? `${parameters.workerThroughput}/m drain`
              : parameters.stampedeActive
                ? "STAMPEDE"
                : "TTL cache"
          }
          status={cacheOrQueueStatus}
          icon={isQueue ? <Layers className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
          active={selectedSource === (isQueue ? "queue" : "cache")}
          onClick={() => toggle(isQueue ? "queue" : "cache")}
        />

        <TrafficLink
          duration={Math.max(0.45, pulseDuration * (metrics.dbCpu > 80 ? 0.6 : 1.2))}
          hot={dbStatus !== "healthy"}
        />

        <TopologyNode
          title="PostgreSQL"
          metric={`CPU ${metrics.dbCpu.toFixed(0)}%`}
          sub={`${metrics.dbConnections}/${parameters.dbPoolSize} conn`}
          status={dbStatus}
          icon={<Database className="h-4 w-4" />}
          active={selectedSource === "db"}
          onClick={() => toggle("db")}
        />
      </div>
    </div>
  );
}

function TopologyNode({
  title,
  metric,
  sub,
  status,
  icon,
  active,
  onClick,
}: {
  title: string;
  metric: string;
  sub: string;
  status: NodeStatus;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  const st = statusStyles(status);
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.98 }}
      className={`relative flex flex-1 flex-col items-start rounded-xl border p-3 text-left transition ${st.ring} ${
        active ? "ring-2 ring-cyan-400/70" : ""
      }`}
    >
      {st.pulse && (
        <span className="absolute right-2.5 top-2.5 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
        </span>
      )}
      <div className={`flex items-center gap-1.5 text-xs font-semibold ${st.text}`}>
        {icon}
        <span>{title}</span>
      </div>
      <p className="mt-1.5 font-mono text-sm font-bold text-white">{metric}</p>
      <p className="mt-0.5 font-mono text-[10px] text-slate-400">{sub}</p>
    </motion.button>
  );
}

function TrafficLink({ duration, hot }: { duration: number; hot: boolean }) {
  return (
    <div className="relative hidden h-1 w-8 shrink-0 overflow-hidden rounded-full bg-slate-800 sm:block">
      <motion.div
        className={`absolute top-0 h-full w-3 rounded-full ${
          hot ? "bg-rose-400" : "bg-emerald-400"
        }`}
        animate={{ x: [-12, 36] }}
        transition={{ repeat: Infinity, duration, ease: "linear" }}
      />
    </div>
  );
}
