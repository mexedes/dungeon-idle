import Phaser from 'phaser';
import { GameState } from '../types';
import { MONSTER_DEFINITIONS } from '../data/monsters';
import { TRAP_DEFINITIONS } from '../data/traps';
import { FLOOR_DEFINITIONS } from '../data/floors';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { AdService } from '../services/AdService';
import { formatNumber } from '../utils/format';

const ROW_H = 52;
const TAB_Y = 512;

type TabName = 'monsters' | 'traps';

interface UpgradeRow {
  bg: Phaser.GameObjects.Rectangle;
  emoji: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  levelText: Phaser.GameObjects.Text;
  costText: Phaser.GameObjects.Text;
  buyBtn: Phaser.GameObjects.Rectangle;
  buyLabel: Phaser.GameObjects.Text;
}

export class UIScene extends Phaser.Scene {
  private goldText!: Phaser.GameObjects.Text;
  private dpsText!: Phaser.GameObjects.Text;
  private floorProgressBar!: Phaser.GameObjects.Rectangle;
  private floorProgressText!: Phaser.GameObjects.Text;
  private tabMonster!: Phaser.GameObjects.Rectangle;
  private tabTrap!: Phaser.GameObjects.Rectangle;
  private tabMonsterLabel!: Phaser.GameObjects.Text;
  private tabTrapLabel!: Phaser.GameObjects.Text;
  private upgradeRows: UpgradeRow[] = [];
  private prestigeBtn!: Phaser.GameObjects.Rectangle;
  private prestigeBtnLabel!: Phaser.GameObjects.Text;
  private offlinePopup: Phaser.GameObjects.Text | null = null;
  private adBtn!: Phaser.GameObjects.Rectangle;
  private adBtnLabel!: Phaser.GameObjects.Text;

  private activeTab: TabName = 'monsters';
  private currentState: GameState | null = null;

  constructor() {
    super({ key: 'UIScene' });
  }

  create(): void {
    this.createHUD();
    this.createTabs();
    this.createPrestigeButton();

    const main = this.scene.get('MainScene');

    main.events.on('stateChanged', (state: GameState) => {
      this.currentState = state;
      this.refreshHUD(state);
      this.refreshUpgradeList(state);
      this.refreshPrestige(state);
    });

    main.events.on('offlineEarnings', (gold: number, seconds: number) => {
      this.showOfflinePopup(gold, seconds);
    });

    main.events.on('floorUnlocked', (floor: number) => {
      this.showFlashMessage(`Floor ${floor} Unlocked!`, '#ffd700');
    });
  }

