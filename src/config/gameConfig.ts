/**
 * GAME_CONFIG — centralised economy scalars for Dungeon Idle.
 *
 * All values here are live-tunable design targets (per GDD §9 technical notes).
 * Change a number here and the entire game adjusts — no other files need edits.
 *
 * Reference: CORA-10 Game Design Document
 */

export interface GameConfig {
  // ── Click / tap income ───────────────────────────────────────────────────
  /** Gold earned per tap as a fraction of total DPS (e.g. 0.1 = 10% of DPS). */
  clickValueMultiplier: number;

  // ── Rewarded ad ──────────────────────────────────────────────────────────
  /** Duration of the 2× income boost granted by a rewarded ad, in seconds. */
  adBoostDurationSeconds: number;

  // ── Hero dungeon runs ────────────────────────────────────────────────────
  /** Gold awarded when a hero completes a dungeon run, as a fraction of total DPS. */
  heroKillGoldFraction: number;
  /** Time between hero dungeon-run spawns in milliseconds. */
  heroSpawnMs: number;

  // ── Idle income ──────────────────────────────────────────────────────────
  /** Idle gold tick interval in milliseconds. */
  idleTickMs: number;

  // ── Offline income ───────────────────────────────────────────────────────
  /**
   * Offline income as a fraction of the online gold/sec rate.
   * GDD spec: 0.6 (60%) — prevents forcing online-only optimisation.
   * Formula: offlineGold = goldPerSec × offlineIncomeRate × min(secondsElapsed, offlineMaxSeconds)
   */
  offlineIncomeRate: number;
  /** Maximum offline accumulation cap in seconds (8 hours = 28 800). */
  offlineMaxSeconds: number;
  /** Minimum seconds away before offline earnings are applied. */
  offlineMinThresholdSeconds: number;

  // ── Prestige / Ascension ─────────────────────────────────────────────────
  /** Dungeon Gems awarded per floor cleared when the player prestiges. */
  gemsPerFloorOnPrestige: number;
  /** Permanent baseDPS bonus added per Dungeon Gem owned after prestige. */
  prestigeDpsBoostPerGem: number;
}

export const GAME_CONFIG: GameConfig = {
  // Click income
  clickValueMultiplier: 0.1,

  // Hero runs
  heroKillGoldFraction: 0.5,
  heroSpawnMs: 2500,

  // Idle
  idleTickMs: 1000,

  // Offline (GDD §9 formula: offlineGold = goldPerSec × 0.6 × min(seconds, 28800))
  offlineIncomeRate: 0.6,
  offlineMaxSeconds: 8 * 60 * 60, // 28 800 seconds = 8 hours
  offlineMinThresholdSeconds: 30,

  // Prestige
  gemsPerFloorOnPrestige: 1,
  prestigeDpsBoostPerGem: 0.5,

  // Rewarded ad
  /** Duration of the 2× income boost granted by a rewarded ad, in seconds. */
  adBoostDurationSeconds: 300, // 5 minutes
};
