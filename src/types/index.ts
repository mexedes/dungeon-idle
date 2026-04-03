/** Root game state — persisted to localStorage. */
export interface GameState {
  version: number;
  gold: number;
  totalGoldEarned: number;
  dungeonGems: number;
  currentFloor: number;
  baseDPS: number;
  prestigeCount: number;
  lastSavedAt: number;
  /** Epoch ms when the rewarded-ad 2× income boost expires; 0 = no active boost. */
  adBoostExpiresAt: number;
  monsters: MonsterSlot[];
  traps: TrapSlot[];
}

export interface MonsterSlot {
  id: string;
  level: number;
  unlocked: boolean;
}

export interface TrapSlot {
  id: string;
  level: number;
  unlocked: boolean;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  emoji: string;
  baseDPS: number;
  baseCost: number;
  costScale: number;
  floorUnlock: number;
}

export interface TrapDefinition {
  id: string;
  name: string;
  emoji: string;
  /** Added DPS multiplier per level (e.g. 0.1 = +10% total DPS per level). */
  baseMultiplier: number;
  baseCost: number;
  costScale: number;
  floorUnlock: number;
}

export interface FloorDefinition {
  floor: number;
  name: string;
  goldThreshold: number;
}

export const DEFAULT_GAME_STATE: GameState = {
  version: 2,
  gold: 0,
  totalGoldEarned: 0,
  dungeonGems: 0,
  currentFloor: 1,
  baseDPS: 1,
  prestigeCount: 0,
  lastSavedAt: Date.now(),
  adBoostExpiresAt: 0,
  monsters: [],
  traps: [],
};
