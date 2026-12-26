import type { Metadata } from "next";
import { IncidentWorkspace } from "@/games/production-down/components/IncidentWorkspace";

export const metadata: Metadata = {
  title: "Play Production Down",
  description:
    "Investigate live simulated outages, inspect telemetry and logs, and restore production health.",
};

export default async function PlayProductionDownPage({
  searchParams,
}: {
  searchParams: Promise<{
    scenario?: string;
    room?: string;
    token?: string;
    role?: string;
  }>;
}) {
  const params = await searchParams;
  const role =
    params.role === "app" || params.role === "infra" ? params.role : undefined;

  return (
    <IncidentWorkspace
      initialScenarioSlug={params.scenario}
      initialRoomId={params.room}
      initialInviteToken={params.token}
      initialRole={role}
    />
  );
}
