import type { CoOpRole } from "./types";

export interface CoOpServerMessage {
  type: "action" | "chat" | "tick" | "start" | "diagnosis" | "player_joined" | "player_left";
  role: CoOpRole;
  payload: string;
  timestamp: number;
}

export interface CreateRoomResponse {
  roomId: string;
  inviteToken: string;
  scenarioSlug: string;
  seed: number;
}

const HTTP_BASE =
  process.env.NEXT_PUBLIC_COOP_SERVER_URL || "http://localhost:8080";

export async function createCoOpRoom(
  scenarioSlug: string,
  seed: number,
): Promise<CreateRoomResponse> {
  const res = await fetch(`${HTTP_BASE}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenarioSlug, seed }),
  });
  if (!res.ok) {
    throw new Error("Could not reach co-op server.");
  }
  return (await res.json()) as CreateRoomResponse;
}

export function buildWsUrl(roomId: string, token: string, role: CoOpRole): string {
  const wsBase = HTTP_BASE.replace(/^http/, "ws");
  const params = new URLSearchParams({ room: roomId, token, role });
  return `${wsBase}/ws?${params.toString()}`;
}
