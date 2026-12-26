"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Flame,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Server,
  Terminal,
  Wrench,
} from "lucide-react";
import { useProductionDownStore } from "./useProductionDownStore";
import { TelemetryCharts } from "./TelemetryCharts";
import { SystemTopology } from "./SystemTopology";
import { CoOpPanel, type ChatItem } from "./CoOpPanel";
import { ResultBurst } from "./ResultBurst";
import { canExecuteAction, isActionLocked } from "../engine/simulator";
import { PRODUCTION_DOWN_SCENARIOS } from "../scenarios";
import { DAILY_SLUG } from "../scenarios/daily";
import { TWISTS } from "../scenarios/twists";
import { useToday } from "./useToday";
import { currentStreak, recordDaily, recordScenario } from "@/lib/progress";
import { updateProgress, useProgress } from "@/lib/useProgress";
import { encodeResultSearchParams } from "@/lib/security/resultToken";
import {
  buildWsUrl,
  createCoOpRoom,
  type CoOpGameEvent,
  type CoOpServerMessage,
} from "@/lib/multiplayer/wsClient";
import type { CoOpRole } from "@/lib/multiplayer/types";
import { LEARN_GUIDES } from "@/lib/guides";
import { Badge } from "@/components/ui/Badge";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { AdSlot } from "@/components/platform/AdSlot";
import { hashSeed, shuffleWithSeed } from "@/lib/prng";

interface IncidentWorkspaceProps {
  initialScenarioSlug?: string;
  initialRoomId?: string;
  initialInviteToken?: string;
  initialRole?: CoOpRole;
}

interface ActionFeedback {
  id: string;
  label: string;
  quality: "helpful" | "neutral" | "harmful";
  explanation: string;
  deltas: string[];
}

