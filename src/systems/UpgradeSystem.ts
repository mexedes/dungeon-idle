import { GameState, MonsterSlot, TrapSlot } from '../types';
import { MONSTER_DEFINITIONS } from '../data/monsters';
import { TRAP_DEFINITIONS } from '../data/traps';
import { GAME_CONFIG } from '../config/gameConfig';

export class UpgradeSystem {
  /** Total DPS: sum of (monster.baseDPS * level) * trap multiplier. Doubled during ad boost. */
  static getTotalDPS(state: GameState): number {
    const monsterDPS = state.monsters.reduce((sum, slot) => {
      const def = MONSTER_DEFINITIONS.find(m => m.id === slot.id);
      if (!def || slot.level === 0) return sum;
      return sum + def.baseDPS * slot.level;
    }, 0);

    const trapMultiplier = state.traps.reduce((mult, slot) => {
      const def = TRAP_DEFINITIONS.find(t => t.id === slot.id);
      if (!def || slot.level === 0) return mult;
      return mult + def.baseMultiplier * slot.level;
    }, 1); // starts at 1 (100%)

    const base = monsterDPS * trapMultiplier + state.baseDPS;
    const adBoostActive = (state.adBoostExpiresAt ?? 0) > Date.now();
    return adBoostActive ? base * 2 : base;
  }

  /** Gold per click (fraction of DPS defined by GAME_CONFIG, minimum 1). */
  static getClickValue(state: GameState): number {
    return Math.max(1, UpgradeSystem.getTotalDPS(state) * GAME_CONFIG.clickValueMultiplier);
  }

  /** Cost to upgrade a monster to the next level. */
  static getMonsterUpgradeCost(monsterId: string, currentLevel: number): number {
    const def = MONSTER_DEFINITIONS.find(m => m.id === monsterId);
    if (!def) return Infinity;
    return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel));
  }

  /** Cost to upgrade a trap to the next level. */
  static getTrapUpgradeCost(trapId: string, currentLevel: number): number {
    const def = TRAP_DEFINITIONS.find(t => t.id === trapId);
    if (!def) return Infinity;
    return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel));
  }

  /** Buy or upgrade a monster. Returns new state or null if can't afford. */
  static buyMonster(state: GameState, monsterId: string): GameState | null {
    const slot = state.monsters.find(m => m.id === monsterId);
    const currentLevel = slot?.level ?? 0;
    const cost = UpgradeSystem.getMonsterUpgradeCost(monsterId, currentLevel);

    if (state.gold < cost) return null;

    const updatedMonsters: MonsterSlot[] = state.monsters.some(m => m.id === monsterId)
      ? state.monsters.map(m =>
          m.id === monsterId ? { ...m, level: m.level + 1, unlocked: true } : m
        )
      : [...state.monsters, { id: monsterId, level: 1, unlocked: true }];

    return { ...state, gold: state.gold - cost, monsters: updatedMonsters };
  }

  /** Buy or upgrade a trap. Returns new state or null if can't afford. */
  static buyTrap(state: GameState, trapId: string): GameState | null {
    const slot = state.traps.find(t => t.id === trapId);
    const currentLevel = slot?.level ?? 0;
    const cost = UpgradeSystem.getTrapUpgradeCost(trapId, currentLevel);

    if (state.gold < cost) return null;

    const updatedTraps: TrapSlot[] = state.traps.some(t => t.id === trapId)
      ? state.traps.map(t =>
          t.id === trapId ? { ...t, level: t.level + 1, unlocked: true } : t
        )
      : [...state.traps, { id: trapId, level: 1, unlocked: true }];

    return { ...state, gold: state.gold - cost, traps: updatedTraps };
  }

  /** Apply prestige: reset gold/monsters/traps, award gems per floor completed. */
  static prestige(state: GameState, currentFloor: number): GameState {
    const gemsEarned = currentFloor * GAME_CONFIG.gemsPerFloorOnPrestige;
    const totalGems = state.dungeonGems + gemsEarned;
    return {
      ...state,
      gold: 0,
      totalGoldEarned: 0,
      currentFloor: 1,
      monsters: [],
      traps: [],
      dungeonGems: totalGems,
      prestigeCount: state.prestigeCount + 1,
      baseDPS: 1 + totalGems * GAME_CONFIG.prestigeDpsBoostPerGem,
    };
  }
}
