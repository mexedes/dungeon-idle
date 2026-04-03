import { MonsterDefinition } from '../types';

export const MONSTER_DEFINITIONS: MonsterDefinition[] = [
  { id: 'goblin',   name: 'Goblin',      emoji: '👺', baseDPS: 1,      baseCost: 10,       costScale: 1.15, floorUnlock: 1 },
  { id: 'skeleton', name: 'Skeleton',    emoji: '💀', baseDPS: 5,      baseCost: 75,       costScale: 1.15, floorUnlock: 1 },
  { id: 'orc',      name: 'Orc',         emoji: '👹', baseDPS: 20,     baseCost: 500,      costScale: 1.15, floorUnlock: 2 },
  { id: 'troll',    name: 'Troll',       emoji: '🧌', baseDPS: 80,     baseCost: 3000,     costScale: 1.15, floorUnlock: 2 },
  { id: 'knight',   name: 'Dark Knight', emoji: '⚔️', baseDPS: 300,    baseCost: 20000,    costScale: 1.15, floorUnlock: 3 },
  { id: 'witch',    name: 'Witch',       emoji: '🧙', baseDPS: 1000,   baseCost: 130000,   costScale: 1.15, floorUnlock: 3 },
  { id: 'vampire',  name: 'Vampire',     emoji: '🧛', baseDPS: 4000,   baseCost: 800000,   costScale: 1.15, floorUnlock: 4 },
  { id: 'dragon',   name: 'Dragon',      emoji: '🐉', baseDPS: 20000,  baseCost: 5000000,  costScale: 1.15, floorUnlock: 5 },
];
