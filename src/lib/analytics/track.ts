export type AnalyticsEventName =
  | "game_started"
  | "game_completed"
  | "result_shared"
  | "guide_viewed";

/**
 * Privacy-conscious analytics hook.
 * No-op in M1; wired to first-party backend events in M2.
 */
export function trackEvent(
  event: AnalyticsEventName,
  properties?: Record<string, string | number | boolean>,
): void {
  void event;
  void properties;
}
