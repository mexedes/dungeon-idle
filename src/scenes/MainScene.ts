import Phaser from 'phaser';
import { SaveSystem } from '../systems/SaveSystem';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { GameState } from '../types';
import { MONSTER_DEFINITIONS } from '../data/monsters';
import { FLOOR_DEFINITIONS } from '../data/floors';
import { GAME_CONFIG } from '../config/gameConfig';
import { AnalyticsService } from '../services/AnalyticsService';
import { FeatureFlagService } from '../services/FeatureFlagService';
import { CloudSaveService } from '../services/CloudSaveService';

const AD_BOOST_MS = GAME_CONFIG.adBoostDurationSeconds * 1000;

const DUNGEON_HEIGHT = 500;
const HERO_Y = 360;
const HERO_SPAWN_X = 500;
const HERO_DEAD_X = -20;
const HERO_SPEED_PX_PER_SEC = 60;

const FLOOR_COLORS: Record<number, number> = {
  1: 0x1a1a2e,
  2: 0x16213e,
  3: 0x0f3460,
  4: 0x1a0a2e,
  5: 0x2e0a0a,
};

const HERO_COLORS = [0xaaddff, 0xffddaa, 0xaaffdd, 0xffaadd, 0xddaaff];

export class MainScene extends Phaser.Scene {
  private gameState!: GameState;
  private bg!: Phaser.GameObjects.Graphics;
  private monsterLabels: Phaser.GameObjects.Text[] = [];
  private floorLabel!: Phaser.GameObjects.Text;
  private tapFeedback!: Phaser.GameObjects.Text;
  private heroes: Phaser.GameObjects.Graphics[] = [];

  constructor() {
    super({ key: 'MainScene' });
  }

