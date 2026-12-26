/**
 * Transport abstraction for Milestone 2 (Go WebSocket room & chat backend).
 * M1 runs purely client-side without invoking a network transport.
 */
export type CoOpRole = "app" | "infra";

export interface RoomActionPayload {
  roomId: string;
  playerId: string;
  role: CoOpRole;
  actionId: string;
}

export interface MultiplayerTransport {
  connect(roomToken: string, role: CoOpRole): Promise<void>;
  sendAction(payload: RoomActionPayload): Promise<void>;
  disconnect(): void;
}
