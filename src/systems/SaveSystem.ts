import { GameState, DEFAULT_GAME_STATE } from '../types';

const SAVE_KEY = 'dungeon-idle-save';
const CURRENT_VERSION = 2;

export class SaveSystem {
  static init(): void {
    // Migration handled in load()
  }

  static save(state: GameState): void {
    const data: GameState = { ...state, lastSavedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }

  static load(): GameState {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_GAME_STATE, lastSavedAt: Date.now() };

    try {
      const parsed = JSON.parse(raw) as Partial<GameState>;
      if ((parsed.version ?? 0) < CURRENT_VERSION) {
        return SaveSystem.migrate(parsed);
      }
      // Merge with defaults so new fields are never undefined in old saves.
      return { ...DEFAULT_GAME_STATE, ...parsed } as GameState;
    } catch {
      return { ...DEFAULT_GAME_STATE, lastSavedAt: Date.now() };
    }
  }

  static clear(): void {
    localStorage.removeItem(SAVE_KEY);
  }

  private static migrate(old: Partial<GameState>): GameState {
    return {
      ...DEFAULT_GAME_STATE,
      ...old,
      // v1→v2: ensure totalGoldEarned exists (fallback to current gold)
      totalGoldEarned: old.totalGoldEarned ?? old.gold ?? 0,
      version: CURRENT_VERSION,
      lastSavedAt: Date.now(),
    };
  }
}