  create(): void {
    // Boot analytics + feature flags (non-blocking; game uses defaults while loading).
    AnalyticsService.sessionStart();
    void FeatureFlagService.init();

    this.gameState = SaveSystem.load();

    this.drawDungeon();
    this.spawnMonsterLabels();

    // Floor name label
    this.floorLabel = this.add.text(240, 70, '', {
      fontSize: '16px',
      color: '#aaaacc',
      fontFamily: 'monospace',
    }).setOrigin(0.5, 0);
    this.updateFloorLabel();

    // Tap feedback text
    this.tapFeedback = this.add.text(240, 300, '', {
      fontSize: '22px',
      color: '#ffd700',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    // Idle tick (interval from config)
    this.time.addEvent({
      delay: GAME_CONFIG.idleTickMs,
      callback: this.onIdleTick,
      callbackScope: this,
      loop: true,
    });

    // Hero spawn (interval from config)
    this.time.addEvent({
      delay: GAME_CONFIG.heroSpawnMs,
      callback: this.spawnHero,
      callbackScope: this,
      loop: true,
    });

    // Tap for bonus gold
    this.input.on('pointerdown', (_ptr: Phaser.Input.Pointer, _objs: Phaser.GameObjects.GameObject[]) => {
      const clicked = UpgradeSystem.getClickValue(this.gameState);
      this.awardGold(clicked, true);
    });

    // Listen for purchase events from UIScene
    this.events.on('buyMonster', (monsterId: string) => {
      const next = UpgradeSystem.buyMonster(this.gameState, monsterId);
      if (next) {
        this.gameState = next;
        CloudSaveService.save(this.gameState);
        this.emitUpdate();
        this.spawnMonsterLabels();
      }
    });

    this.events.on('buyTrap', (trapId: string) => {
      const next = UpgradeSystem.buyTrap(this.gameState, trapId);
      if (next) {
        this.gameState = next;
        CloudSaveService.save(this.gameState);
        this.emitUpdate();
      }
    });

    this.events.on('prestige', () => {
      const floorBeforePrestige = this.gameState.currentFloor;
      const gemsEarned = floorBeforePrestige * GAME_CONFIG.gemsPerFloorOnPrestige;
      this.gameState = UpgradeSystem.prestige(this.gameState, floorBeforePrestige);
      CloudSaveService.save(this.gameState);
      AnalyticsService.prestige(floorBeforePrestige, gemsEarned);
      this.spawnMonsterLabels();
      this.drawDungeon();
      this.updateFloorLabel();
      this.emitUpdate();
    });

    this.events.on('adRewarded', () => {
      this.gameState = {
        ...this.gameState,
        adBoostExpiresAt: Date.now() + AD_BOOST_MS,
      };
      CloudSaveService.save(this.gameState);
      AnalyticsService.adView(GAME_CONFIG.adBoostDurationSeconds);
      this.emitUpdate();
    });

    this.applyOfflineEarnings();
    this.emitUpdate();
  }

  private drawDungeon(): void {
    if (this.bg) this.bg.destroy();
    const floor = this.gameState.currentFloor;
    const bgColor = FLOOR_COLORS[floor] ?? 0x1a1a2e;

    this.bg = this.add.graphics();

    // Main dungeon background
    this.bg.fillStyle(bgColor, 1);
    this.bg.fillRect(0, 0, 480, DUNGEON_HEIGHT);

    // Stone wall pattern — horizontal rows
    this.bg.fillStyle(0x000000, 0.3);
    for (let y = 80; y < DUNGEON_HEIGHT; y += 40) {
      this.bg.fillRect(0, y, 480, 2);
    }
    // Vertical stone joints (offset every other row)
    for (let row = 0; row < 12; row++) {
      const offset = row % 2 === 0 ? 0 : 60;
      for (let x = offset; x < 480; x += 120) {
        this.bg.fillRect(x, 80 + row * 40, 2, 40);
      }
    }

    // Corridor floor
    this.bg.fillStyle(0x000000, 0.4);
    this.bg.fillRect(0, HERO_Y - 10, 480, 60);

    // Torches
    const torchPositions = [60, 200, 280, 420];
    torchPositions.forEach(tx => {
      // Torch bracket
      this.bg.fillStyle(0x665533, 1);
      this.bg.fillRect(tx - 4, 105, 8, 20);
      // Flame (orange glow)
      this.bg.fillStyle(0xff8800, 0.9);
      this.bg.fillCircle(tx, 100, 8);
      this.bg.fillStyle(0xffcc00, 0.7);
      this.bg.fillCircle(tx, 96, 5);
    });

    // Panel separator line
    this.bg.lineStyle(2, 0x554477, 1);
    this.bg.lineBetween(0, DUNGEON_HEIGHT, 480, DUNGEON_HEIGHT);
  }

  private spawnMonsterLabels(): void {
    this.monsterLabels.forEach(l => l.destroy());
    this.monsterLabels = [];

    const owned = MONSTER_DEFINITIONS.filter(def =>
      (this.gameState.monsters.find(m => m.id === def.id)?.level ?? 0) > 0
    );

    const positions = [80, 240, 400];
    owned.slice(0, 3).forEach((def, i) => {
      const slot = this.gameState.monsters.find(m => m.id === def.id);
      const level = slot?.level ?? 0;
      const x = positions[i];
      const label = this.add.text(x, 200, `${def.emoji}\nLv.${level}`, {
        fontSize: '28px',
        color: '#ffffff',
        fontFamily: 'monospace',
        align: 'center',
      }).setOrigin(0.5);
      this.monsterLabels.push(label);
    });
  }

  private spawnHero(): void {
    const hero = this.add.graphics();
    const colorIdx = Phaser.Math.Between(0, HERO_COLORS.length - 1);
    const color = HERO_COLORS[colorIdx];

    hero.fillStyle(color, 1);
    hero.fillRect(-8, -16, 16, 20); // body
    hero.fillCircle(0, -22, 8);     // head

    hero.setPosition(HERO_SPAWN_X, HERO_Y);
    this.heroes.push(hero);

    const duration = (HERO_SPAWN_X - HERO_DEAD_X) / HERO_SPEED_PX_PER_SEC * 1000;
    this.tweens.add({
      targets: hero,
      x: HERO_DEAD_X,
      duration,
      ease: 'Linear',
      onComplete: () => {
        // Award gold when hero completes dungeon run (fraction of DPS from config)
        const goldDrop = Math.max(1, Math.floor(UpgradeSystem.getTotalDPS(this.gameState) * GAME_CONFIG.heroKillGoldFraction));
        this.awardGold(goldDrop, false);
        hero.destroy();
        this.heroes = this.heroes.filter(h => h !== hero);
      },
    });
  }

  private awardGold(amount: number, showFeedback: boolean): void {
    const rounded = Math.floor(amount);
    this.gameState = {
      ...this.gameState,
      gold: this.gameState.gold + rounded,
      totalGoldEarned: this.gameState.totalGoldEarned + rounded,
    };

    this.checkFloorProgress();
    CloudSaveService.save(this.gameState);
    this.emitUpdate();

    if (showFeedback && rounded > 0) {
      const sign = `+${formatCompact(rounded)}g`;
      this.tapFeedback.setText(sign).setAlpha(1).setY(280);
      this.tweens.add({
        targets: this.tapFeedback,
        y: 200,
        alpha: 0,
        duration: 800,
        ease: 'Sine.easeOut',
      });
    }
  }

  private checkFloorProgress(): void {
    const nextFloor = this.gameState.currentFloor + 1;
    const nextDef = FLOOR_DEFINITIONS.find(f => f.floor === nextFloor);
    if (!nextDef) return; // already max floor

    if (this.gameState.totalGoldEarned >= nextDef.goldThreshold) {
      this.gameState = { ...this.gameState, currentFloor: nextFloor };
      this.drawDungeon();
      this.updateFloorLabel();
      AnalyticsService.floorUnlock(nextFloor);
      this.events.emit('floorUnlocked', nextFloor);
    }
  }

  private updateFloorLabel(): void {
    const def = FLOOR_DEFINITIONS.find(f => f.floor === this.gameState.currentFloor);
    if (def && this.floorLabel) {
      this.floorLabel.setText(`Floor ${def.floor}: ${def.name}`);
    }
  }

  private onIdleTick(): void {
    const dps = UpgradeSystem.getTotalDPS(this.gameState);
    this.awardGold(dps, false);
  }

  private applyOfflineEarnings(): void {
    const now = Date.now();
    const secondsAway = Math.floor((now - this.gameState.lastSavedAt) / 1000);
    // Cap at configured max offline duration (GDD: 8 hours = 28 800 s)
    const effectiveSeconds = Math.min(secondsAway, GAME_CONFIG.offlineMaxSeconds);

    if (effectiveSeconds > GAME_CONFIG.offlineMinThresholdSeconds) {
      const dps = UpgradeSystem.getTotalDPS(this.gameState);
      // GDD §9: offlineGold = goldPerSec × offlineIncomeRate × min(seconds, maxSeconds)
      const offlineGold = Math.floor(dps * GAME_CONFIG.offlineIncomeRate * effectiveSeconds);
      if (offlineGold > 0) {
        this.awardGold(offlineGold, false);
        this.events.emit('offlineEarnings', offlineGold, effectiveSeconds);
      }
    }
  }

  private emitUpdate(): void {
    this.events.emit('stateChanged', this.gameState);
  }
}

function formatCompact(value: number): string {
  if (value < 1000) return value.toString();
  if (value < 1_000_000) return `${(value / 1000).toFixed(1)}K`;
  return `${(value / 1_000_000).toFixed(1)}M`;
}
