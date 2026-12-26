import { siteConfig } from "@/lib/siteConfig";

export type AdPlacement =
  | "catalogue"
  | "scenario-select"
  | "game-result"
  | "between-rounds";

interface AdSlotProps {
  placement: AdPlacement;
}

/**
 * Reserved ad placement hook for M3+.
 * Renders nothing when NEXT_PUBLIC_ADS_ENABLED is false so M1 stays clutter-free.
 */
export function AdSlot({ placement }: AdSlotProps) {
  if (!siteConfig.adsEnabled) {
    return null;
  }

  return (
    <aside
      aria-label={`Advertisement (${placement})`}
      data-ad-placement={placement}
      className="my-6 flex min-h-[90px] items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900/40 text-xs text-slate-500"
    >
      Sponsored placement ({placement})
    </aside>
  );
}