  private createHUD(): void {
    // Semi-transparent top bar
    const topBg = this.add.rectangle(0, 0, 480, 70, 0x000000, 0.7).setOrigin(0, 0);
    topBg.setInteractive(); // block clicks through to dungeon

    this.goldText = this.add.text(16, 8, 'Gold: 0', {
      fontSize: '20px',
      color: '#ffd700',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0, 0);

    this.dpsText = this.add.text(16, 34, 'DPS: 1', {
      fontSize: '14px',
      color: '#aaaaff',
      fontFamily: 'monospace',
    }).setOrigin(0, 0);

    // Watch Ad button (top-right of HUD)
    this.adBtn = this.add.rectangle(395, 35, 160, 28, 0x446622, 1)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.onWatchAdClicked());

    this.adBtnLabel = this.add.text(395, 35, '⚡ Watch Ad 2×', {
      fontSize: '12px',
      color: '#aaffaa',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Floor progress bar (below dungeon)
    const progressY = 504;
    this.add.rectangle(240, progressY, 480, 8, 0x222244, 1).setOrigin(0.5, 0.5);
    this.add.rectangle(4, progressY - 3, 472, 6, 0x332255, 1).setOrigin(0, 0.5);
    this.floorProgressBar = this.add.rectangle(4, progressY - 3, 0, 6, 0x9966ff, 1).setOrigin(0, 0.5);
    this.floorProgressText = this.add.text(240, progressY, '', {
      fontSize: '10px',
      color: '#aaaacc',
      fontFamily: 'monospace',
    }).setOrigin(0.5, 0.5);
  }

  private createTabs(): void {
    const tabY = TAB_Y;

    this.tabMonster = this.add.rectangle(120, tabY, 220, 34, 0x9966ff, 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.switchTab('monsters'));
    this.tabMonsterLabel = this.add.text(120, tabY, '⚔ Monsters', {
      fontSize: '14px', color: '#ffffff', fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.tabTrap = this.add.rectangle(360, tabY, 220, 34, 0x443366, 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.switchTab('traps'));
    this.tabTrapLabel = this.add.text(360, tabY, '🗡 Traps', {
      fontSize: '14px', color: '#aaaaaa', fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Panel background
    this.add.rectangle(240, 700, 480, 320, 0x111122, 1).setOrigin(0.5, 0);

    this.buildUpgradeRows();
  }

  private buildUpgradeRows(): void {
    this.upgradeRows.forEach(r => {
      r.bg.destroy(); r.emoji.destroy(); r.nameText.destroy();
      r.levelText.destroy(); r.costText.destroy(); r.buyBtn.destroy(); r.buyLabel.destroy();
    });
    this.upgradeRows = [];

    const defs = this.activeTab === 'monsters' ? MONSTER_DEFINITIONS : TRAP_DEFINITIONS;
    const startY = TAB_Y + 24;

    defs.forEach((def, i) => {
      const y = startY + i * ROW_H;
      const rowBg = this.add.rectangle(240, y, 470, ROW_H - 4, 0x1a1a33, 1).setOrigin(0.5, 0);

      const emojiLabel = this.add.text(18, y + 8, def.emoji, {
        fontSize: '24px', fontFamily: 'monospace',
      }).setOrigin(0, 0);

      const nameTxt = this.add.text(52, y + 4, def.name, {
        fontSize: '13px', color: '#ccccff', fontFamily: 'monospace',
      }).setOrigin(0, 0);

      const levelTxt = this.add.text(52, y + 22, 'Lv.0', {
        fontSize: '11px', color: '#888899', fontFamily: 'monospace',
      }).setOrigin(0, 0);

      const costTxt = this.add.text(240, y + 12, '', {
        fontSize: '12px', color: '#ffcc44', fontFamily: 'monospace',
      }).setOrigin(0.5, 0);

      const buyBtn = this.add.rectangle(410, y + ROW_H / 2 - 6, 100, 30, 0x553399, 1)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          const mainScene = this.scene.get('MainScene');
          if (this.activeTab === 'monsters') {
            mainScene.events.emit('buyMonster', def.id);
          } else {
            mainScene.events.emit('buyTrap', def.id);
          }
        });

      const buyLbl = this.add.text(410, y + ROW_H / 2 - 6, 'BUY', {
        fontSize: '13px', color: '#ffffff', fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(0.5);

      this.upgradeRows.push({
        bg: rowBg, emoji: emojiLabel, nameText: nameTxt,
        levelText: levelTxt, costText: costTxt, buyBtn, buyLabel: buyLbl,
      });
    });
  }

  private switchTab(tab: TabName): void {
    this.activeTab = tab;

    const activeColor = 0x9966ff;
    const inactiveColor = 0x443366;

    this.tabMonster.fillColor = tab === 'monsters' ? activeColor : inactiveColor;
    this.tabTrap.fillColor = tab === 'traps' ? activeColor : inactiveColor;
    this.tabMonsterLabel.setColor(tab === 'monsters' ? '#ffffff' : '#aaaaaa');
    this.tabTrapLabel.setColor(tab === 'traps' ? '#ffffff' : '#aaaaaa');

    this.buildUpgradeRows();

    if (this.currentState) {
      this.refreshUpgradeList(this.currentState);
    }
  }

  private createPrestigeButton(): void {
    this.prestigeBtn = this.add.rectangle(240, 832, 300, 36, 0x660033, 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (!this.currentState || this.currentState.currentFloor < 5) return;
        const mainScene = this.scene.get('MainScene');
        mainScene.events.emit('prestige');
      });

    this.prestigeBtnLabel = this.add.text(240, 832, '✨ PRESTIGE (Floor 5 required)', {
      fontSize: '12px', color: '#ff6699', fontFamily: 'monospace',
    }).setOrigin(0.5);
  }

  private refreshHUD(state: GameState): void {
    const dps = UpgradeSystem.getTotalDPS(state);
    this.goldText.setText(`Gold: ${formatNumber(state.gold)}`);
    this.dpsText.setText(`DPS: ${formatNumber(dps)} | Gems: ${state.dungeonGems}`);
    this.updateFloorProgress(state);
    this.refreshAdButton(state);
  }

  private refreshAdButton(state: GameState): void {
    const now = Date.now();
    const boostExpiresAt = state.adBoostExpiresAt ?? 0;
    const boostActive = boostExpiresAt > now;

    if (boostActive) {
      const secondsLeft = Math.ceil((boostExpiresAt - now) / 1000);
      const m = Math.floor(secondsLeft / 60);
      const s = secondsLeft % 60;
      this.adBtnLabel.setText(`⚡ 2× ${m}:${s.toString().padStart(2, '0')}`);
      this.adBtn.fillColor = 0x334422;
      this.adBtn.removeInteractive();
    } else if (AdService.isLoading) {
      this.adBtnLabel.setText('⚡ Loading...');
      this.adBtn.fillColor = 0x334422;
    } else {
      this.adBtnLabel.setText('⚡ Watch Ad 2×');
      this.adBtn.fillColor = 0x446622;
      this.adBtn.setInteractive({ useHandCursor: true });
    }
  }

  private onWatchAdClicked(): void {
    if (!this.currentState || AdService.isLoading) return;

    // Disable button immediately while ad loads
    this.adBtn.removeInteractive();
    this.adBtnLabel.setText('⚡ Loading...');
    this.adBtn.fillColor = 0x334422;

    AdService.watchRewardedAd().then(rewarded => {
      if (rewarded) {
        const mainScene = this.scene.get('MainScene');
        mainScene.events.emit('adRewarded');
        this.showFlashMessage('⚡ 2× Income for 5 min!', '#aaffaa');
      }
    });
  }

  private updateFloorProgress(state: GameState): void {
    const curFloor = FLOOR_DEFINITIONS.find(f => f.floor === state.currentFloor);
    const nextFloor = FLOOR_DEFINITIONS.find(f => f.floor === state.currentFloor + 1);

    if (!nextFloor || !curFloor) {
      this.floorProgressBar.width = 472;
      this.floorProgressText.setText('MAX FLOOR');
      return;
    }

    const progress = Math.min(1, state.totalGoldEarned / nextFloor.goldThreshold);
    this.floorProgressBar.width = Math.floor(472 * progress);
    this.floorProgressText.setText(
      `${formatNumber(state.totalGoldEarned)} / ${formatNumber(nextFloor.goldThreshold)}`
    );
  }

  private refreshUpgradeList(state: GameState): void {
    const defs = this.activeTab === 'monsters' ? MONSTER_DEFINITIONS : TRAP_DEFINITIONS;

    defs.forEach((def, i) => {
      const row = this.upgradeRows[i];
      if (!row) return;

      const slot = this.activeTab === 'monsters'
        ? state.monsters.find(m => m.id === def.id)
        : state.traps.find(t => t.id === def.id);

      const level = slot?.level ?? 0;
      const floorDef = FLOOR_DEFINITIONS.find(f => f.floor === def.floorUnlock);
      const locked = state.currentFloor < def.floorUnlock;

      row.levelText.setText(locked
        ? `🔒 Floor ${def.floorUnlock} (${floorDef?.name ?? '?'})`
        : `Lv. ${level}`
      );

      const cost = this.activeTab === 'monsters'
        ? UpgradeSystem.getMonsterUpgradeCost(def.id, level)
        : UpgradeSystem.getTrapUpgradeCost(def.id, level);

      row.costText.setText(locked ? '' : `${formatNumber(cost)}g`);

      const canAfford = !locked && state.gold >= cost;
      row.buyBtn.fillColor = locked ? 0x222233 : canAfford ? 0x553399 : 0x332244;
      row.buyLabel.setColor(canAfford ? '#ffffff' : '#666688');
      row.buyLabel.setText(locked ? '🔒' : 'BUY');

      if (locked) {
        row.buyBtn.removeInteractive();
      } else {
        row.buyBtn.setInteractive({ useHandCursor: true });
      }
    });
  }

  private refreshPrestige(state: GameState): void {
    const canPrestige = state.currentFloor >= 5;
    this.prestigeBtn.fillColor = canPrestige ? 0x990044 : 0x330022;
    this.prestigeBtnLabel.setColor(canPrestige ? '#ff88aa' : '#553344');
    this.prestigeBtnLabel.setText(
      canPrestige
        ? `✨ PRESTIGE (+${state.currentFloor} Gems)`
        : `✨ Prestige — reach Floor 5`
    );
  }

  private showOfflinePopup(gold: number, seconds: number): void {
    if (this.offlinePopup) this.offlinePopup.destroy();
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const timeStr = h > 0 ? `${h}h ${m}m` : `${m}m`;

    this.offlinePopup = this.add.text(240, 280,
      `Welcome back!\n+${formatNumber(gold)} gold\n(away ${timeStr})`,
      {
        fontSize: '18px', color: '#ffffff', fontFamily: 'monospace',
        align: 'center', backgroundColor: '#222244',
        padding: { x: 16, y: 12 },
      }
    ).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: this.offlinePopup,
      alpha: 0,
      delay: 3500,
      duration: 700,
      onComplete: () => { this.offlinePopup?.destroy(); this.offlinePopup = null; },
    });
  }

  private showFlashMessage(msg: string, color: string): void {
    const txt = this.add.text(240, 250, msg, {
      fontSize: '22px', color, fontFamily: 'monospace', fontStyle: 'bold',
      backgroundColor: '#000000',
      padding: { x: 12, y: 8 },
    }).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: txt,
      y: 190,
      alpha: 0,
      duration: 1500,
      ease: 'Sine.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}
