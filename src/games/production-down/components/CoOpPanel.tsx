"use client";

import { useState } from "react";
import { Copy, MessageSquare, Send, Users, X } from "lucide-react";
import type { CoOpRole } from "@/lib/multiplayer/types";
import { Badge } from "@/components/ui/Badge";

export interface ChatItem {
  id: string;
  role: CoOpRole;
  text: string;
  timestamp: number;
}

interface CoOpPanelProps {
  connected: boolean;
  role: CoOpRole;
  partnerOnline: boolean;
  inviteUrl: string | null;
  chatMessages: ChatItem[];
  error: string | null;
  onCreateRoom: (chosenRole: CoOpRole) => void;
  onSendChat: (text: string) => void;
  onLeave: () => void;
}

export function CoOpPanel({
  connected,
  role,
  partnerOnline,
  inviteUrl,
  chatMessages,
  error,
  onCreateRoom,
  onSendChat,
  onLeave,
}: CoOpPanelProps) {
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!inviteUrl || typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  };

  if (!connected) {
    return (
      <div className="mb-5 rounded-xl border border-cyan-500/30 bg-slate-900/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan-400" />
              <span className="text-xs font-semibold text-white">
                Private 2-Player Co-op Room (M2 Go Server)
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Application Engineer handles app logs & caching; Infrastructure Engineer handles DB,
              queues, and scaling.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onCreateRoom("app")}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              Host as App Engineer
            </button>
            <button
              type="button"
              onClick={() => onCreateRoom("infra")}
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              Host as Infra Engineer
            </button>
          </div>
        </div>
        {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mb-5 rounded-xl border border-cyan-500/40 bg-slate-900/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cyan">
            Role: {role === "app" ? "Application Engineer" : "Infrastructure Engineer"}
          </Badge>
          <Badge variant={partnerOnline ? "emerald" : "amber"}>
            {partnerOnline ? "Partner Connected" : "Waiting for Partner"}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {inviteUrl && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Invite Copied!" : "Copy Invite Link"}
            </button>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/10"
          >
            <X className="h-3.5 w-3.5" /> Leave
          </button>
        </div>
      </div>

      {/* Private Room Chat */}
      <div className="mt-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
          <span>Room Chat</span>
        </div>
        <div className="max-h-28 space-y-1.5 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs">
          {chatMessages.length === 0 ? (
            <p className="text-slate-500">Coordinate hypotheses and actions with your partner...</p>
          ) : (
            chatMessages.map((msg) => (
              <div key={msg.id}>
                <span
                  className={
                    msg.role === "app"
                      ? "font-semibold text-cyan-300"
                      : "font-semibold text-emerald-300"
                  }
                >
                  [{msg.role.toUpperCase()}]
                </span>{" "}
                <span className="text-slate-200">{msg.text}</span>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = draft.trim();
            if (!trimmed) return;
            onSendChat(trimmed.slice(0, 280));
            setDraft("");
          }}
          className="mt-2 flex gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={280}
            placeholder="Message your co-op partner..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Send className="h-3.5 w-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