export function IncidentWorkspace({
  initialScenarioSlug,
  initialRoomId,
  initialInviteToken,
  initialRole,
}: IncidentWorkspaceProps) {
  const {
    scenario,
    sim,
    twist,
    autoTick,
    selectScenario,
    loadRun,
    start,
    tick,
    runAction,
    goToDiagnosis,
    submitDiagnosis,
    toggleAutoTick,
    restart,
  } = useProductionDownStore();

  const [mobileTab, setMobileTab] = useState<"telemetry" | "logs" | "actions">("telemetry");
  const [infoTab, setInfoTab] = useState<"logs" | "deps" | "deploys">("logs");
  const [logSourceFilter, setLogSourceFilter] = useState<string | null>(null);
  const [selectedCause, setSelectedCause] = useState<string>("");
  const [copiedShare, setCopiedShare] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  // M2 Co-op state
  const [coopConnected, setCoopConnected] = useState(false);
  const [coopRole, setCoopRole] = useState<CoOpRole>(initialRole ?? "app");
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatItem[]>([]);
  const [coopError, setCoopError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Only the link decides here; depending on the current scenario would undo the dropdown.
    if (initialScenarioSlug) selectScenario(initialScenarioSlug);
  }, [initialScenarioSlug, selectScenario]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 7000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const isDaily = scenario.slug === DAILY_SLUG;
  const progress = useProgress();
  const today = useToday();

  useEffect(() => {
    if (sim.phase !== "completed" || !sim.score) return;
    const { total, grade } = sim.score;
    updateProgress((p) =>
      isDaily ? recordDaily(p, sim.seed, total, grade) : recordScenario(p, scenario.id, total, grade),
    );
  }, [sim.phase, sim.score, sim.seed, isDaily, scenario.id]);

  const newSeed = () => Date.now() >>> 0;
  const playScenario = (...args: Parameters<typeof selectScenario>) => {
    if (!sendCoOp("reset", `${args[0]}:${newSeed()}`)) {
      clearRunUi();
      selectScenario(...args);
    }
    window.scrollTo({ top: 0 });
  };
  const currentIndex = PRODUCTION_DOWN_SCENARIOS.findIndex((s) => s.id === scenario.id);
  const upNext = PRODUCTION_DOWN_SCENARIOS.map(
    (_, i, all) => all[(currentIndex + 1 + i) % all.length]!,
  ).filter((s) => s.id !== scenario.id);
  const nextScenario = upNext.find((s) => !progress.best[s.id]) ?? upNext[0]!;
  const nextTwist = TWISTS[(TWISTS.findIndex((t) => t.id === twist?.id) + 1) % TWISTS.length]!;

  const rootCauseOptions = useMemo(
    () => shuffleWithSeed(scenario.rootCauseOptions, sim.seed ^ hashSeed(scenario.id)),
    [scenario, sim.seed],
  );

  /**
   * Sends a game event to the room. Both players, the sender included, apply it when the server
   * echoes it back. Returns false in solo play, where the caller applies it directly.
   */
  const sendCoOp = (type: CoOpGameEvent, payload = "") => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return false;
    wsRef.current.send(JSON.stringify({ type, payload }));
    return true;
  };

  useEffect(() => {
    if (sim.phase !== "active" || !autoTick) return;
    // In co-op mode, only the Application Engineer drives the shared auto-tick clock.
    if (coopConnected && coopRole !== "app") return;
    const timer = setInterval(() => {
      if (!sendCoOp("tick")) tick();
    }, 6000);
    return () => clearInterval(timer);
  }, [sim.phase, autoTick, tick, coopConnected, coopRole]);

  const closeSocket = () => {
    const ws = wsRef.current;
    wsRef.current = null;
    ws?.close();
  };

  const clearRunUi = () => {
    setSelectedCause("");
    setFeedback(null);
    setLogSourceFilter(null);
  };

  const connectToRoom = (
    roomId: string,
    token: string,
    role: CoOpRole,
    slug: string,
  ) => {
    closeSocket();
    setCoopError(null);
    const ws = new WebSocket(buildWsUrl(roomId, token, role));
    wsRef.current = ws;

    ws.onopen = () => {
      setCoopConnected(true);
      setCoopRole(role);
      const partnerRole: CoOpRole = role === "app" ? "infra" : "app";
      if (typeof window !== "undefined") {
        const qs = new URLSearchParams({
          scenario: slug,
          room: roomId,
          token,
          role: partnerRole,
        });
        setInviteUrl(`${window.location.origin}/play/production-down?${qs.toString()}`);
      }
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as CoOpServerMessage;
        if (msg.type === "player_joined" && msg.role !== role) {
          setPartnerOnline(true);
        } else if (msg.type === "player_left" && msg.role !== role) {
          setPartnerOnline(false);
        } else if (msg.type === "chat") {
          setChatMessages((prev) =>
            [
              ...prev,
              {
                id: `${msg.timestamp}-${msg.role}-${prev.length}`,
                role: msg.role,
                text: msg.payload,
                timestamp: msg.timestamp,
              },
            ].slice(-50),
          );
        } else if (msg.type === "start") {
          start();
        } else if (msg.type === "tick") {
          tick();
        } else if (msg.type === "action") {
          performAction(msg.payload);
        } else if (msg.type === "diagnosis") {
          submitDiagnosis(msg.payload);
        } else if (msg.type === "to_diagnosis") {
          goToDiagnosis();
        } else if (msg.type === "reset") {
          const [nextSlug = "", seed] = msg.payload.split(":");
          clearRunUi();
          loadRun(nextSlug, Number(seed));
        }
      } catch {
        // Ignore malformed server messages.
      }
    };

    ws.onclose = (ev) => {
      if (wsRef.current !== ws) return; // Left on purpose, or replaced by a newer connection.
      wsRef.current = null;
      setCoopConnected(false);
      setPartnerOnline(false);
      setCoopError(
        ev.reason
          ? `Could not stay in the room: ${ev.reason}.`
          : "Lost the connection to the room. Reload the page to rejoin.",
      );
    };
  };

  useEffect(() => {
    if (initialRoomId && initialInviteToken && initialRole) {
      connectToRoom(
        initialRoomId,
        initialInviteToken,
        initialRole,
        initialScenarioSlug ?? scenario.slug,
      );
    }
    return closeSocket;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateCoOp = async (chosenRole: CoOpRole) => {
    setCoopError(null);
    // The partner always joins on the default seed, so the host has to be on it too.
    restart();
    try {
      const created = await createCoOpRoom(
        scenario.slug,
        useProductionDownStore.getState().sim.seed,
      );
      connectToRoom(created.roomId, created.inviteToken, chosenRole, created.scenarioSlug);
      // Keep the room in the address bar so the host can reload without losing the game.
      const own = new URLSearchParams({
        scenario: created.scenarioSlug,
        room: created.roomId,
        token: created.inviteToken,
        role: chosenRole,
      });
      window.history.replaceState(null, "", `?${own.toString()}`);
    } catch {
      setCoopError("Co-op is not available right now. You can still play solo.");
    }
  };

  const handleSendChat = (text: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "chat", payload: text }));
    }
  };

  const handleLeaveCoOp = () => {
    closeSocket();
    window.history.replaceState(null, "", `?scenario=${scenario.slug}`);
    setCoopConnected(false);
    setPartnerOnline(false);
    setInviteUrl(null);
    setChatMessages([]);
  };

  const handleRunAction = (actionId: string) => {
    if (!sendCoOp("action", actionId)) performAction(actionId);
  };

  const performAction = (actionId: string) => {
    // Read the store directly: socket handlers outlive the render that created them.
    const previous = useProductionDownStore.getState().sim;
    const before = previous.metrics;
    runAction(actionId);
    const afterState = useProductionDownStore.getState().sim;
    const last = afterState.actionHistory[afterState.actionHistory.length - 1];
    if (!last || afterState === previous) return;

    const after = afterState.metrics;
    const deltas: string[] = [];
    const healthDiff = Math.round(after.systemHealth - before.systemHealth);
    const dbDiff = Math.round(after.dbCpu - before.dbCpu);
    const latDiff = Math.round(after.latencyMs - before.latencyMs);
    const cacheDiff = Math.round(after.cacheHitRate - before.cacheHitRate);
    if (healthDiff !== 0) deltas.push(`Health ${healthDiff > 0 ? `+${healthDiff}` : healthDiff}%`);
    if (dbDiff !== 0) deltas.push(`DB CPU ${dbDiff > 0 ? `+${dbDiff}` : dbDiff}%`);
    if (Math.abs(latDiff) >= 50) deltas.push(`Latency ${latDiff > 0 ? `+${latDiff}` : latDiff}ms`);
    if (Math.abs(cacheDiff) >= 2) deltas.push(`Cache ${cacheDiff > 0 ? `+${cacheDiff}` : cacheDiff}%`);

    setFeedback({
      id: `${last.actionId}-${afterState.tickCount}`,
      label: last.label,
      quality: last.outcomeQuality,
      explanation: last.explanation,
      deltas: deltas.slice(0, 3),
    });
  };

  const healthColor =
    sim.metrics.systemHealth >= 80
      ? "text-emerald-400"
      : sim.metrics.systemHealth >= 45
        ? "text-amber-400"
        : "text-rose-400";

  const healthBarColor =
    sim.metrics.systemHealth >= 80
      ? "bg-emerald-500"
      : sim.metrics.systemHealth >= 45
        ? "bg-amber-500"
        : "bg-rose-500";

  const isCritical = sim.phase === "active" && sim.metrics.systemHealth < 45;

  const diagnosticActions = scenario.actions.filter((a) => a.category === "diagnostic");
  const discoveredCount = diagnosticActions.filter(
    (a) => (sim.actionUses[a.id] ?? 0) > 0,
  ).length;

  const filteredLogs = logSourceFilter
    ? sim.logs.filter((l) => l.source === logSourceFilter)
    : sim.logs;

  const shareQuery =
    sim.phase === "completed" && sim.score
      ? encodeResultSearchParams({
          scenarioId: scenario.id,
          outcome: sim.outcome === "resolved" ? "resolved" : "failed",
          score: sim.score.total,
          grade: sim.score.grade,
          elapsedSec: sim.metrics.elapsedSeconds,
          budgetLeft: sim.metrics.budget,
          seed: sim.seed,
        })
      : "";

  const handleCopyShare = async () => {
    if (!shareQuery || typeof window === "undefined") return;
    const url = `${window.location.origin}/play/production-down/result?${shareQuery}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Clipboard may be blocked in headless browsers; link is still clickable.
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <AnimatePresence>
        {isCritical && (
          <motion.div
            key="vignette"
            aria-hidden
            className="pointer-events-none fixed inset-0 z-20 shadow-[inset_0_0_140px_rgba(244,63,94,0.35)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.35, 0.9, 0.35] }}
            exit={{ opacity: 0, transition: { duration: 0.6 } }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
      </AnimatePresence>

      {/* Top Scenario Switcher & Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="emerald">Production Down</Badge>
            <span className="text-xs text-slate-400">
              {coopConnected ? "2-Player Co-op" : "Solo Incident Simulator"}
            </span>
            {twist && <Badge variant="amber">Twist: {twist.label}</Badge>}
            {isCritical && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                <Flame className="h-3 w-3 animate-pulse" /> Critical Outage
              </span>
            )}
          </div>
          <h1 className="mt-1 text-xl font-bold text-white sm:text-2xl">{scenario.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select scenario"
            value={scenario.slug}
            onChange={(e) => playScenario(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            {!coopConnected && <option value={DAILY_SLUG}>Daily Incident</option>}
            {PRODUCTION_DOWN_SCENARIOS.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.title} ({s.difficulty})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              if (sendCoOp("reset", `${scenario.slug}:${newSeed()}`)) return;
              clearRunUi();
              restart(newSeed());
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Co-op Room Panel (M2 Go WebSocket) */}
      {((sim.phase === "briefing" && !twist) || coopConnected || coopError) && (
        <CoOpPanel
          connected={coopConnected}
          role={coopRole}
          partnerOnline={partnerOnline}
          inviteUrl={inviteUrl}
          chatMessages={chatMessages}
          error={coopError}
          onCreateRoom={handleCreateCoOp}
          onSendChat={handleSendChat}
          onLeave={handleLeaveCoOp}
        />
      )}

      {/* Sticky KPI Status Bar */}
      <div className="sticky top-[57px] z-30 mb-5 rounded-xl border border-slate-800 bg-slate-950/95 p-3 shadow-lg backdrop-blur">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Activity className="h-3.5 w-3.5" /> Health
              </span>
              <span className={`font-mono font-bold ${healthColor}`}>
                <AnimatedNumber value={sim.metrics.systemHealth} />%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <motion.div
                className={`h-full ${healthBarColor}`}
                animate={{ width: `${sim.metrics.systemHealth}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-1.5">
            <span className="text-xs text-slate-400">Error Rate</span>
            <span
              className={`font-mono text-sm font-bold ${
                sim.metrics.errorRate > 5 ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              <AnimatedNumber value={sim.metrics.errorRate} decimals={1} />%
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-1.5">
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <DollarSign className="h-3.5 w-3.5" /> Budget
            </span>
            <span className="font-mono text-sm font-bold text-cyan-300">
              $<AnimatedNumber value={sim.metrics.budget} />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-1.5">
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5" /> Elapsed
            </span>
            <span className="font-mono text-sm font-bold text-slate-200">
              {sim.metrics.elapsedSeconds}/{scenario.maxDurationSeconds}s
            </span>
          </div>

          <div className="col-span-2 flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-1.5 sm:col-span-1">
            <span className="text-xs text-slate-400">Clues</span>
            <span className="font-mono text-xs font-bold text-emerald-300">
              {discoveredCount}/{diagnosticActions.length} · Streak {sim.stableStreak}/2
            </span>
          </div>
        </div>
      </div>

      {/* Live Action Impact Banner */}
      <AnimatePresence mode="wait">
        {feedback && sim.phase === "active" && (
          <motion.div
            key={feedback.id}
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              x: feedback.quality === "harmful" ? [0, -8, 8, -5, 5, 0] : 0,
            }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35 }}
            className={`pointer-events-none fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-2xl flex-col justify-between gap-2 rounded-xl border px-4 py-3 shadow-2xl sm:flex-row sm:items-center ${
              feedback.quality === "helpful"
                ? "border-emerald-500/50 bg-emerald-950"
                : feedback.quality === "harmful"
                  ? "border-rose-500/50 bg-rose-950"
                  : "border-amber-500/50 bg-amber-950"
            }`}
          >
            <div className="text-xs">
              <p className="font-semibold text-white">{feedback.label}</p>
              <p className="mt-0.5 text-slate-300">{feedback.explanation}</p>
            </div>
            {feedback.deltas.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {feedback.deltas.map((d) => (
                  <span
                    key={d}
                    className="rounded-md bg-slate-950/80 px-2 py-1 font-mono text-[11px] font-semibold text-cyan-300"
                  >
                    {d}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* PHASE 1: BRIEFING */}
        {sim.phase === "briefing" && (
          <motion.div
            key="briefing"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mx-auto max-w-2xl rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 shadow-xl"
          >
            <div className="flex items-center gap-2 text-rose-400">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider">
                Incoming P1 Incident
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-bold text-white">{scenario.alertTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {scenario.businessImpact}
            </p>
            {twist && (
              <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
                Twist: {twist.detail}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
              <div>
                <p className="text-slate-400">Initial Budget</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  ${scenario.initialBudget}
                </p>
              </div>
              <div>
                <p className="text-slate-400">SLA Window</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {scenario.maxDurationSeconds}s simulated
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!sendCoOp("start")) start();
              }}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4" /> Acknowledge Alert & Start Investigation
            </button>
          </motion.div>
        )}

        {/* PHASE 2: ACTIVE INCIDENT */}
        {sim.phase === "active" && (
          <motion.div
            key="active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Interactive Animated System Topology */}
            <SystemTopology
              metrics={sim.metrics}
              parameters={sim.parameters}
              selectedSource={logSourceFilter}
              onSelectSource={(src) => {
                setLogSourceFilter(src);
                setInfoTab("logs");
              }}
            />

            {/* Mobile Tabs */}
            <div className="grid grid-cols-3 gap-2 md:hidden">
              {(["telemetry", "logs", "actions"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMobileTab(tab)}
                  className={`rounded-lg py-2 text-xs font-semibold capitalize transition ${
                    mobileTab === tab
                      ? "bg-emerald-500 text-slate-950"
                      : "border border-slate-800 bg-slate-900 text-slate-300"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-12">
              {/* Left 7 cols: Telemetry & Logs */}
              <div className="space-y-5 md:col-span-7">
                <div className={mobileTab === "telemetry" ? "block" : "hidden md:block"}>
                  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <MetricTile label="Requests/sec" value={`${sim.metrics.rps}`} />
                    <MetricTile
                      label="Latency (p95)"
                      value={`${sim.metrics.latencyMs}ms`}
                      alert={sim.metrics.latencyMs > 600}
                    />
                    <MetricTile
                      label="DB CPU"
                      value={`${sim.metrics.dbCpu.toFixed(0)}%`}
                      alert={sim.metrics.dbCpu > 80}
                    />
                    <MetricTile
                      label="App CPU"
                      value={`${sim.metrics.appCpu.toFixed(0)}%`}
                      alert={sim.metrics.appCpu > 85}
                    />
                    <MetricTile
                      label="Cache Hit"
                      value={`${sim.metrics.cacheHitRate.toFixed(0)}%`}
                      alert={sim.metrics.cacheHitRate < 50}
                    />
                    <MetricTile
                      label={
                        scenario.relevantMetrics.includes("queueBacklog")
                          ? "Queue Backlog"
                          : "DB Conns"
                      }
                      value={
                        scenario.relevantMetrics.includes("queueBacklog")
                          ? `${sim.metrics.queueBacklog}`
                          : `${sim.metrics.dbConnections}`
                      }
                      alert={
                        scenario.relevantMetrics.includes("queueBacklog") &&
                        sim.metrics.queueBacklog > 2000
                      }
                    />
                  </div>

                  <TelemetryCharts
                    history={sim.history}
                    relevantMetrics={scenario.relevantMetrics}
                  />
                </div>

                {/* Logs / Deps / Deploys */}
                <div
                  className={`rounded-xl border border-slate-800 bg-slate-900/75 p-4 ${
                    mobileTab === "logs" ? "block" : "hidden md:block"
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex gap-2">
                      {(
                        [
                          { id: "logs", label: "Live Logs", icon: Terminal },
                          { id: "deps", label: "Topology", icon: Server },
                          { id: "deploys", label: "Deploys", icon: Wrench },
                        ] as const
                      ).map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setInfoTab(item.id)}
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                              infoTab === item.id
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {item.label}
                          </button>
                        );
                      })}
                    </div>

                    {logSourceFilter && infoTab === "logs" && (
                      <button
                        type="button"
                        onClick={() => setLogSourceFilter(null)}
                        className="text-[11px] text-cyan-400 hover:underline"
                      >
                        Clear filter ({logSourceFilter})
                      </button>
                    )}
                  </div>

                  {infoTab === "logs" && (
                    <div className="max-h-56 space-y-2 overflow-y-auto font-mono text-xs">
                      {[...filteredLogs].reverse().map((log) => (
                        <motion.div
                          key={log.id}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.18 }}
                          className="rounded-md border border-slate-800/80 bg-slate-950/70 px-3 py-2"
                        >
                          <span className="text-slate-500">[{log.timestampSec}s]</span>{" "}
                          <span
                            className={
                              log.level === "ERROR"
                                ? "font-semibold text-rose-400"
                                : log.level === "WARN"
                                  ? "font-semibold text-amber-400"
                                  : "font-semibold text-emerald-400"
                            }
                          >
                            {log.level}
                          </span>{" "}
                          <span className="text-cyan-400">[{log.source}]</span>{" "}
                          <span className="text-slate-200">{log.message}</span>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {infoTab === "deps" && (
                    <ul className="space-y-2 font-mono text-xs text-slate-300">
                      {scenario.serviceDependencies.map((dep) => (
                        <li
                          key={dep}
                          className="rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2"
                        >
                          {dep}
                        </li>
                      ))}
                    </ul>
                  )}

                  {infoTab === "deploys" && (
                    <ul className="space-y-2 font-mono text-xs text-slate-300">
                      {scenario.recentDeployments.map((dep) => (
                        <li
                          key={dep}
                          className="rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2"
                        >
                          {dep}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right 5 cols: Actions & Timeline */}
              <div
                className={`space-y-5 md:col-span-5 ${
                  mobileTab === "actions" ? "block" : "hidden md:block"
                }`}
              >
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-white">Response Actions</h2>
                    <div className="flex items-center gap-2">
                      {/* In co-op the Application Engineer runs the clock. */}
                      {(!coopConnected || coopRole === "app") && (
                        <button
                          type="button"
                          onClick={toggleAutoTick}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-500"
                        >
                          {autoTick ? (
                            <>
                              <Pause className="h-3 w-3" /> Auto
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3" /> Paused
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!sendCoOp("tick")) tick();
                        }}
                        className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-500"
                      >
                        +{scenario.tickSeconds}s
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {scenario.actions.map((action) => {
                      const status = canExecuteAction(sim, action);
                      const roleLocked =
                        coopConnected &&
                        action.role !== "shared" &&
                        action.role !== coopRole;
                      const allowed = status.allowed && !roleLocked;
                      const used = sim.actionUses[action.id] ?? 0;
                      if (sim.phase === "active" && isActionLocked(sim, action)) {
                        return (
                          <div
                            key={`${action.id}-locked`}
                            className="flex items-center gap-2 rounded-xl border border-dashed border-slate-700 px-3 py-2.5 text-xs text-slate-400"
                          >
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                            Targeted fix locked. Inspect the system to find evidence for it.
                          </div>
                        );
                      }
                      return (
                        <motion.button
                          key={action.id}
                          initial={
                            action.unlockedBy
                              ? { opacity: 0, scale: 0.94, boxShadow: "0 0 0 2px rgba(34,211,238,0.9)" }
                              : false
                          }
                          animate={{ opacity: 1, scale: 1, boxShadow: "0 0 0 0px rgba(34,211,238,0)" }}
                          transition={{ duration: 0.3, boxShadow: { duration: 1.6 } }}
                          type="button"
                          disabled={!allowed}
                          whileHover={allowed ? { scale: 1.01 } : undefined}
                          whileTap={allowed ? { scale: 0.99 } : undefined}
                          onClick={() => handleRunAction(action.id)}
                          className={`w-full rounded-xl border p-3 text-left transition ${
                            allowed
                              ? "border-slate-700/80 bg-slate-950/70 hover:border-emerald-500/60 hover:bg-slate-900"
                              : "cursor-not-allowed border-slate-800/50 bg-slate-950/30 [&>*]:opacity-50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">
                              {action.label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {coopConnected && (
                                <Badge variant="slate">{action.role}</Badge>
                              )}
                              <Badge
                                variant={action.category === "diagnostic" ? "cyan" : "amber"}
                              >
                                {action.cost === 0 ? "Free" : `$${action.cost}`}
                              </Badge>
                            </div>
                          </div>
                          {used < action.maxUses && (
                            <p className="mt-1 text-xs text-slate-400">{action.description}</p>
                          )}
                          <p className="mt-1 text-[11px] text-slate-400">
                            Used {used}/{action.maxUses}
                            {roleLocked
                              ? ` · Assigned to ${action.role === "app" ? "App" : "Infra"} Engineer`
                              : !status.allowed && status.reason && used < action.maxUses
                                ? ` · ${status.reason}`
                                : ""}
                          </p>
                        </motion.button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!sendCoOp("to_diagnosis")) goToDiagnosis();
                    }}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    Proceed to Root Cause Diagnosis <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Timeline */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Incident Timeline
                  </h3>
                  <div className="max-h-44 space-y-2 overflow-y-auto text-xs">
                    {[...sim.timeline].reverse().map((ev) => (
                      <div key={ev.id} className="border-l-2 border-slate-700 pl-3">
                        <p className="font-medium text-slate-200">
                          <span className="font-mono text-slate-500">{ev.timestampSec}s</span>{" "}
                          {ev.title}
                        </p>
                        <p className="text-slate-400">{ev.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* PHASE 3: ROOT CAUSE DIAGNOSIS */}
        {sim.phase === "diagnosing" && (
          <motion.div
            key="diagnosing"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl"
          >
            <div className="flex items-center gap-2">
              {sim.outcome === "resolved" ? (
                <Badge variant="emerald">Service Stabilized</Badge>
              ) : (
                <Badge variant="rose">SLA Breached</Badge>
              )}
              <span className="text-xs text-slate-400">Step 2: Root Cause Identification</span>
            </div>

            <h2 className="mt-3 text-xl font-bold text-white">
              What caused this incident?
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Select the root cause your evidence supports. The right answer earns 10 points, plus up
              to 15 for clues you found ({discoveredCount}/{diagnosticActions.length}).
            </p>

            <div className="mt-5 space-y-3">
              {rootCauseOptions.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition ${
                    selectedCause === opt.id
                      ? "border-emerald-500 bg-emerald-500/10 text-white"
                      : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <input
                    type="radio"
                    name="rootCause"
                    value={opt.id}
                    checked={selectedCause === opt.id}
                    onChange={() => setSelectedCause(opt.id)}
                    className="mt-1 accent-emerald-500"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              disabled={!selectedCause}
              onClick={() => {
                if (!sendCoOp("diagnosis", selectedCause)) submitDiagnosis(selectedCause);
              }}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Submit Diagnosis & View Learning Report
            </button>
          </motion.div>
        )}

        {/* PHASE 4: LEARNING REPORT */}
        {sim.phase === "completed" && sim.score && (
          <motion.div
            key="completed"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div
              className={`relative overflow-hidden rounded-2xl border bg-slate-900/90 p-6 ${
                sim.outcome === "resolved" ? "border-emerald-500/30" : "border-rose-500/30"
              }`}
            >
              {sim.outcome === "resolved" && <ResultBurst seed={sim.seed} />}
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="flex items-center gap-5">
                  <motion.div
                    aria-label={`Grade ${sim.score.grade}`}
                    role="img"
                    className={`grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-2 text-5xl font-black ${
                      sim.outcome === "resolved"
                        ? "border-emerald-400 text-emerald-300"
                        : "border-rose-400 text-rose-300"
                    }`}
                    initial={{ scale: 2.6, opacity: 0, rotate: -18 }}
                    animate={{ scale: 1, opacity: 1, rotate: -6 }}
                    transition={{ type: "spring", stiffness: 320, damping: 17, delay: 0.7 }}
                  >
                    {sim.score.grade}
                  </motion.div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={sim.outcome === "resolved" ? "emerald" : "rose"}>
                        {sim.outcome === "resolved" ? "Incident Resolved" : "SLA Breached"}
                      </Badge>
                    </div>
                    <h2 className="mt-3 text-3xl font-bold text-white">
                      Score: <AnimatedNumber from={0} value={sim.score.total} duration={0.9} /> / 100
                    </h2>
                    <p className="mt-1 text-sm text-slate-300">
                      Elapsed: {sim.metrics.elapsedSeconds}s · Budget left: ${sim.metrics.budget} · Clues:{" "}
                      {discoveredCount}/{diagnosticActions.length}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedShare ? "Copied Link!" : "Copy Share Link"}
                  </button>
                  <Link
                    href={`/play/production-down/result?${shareQuery}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    View Share Card <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <ScoreTile label="Recovery" value={sim.score.systemRecovery} max={40} />
                <ScoreTile label="Root Cause" value={sim.score.rootCause} max={25} />
                <ScoreTile label="Cost Eff." value={sim.score.costEfficiency} max={15} />
                <ScoreTile label="Time Eff." value={sim.score.timeEfficiency} max={10} />
                <ScoreTile label="Harm Avoid." value={sim.score.harmAvoidance} max={10} />
              </div>
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-cyan-500/40 bg-cyan-950/30 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {isDaily && today !== null
                    ? `Daily streak: ${currentStreak(progress, today)}`
                    : `Up next: ${nextScenario.title}`}
                </h3>
                <p className="mt-1 text-sm text-slate-300">
                  {isDaily
                    ? "A new incident starts at 00:00 UTC. Come back tomorrow to keep your streak."
                    : nextScenario.subtitle}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {!isDaily && !coopConnected && (
                  <button
                    type="button"
                    onClick={() => playScenario(scenario.slug, nextTwist.id)}
                    className="rounded-xl border border-amber-500/50 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/10"
                  >
                    Replay With {nextTwist.label}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => playScenario(nextScenario.slug)}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  {isDaily ? `Play ${nextScenario.title}` : "Next Incident"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <AdSlot placement="game-result" />

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-5">
                <h3 className="text-base font-semibold text-white">What Caused the Incident</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {scenario.learningReport.whatCausedIncident}
                </p>

                <h4 className="mt-5 text-sm font-semibold text-white">Key Evidence</h4>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                  {scenario.learningReport.evidenceUsed.map((ev) => (
                    <li key={ev} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{ev}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-5">
                <h3 className="text-base font-semibold text-white">Your Actions Reviewed</h3>
                {sim.actionHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">No actions executed.</p>
                ) : (
                  <ul className="mt-3 space-y-2.5 text-xs">
                    {sim.actionHistory.map((act, idx) => (
                      <li
                        key={`${act.actionId}-${idx}`}
                        className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">{act.label}</span>
                          <Badge
                            variant={
                              act.outcomeQuality === "helpful"
                                ? "emerald"
                                : act.outcomeQuality === "harmful"
                                  ? "rose"
                                  : "amber"
                            }
                          >
                            {act.outcomeQuality}
                          </Badge>
                        </div>
                        <p className="mt-1 text-slate-300">{act.explanation}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-5">
              <h3 className="text-base font-semibold text-white">
                Real-World Engineering Takeaways
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                {scenario.learningReport.realWorldApplication}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {scenario.learningReport.furtherLearningSlugs.map((slug) => {
                  const guide = LEARN_GUIDES.find((g) => g.slug === slug);
                  if (!guide) return null;
                  return (
                    <Link
                      key={slug}
                      href={`/learn/${slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                    >
                      Read: {guide.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}

function MetricTile({
  label,
  value,
  alert = false,
}: {
  label: string;
  value: string;
  alert?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 ${
        alert
          ? "border-rose-500/40 bg-rose-950/20"
          : "border-slate-800 bg-slate-900/70"
      }`}
    >
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{label}</span>
        {alert && <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />}
      </div>
      <p className="mt-1 font-mono text-base font-bold text-white">{value}</p>
    </div>
  );
}

function ScoreTile({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-1 font-mono text-base font-bold text-white">
        {value}
        <span className="text-xs text-slate-500">/{max}</span>
      </p>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
        <motion.div
          className="h-full bg-emerald-400"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
