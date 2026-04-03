/**
 * CloudSaveService — Supabase-backed save with localStorage fallback.
 *
 * Strategy:
 *  - save()  → always writes localStorage immediately (fast, reliable).
 *              then fire-and-forgets the same data to Supabase.
 *  - load()  → reads localStorage first (instant).
 *              if no local save, attempts to pull the cloud save.
 *
 * The cloud copy is a safety net / multi-device sync, not the primary store.
 * The game never waits on Supabase during the main loop.
 *
 * Supabase table: cloud_saves
 *   session_id   text  PK
 *   game_state   jsonb
 *   updated_at   timestamptz  (auto-updated via trigger)
 */
import { SupabaseService } from './SupabaseService';
import { GameState } from '../types';
import { SaveSystem } from '../systems/SaveSystem';

const SESSION_KEY = 'dungeon-idle-session-id';

function sessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export const CloudSaveService = {
  /**
   * Save to localStorage (synchronous) then push to Supabase (async).
   * The async push is fire-and-forget — errors are logged, not thrown.
   */
  save(state: GameState): void {
    SaveSystem.save(state); // localStorage write (sync, authoritative)
    void CloudSaveService._pushToCloud(state);
  },

  /**
   * Load save data. Returns localStorage save if present.
   * Falls back to cloud pull only when there is no local save.
   */
  async load(): Promise<GameState> {
    const local = SaveSystem.load();
    // SaveSystem.load() returns DEFAULT_GAME_STATE when nothing is stored.
    // We consider it "has data" if lastSavedAt is non-zero and not just-now.
    const hasLocalSave = local.lastSavedAt > 0 && (Date.now() - local.lastSavedAt) < 86_400_000 * 365;

    if (hasLocalSave) return local;
    return (await CloudSaveService._pullFromCloud()) ?? local;
  },

  async _pushToCloud(state: GameState): Promise<void> {
    const client = SupabaseService.client;
    if (!client) return;

    const { error } = await client.from('cloud_saves').upsert({
      session_id: sessionId(),
      game_state: state,
    }, { onConflict: 'session_id' });

    if (error) {
      console.warn('[CloudSaveService] push error:', error.message);
    }
  },

  async _pullFromCloud(): Promise<GameState | null> {
    const client = SupabaseService.client;
    if (!client) return null;

    const { data, error } = await client
      .from('cloud_saves')
      .select('game_state')
      .eq('session_id', sessionId())
      .single();

    if (error || !data) return null;
    return data.game_state as GameState;
  },
} as const;
