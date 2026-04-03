/**
 * FeatureFlagService — A/B test scaffold backed by Supabase.
 *
 * Flags are loaded once on init() and cached in memory for the session.
 * Each flag has a variant assigned deterministically from the session ID so
 * the same player always gets the same variant.
 *
 * Falls back to compile-time defaults when Supabase is unavailable.
 *
 * Supabase table: feature_flags
 *   flag_key          text  PK
 *   variants          jsonb   e.g. ["control","treatment"]
 *   rollout_pct       int     0–100 (% of sessions that receive treatment)
 *   is_active         bool
 *   description       text
 *
 * Usage:
 *   await FeatureFlagService.init();
 *   const variant = FeatureFlagService.get('ad_placement'); // 'control' | 'treatment'
 */
import { SupabaseService } from './SupabaseService';

interface FlagRow {
  flag_key: string;
  variants: string[];
  rollout_pct: number;
  is_active: boolean;
}

/** Hard-coded defaults used when Supabase is unavailable or a flag is missing. */
const DEFAULTS: Record<string, string> = {
  ad_placement: 'control',      // 'control' = current placement | 'treatment' = test placement
  prestige_prompt: 'control',   // 'control' = standard prompt | 'treatment' = emphasis prompt
};

const SESSION_KEY = 'dungeon-idle-session-id';

const _cache: Record<string, string> = {};
let _ready = false;

/** Deterministic 0–99 bucket derived from session ID + flag key. */
function bucket(flagKey: string): number {
  const sessionId = localStorage.getItem(SESSION_KEY) ?? 'anonymous';
  const combined = `${sessionId}:${flagKey}`;
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash * 31 + combined.charCodeAt(i)) >>> 0;
  }
  return hash % 100;
}

function assignVariant(flag: FlagRow): string {
  if (!flag.is_active || flag.variants.length === 0) {
    return DEFAULTS[flag.flag_key] ?? 'control';
  }
  const b = bucket(flag.flag_key);
  if (b < flag.rollout_pct && flag.variants.length > 1) {
    return flag.variants[1]; // treatment
  }
  return flag.variants[0]; // control
}

export const FeatureFlagService = {
  /**
   * Load flags from Supabase and cache variants for this session.
   * Safe to call multiple times — only fetches once.
   */
  async init(): Promise<void> {
    if (_ready) return;
    _ready = true;

    // Seed defaults first so callers always get a value.
    for (const [k, v] of Object.entries(DEFAULTS)) {
      _cache[k] = v;
    }

    const client = SupabaseService.client;
    if (!client) return;

    const { data, error } = await client
      .from('feature_flags')
      .select('flag_key, variants, rollout_pct, is_active')
      .eq('is_active', true);

    if (error) {
      console.warn('[FeatureFlagService] fetch error:', error.message);
      return;
    }

    for (const row of (data as FlagRow[])) {
      _cache[row.flag_key] = assignVariant(row);
    }
  },

  /**
   * Get the assigned variant for a flag.
   * Returns the default ('control') if the flag is unknown or init() hasn't run.
   */
  get(flagKey: string): string {
    return _cache[flagKey] ?? DEFAULTS[flagKey] ?? 'control';
  },

  /** Expose the full cached flags map (useful for debugging). */
  getAll(): Readonly<Record<string, string>> {
    return { ..._cache };
  },
} as const;
