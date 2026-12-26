"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useAnimationFrame, useReducedMotion } from "motion/react";
import { createPrng } from "@/lib/prng";
import type { MetricsSnapshot, SimulationState } from "../types";

interface RequestFlowProps {
  /** Positioned element that contains the four `[data-flow-node]` cards, in traffic order. */
  stageRef: RefObject<HTMLDivElement | null>;
  isQueue: boolean;
  metrics: MetricsSnapshot;
  parameters: SimulationState["parameters"];
  paused: boolean;
}

export const FLOW_COLORS = {
  request: "#38bdf8",
  hit: "#34d399",
  miss: "#fbbf24",
  failed: "#fb7185",
  shed: "#94a3b8",
} as const;

interface Dot {
  leg: number;
  /** Progress along the leg, 0 to 1. */
  t: number;
  /** Sideways position within the leg, -1 to 1. */
  lane: number;
  kind: keyof typeof FLOW_COLORS;
  mode: "forward" | "back" | "rejected";
}

/** Gap between two neighbouring cards. `cross` is the card size across the direction of travel. */
interface Leg {
  x: number;
  y: number;
  dx: number;
  dy: number;
  cross: number;
}

const MAX_DOTS = 240;
const PILE_SPACING = 6;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function measureLegs(stage: HTMLElement): Leg[] {
  const base = stage.getBoundingClientRect();
  const rects = [...stage.querySelectorAll("[data-flow-node]")].map((n) => n.getBoundingClientRect());
  return rects.slice(1).map((b, i) => {
    const a = rects[i]!;
    const vertical = b.top >= a.bottom;
    return vertical
      ? { x: a.left + a.width / 2 - base.left, y: a.bottom - base.top, dx: 0, dy: b.top - a.bottom, cross: a.width }
      : { x: a.right - base.left, y: a.top + a.height / 2 - base.top, dx: b.left - a.right, dy: 0, cross: a.height };
  });
}

