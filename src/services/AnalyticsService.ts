/**
 * AnalyticsService — fire-and-forget game event tracking.
 *
 * Events are inserted into the Supabase `analytics_events` table.
 * All calls are non-blocking; failures are logged but never rethrow.
 *
 * Session ID is a UUID generated once per browser context and stored in
 * localStorage so it persists across page refreshes within the same install.
 *
 * Supported events (eventType values):
 *   session_start   — fired once when the game loads
 *   session_end     — fired on `beforeunload`
 *   prestige        — fired when the player prestiges
 *   ad_view         — fired when a rewarded ad completes
 *   floor_unlock    — fired when the player advances to a new floor
 */
import { SupabaseService } from './SupabaseService';

const SESSION_KEY = 'dungeon-idle-session-id';

type EventType = 'session_start' | 'session_end' | 'prestige' | 'ad_view' | 'floor_unlock';

function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

async function track(eventType: EventType, eventData: Record<string, unknown> = {}): Promise<void> {
  const client = SupabaseService.client;
  if (!client) return; // offline / not configured

  const { error } = await client.from('analytics_events').insert({
    session_id: getSessionId(),
    event_type: eventType,
    event_data: eventData,
  });

  if (error) {
    console.warn('[AnalyticsService] insert error:', error.message);
  }
}

export const AnalyticsService = {
  /** Call once on game startup. */
  sessionStart(): void {
    void track('session_start');

    window.addEventListener('beforeunload', () => {
      // Best-effort fire on page close (sendBeacon would be better for prod).
      void track('session_end');
    }, { once: true });
  },

  prestige(floor: number, gemsEarned: number): void {
    void track('prestige', { floor, gemsEarned });
  },

  adView(boostDurationSeconds: number): void {
    void track('ad_view', { boostDurationSeconds });
  },

  floorUnlock(floor: number): void {
    void track('floor_unlock', { floor });
  },
} as const;
