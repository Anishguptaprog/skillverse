"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import { Database, Globe, Layers, Server, Zap } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { FLOW_COLORS, RequestFlow } from "./RequestFlow";
import type { MetricsSnapshot, SimulationState } from "../types";

interface SystemTopologyProps {
  metrics: MetricsSnapshot;
  parameters: SimulationState["parameters"];
  selectedSource: string | null;
  /** Omit for a display-only topology. */
  onSelectSource?: (source: string | null) => void;
  /** Freezes the traffic animation. */
  paused?: boolean;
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
  metrics,
  parameters,
  selectedSource,
  onSelectSource,
  paused = false,
}: SystemTopologyProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const isQueue = parameters.queueArrivalRate > 0;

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

  const toggle = (src: string) => onSelectSource?.(selectedSource === src ? null : src);

  const legend: [string, string][] = isQueue
    ? [
        [FLOW_COLORS.request, "Incoming"],
        [FLOW_COLORS.miss, "Waiting in queue"],
        [FLOW_COLORS.hit, "Delivered"],
        [FLOW_COLORS.failed, "Failed"],
      ]
    : [
        [FLOW_COLORS.request, "Request"],
        [FLOW_COLORS.hit, "Served from cache"],
        [FLOW_COLORS.miss, "Needs the database"],
        [FLOW_COLORS.failed, "Failed"],
      ];
  if (parameters.rateLimitFactor < 1) legend.push([FLOW_COLORS.shed, "Throttled"]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Live System Topology
          </h3>
        </div>
        {onSelectSource && (
          <span className="text-[11px] text-slate-400">
            {selectedSource ? `Filtering logs: ${selectedSource}` : "Click node to filter logs"}
          </span>
        )}
      </div>

      <div
        ref={stageRef}
        className="relative flex flex-col items-stretch gap-8 sm:flex-row sm:gap-[8%]"
      >
        <RequestFlow
          stageRef={stageRef}
          isQueue={isQueue}
          metrics={metrics}
          parameters={parameters}
          paused={paused}
        />

        <TopologyNode
          title="Traffic"
          metric={<><AnimatedNumber value={metrics.rps} /> rps</>}
          sub={`${metrics.errorRate.toFixed(1)}% err`}
          level={metrics.errorRate}
          status={gatewayStatus}
          icon={<Globe className="h-4 w-4" />}
          active={selectedSource === null}
          onClick={() => onSelectSource?.(null)}
        />

        <TopologyNode
          title={isQueue ? "API" : "App Pods"}
          metric={<>CPU <AnimatedNumber value={metrics.appCpu} />%</>}
          sub={`${parameters.appCapacity} pods`}
          level={metrics.appCpu}
          status={appStatus}
          icon={<Server className="h-4 w-4" />}
          active={selectedSource === "app"}
          onClick={() => toggle("app")}
        />

        <TopologyNode
          title={isQueue ? "Queue" : "Redis Cache"}
          metric={
            isQueue ? (
              <><AnimatedNumber value={metrics.queueBacklog} /> msgs</>
            ) : (
              <><AnimatedNumber value={metrics.cacheHitRate} />% hit</>
            )
          }
          sub={
            isQueue
              ? `${parameters.workerThroughput}/m drain`
              : parameters.stampedeActive
                ? "STAMPEDE"
                : "TTL cache"
          }
          level={isQueue ? Math.min(100, metrics.queueBacklog / 80) : metrics.cacheHitRate}
          status={cacheOrQueueStatus}
          icon={isQueue ? <Layers className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
          active={selectedSource === (isQueue ? "queue" : "cache")}
          onClick={() => toggle(isQueue ? "queue" : "cache")}
        />

        <TopologyNode
          title="PostgreSQL"
          metric={<>CPU <AnimatedNumber value={metrics.dbCpu} />%</>}
          sub={`${metrics.dbConnections}/${parameters.dbPoolSize} conn`}
          level={metrics.dbCpu}
          status={dbStatus}
          icon={<Database className="h-4 w-4" />}
          active={selectedSource === "db"}
          onClick={() => toggle("db")}
        />
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
        {legend.map(([color, label]) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TopologyNode({
  title,
  metric,
  sub,
  level,
  status,
  icon,
  active,
  onClick,
}: {
  title: string;
  metric: React.ReactNode;
  sub: string;
  /** 0-100 fill of the bar along the bottom edge. */
  level: number;
  status: NodeStatus;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  const st = statusStyles(status);
  return (
    <motion.button
      type="button"
      data-flow-node
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.98 }}
      className={`relative z-10 flex flex-1 items-center justify-between gap-2 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors duration-500 sm:flex-col sm:items-start sm:justify-start sm:gap-0 sm:py-4 ${st.ring} ${
        active ? "ring-2 ring-cyan-400/70" : ""
      }`}
    >
      {st.pulse && (
        <span className="absolute right-1.5 top-1.5 flex h-2 w-2 sm:right-2.5 sm:top-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
        </span>
      )}
      <div className={`flex items-center gap-1.5 text-xs font-semibold ${st.text}`}>
        {icon}
        <span>{title}</span>
      </div>
      <p className="ml-auto font-mono text-sm font-bold text-white sm:ml-0 sm:mt-1.5">{metric}</p>
      <p className="font-mono text-[11px] text-slate-400 sm:mt-0.5">{sub}</p>
      <motion.span
        className={`absolute bottom-0 left-0 h-1 w-full origin-left ${st.dot}`}
        initial={false}
        animate={{ scaleX: level / 100 }}
        transition={{ type: "spring", stiffness: 90, damping: 18 }}
      />
    </motion.button>
  );
}