/** Cosmetic canvas layer: draws the traffic the current metrics describe. */
export function RequestFlow({ stageRef, isQueue, metrics, parameters, paused }: RequestFlowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ isQueue, metrics, parameters });
  const scene = useRef({
    legs: [] as Leg[],
    dots: [] as Dot[],
    spawnDebt: 0,
    drainDebt: 0,
    rand: createPrng(7),
  });
  const reduced = useReducedMotion();

  useEffect(() => {
    live.current = { isQueue, metrics, parameters };
  }, [isQueue, metrics, parameters]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = stage.clientWidth * dpr;
      canvas.height = stage.clientHeight * dpr;
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene.current.legs = measureLegs(stage);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);

  useAnimationFrame((_, delta) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const s = scene.current;
    if (!canvas || !ctx || s.legs.length < 3) return;

    const { isQueue: queue, metrics: m, parameters: p } = live.current;
    const dt = Math.min(delta, 50) / 1000;
    const signedLane = () => s.rand() * 2 - 1;

    if (!reduced && !paused) {
      const perSecond = clamp(m.rps / 110, 8, 20);
      s.spawnDebt += perSecond * dt;
      while (s.spawnDebt >= 1) {
        s.spawnDebt -= 1;
        if (s.dots.length < MAX_DOTS) {
          s.dots.push({ leg: 0, t: 0, lane: signedLane(), kind: "request", mode: "forward" });
        }
      }
      if (queue) {
        const drain = p.workerThroughput * (p.queuePartitioningEnabled ? 1.65 : 1);
        const arrival = Math.max(1, p.queueArrivalRate * p.rateLimitFactor);
        // With no backlog left, workers can only send what arrives.
        const ratio = m.queueBacklog > 0 ? drain / arrival : Math.min(1, drain / arrival);
        s.drainDebt += perSecond * clamp(ratio, 0, 2) * dt;
        while (s.drainDebt >= 1) {
          s.drainDebt -= 1;
          s.dots.push({ leg: 2, t: 0, lane: signedLane(), kind: "hit", mode: "forward" });
        }
      }

      const missShare = Math.max(0.05, 1 - m.cacheHitRate / 100);
      const failChance = clamp(m.errorRate / 100 / (queue ? 1 : missShare), 0, 0.85);
      // A slow database keeps requests in flight longer, so they visibly crowd its gap.
      const dbSeconds = clamp(0.5 + m.latencyMs / 1100, 0.5, 2.4);

      s.dots = s.dots.filter((d) => {
        if (d.mode === "rejected") {
          d.t += dt / 0.7;
          return d.t < 1;
        }
        d.t += dt / (d.leg === 2 && !queue ? dbSeconds : 0.7);
        if (d.t < 1) return true;
        if (d.mode === "back") return false;

        const reject = (kind: Dot["kind"]) => {
          d.t = 0;
          d.kind = kind;
          d.mode = "rejected";
          return true;
        };
        if (d.leg === 0) {
          if (s.rand() > p.rateLimitFactor) return reject("shed");
          d.leg = 1;
          d.t = 0;
          // Outbound requests keep to one side so returning cache hits have the other.
          if (!queue) d.lane = 0.15 + s.rand() * 0.85;
          return true;
        }
        if (d.leg === 1) {
          if (queue) return s.rand() < failChance ? reject("failed") : false;
          d.t = 0;
          if (s.rand() < m.cacheHitRate / 100) {
            d.kind = "hit";
            d.mode = "back";
            d.lane = -d.lane;
          } else {
            d.kind = "miss";
            d.leg = 2;
            d.lane = signedLane();
          }
          return true;
        }
        return !queue && s.rand() < failChance ? reject("failed") : false;
      });
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(100, 116, 139, 0.25)";
    ctx.lineWidth = 1;
    for (const leg of s.legs) {
      for (const side of [-0.38, 0.38]) {
        const ox = leg.dx === 0 ? side * leg.cross : 0;
        const oy = leg.dx === 0 ? 0 : side * leg.cross;
        ctx.beginPath();
        ctx.moveTo(leg.x + ox, leg.y + oy);
        ctx.lineTo(leg.x + leg.dx + ox, leg.y + leg.dy + oy);
        ctx.stroke();
      }
    }

    const place = (leg: Leg, t: number, lane: number) => {
      const side = lane * leg.cross * 0.32;
      return leg.dx === 0
        ? { x: leg.x + side, y: leg.y + leg.dy * t }
        : { x: leg.x + leg.dx * t, y: leg.y + side };
    };

    if (queue) {
      // One dot per ~100 waiting messages, stacked against the queue's entrance.
      const leg = s.legs[1]!;
      const length = Math.abs(leg.dx + leg.dy);
      const perRow = Math.max(3, Math.floor((leg.cross * 0.64) / PILE_SPACING));
      const maxRows = Math.max(1, Math.floor((length - 6) / PILE_SPACING));
      const waiting = Math.min(Math.ceil(m.queueBacklog / 100), perRow * maxRows);
      ctx.fillStyle = FLOW_COLORS.miss;
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < waiting; i++) {
        const row = Math.floor(i / perRow);
        const pos = place(
          leg,
          1 - (4 + row * PILE_SPACING) / length,
          ((i % perRow) / (perRow - 1)) * 2 - 1,
        );
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const d of s.dots) {
      const leg = s.legs[d.leg]!;
      const rejected = d.mode === "rejected";
      const t = rejected ? 1 - d.t * 0.45 : d.mode === "back" ? 1 - d.t : d.t;
      const pos = place(leg, t, d.lane);
      if (rejected) pos.y += d.t * d.t * 26;

      ctx.globalAlpha = rejected ? 1 - d.t : 0.95;
      ctx.fillStyle = ctx.strokeStyle = FLOW_COLORS[d.kind];
      if (!rejected) {
        const tail = place(leg, clamp(d.mode === "back" ? t + 0.13 : t - 0.13, 0, 1), d.lane);
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        ctx.globalAlpha = 0.95;
      }
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rejected ? 2.8 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  return (
    <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
  );
}
