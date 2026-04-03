import { TrapDefinition } from '../types';

export const TRAP_DEFINITIONS: TrapDefinition[] = [
  { id: 'spikes',  name: 'Spike Trap',    emoji: '🗡️', baseMultiplier: 0.10, baseCost: 50,      costScale: 1.20, floorUnlock: 1 },
  { id: 'fire',    name: 'Fire Pit',      emoji: '🔥', baseMultiplier: 0.25, baseCost: 1000,    costScale: 1.20, floorUnlock: 2 },
  { id: 'poison',  name: 'Poison Cloud',  emoji: '☠️', baseMultiplier: 0.50, baseCost: 25000,   costScale: 1.20, floorUnlock: 3 },
  { id: 'rune',    name: 'Dark Rune',     emoji: '🔮', baseMultiplier: 1.00, baseCost: 1000000, costScale: 1.20, floorUnlock: 4 },
];
