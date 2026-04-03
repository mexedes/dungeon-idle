import Phaser from 'phaser';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload(): void {
    // Show loading bar
    const { width, height } = this.scale;
    const barWidth = 300;
    const barHeight = 16;
    const x = (width - barWidth) / 2;
    const y = height / 2;

    this.add.rectangle(x + barWidth / 2, y, barWidth + 4, barHeight + 4, 0x444466);
    const bar = this.add.rectangle(x, y, 0, barHeight, 0x9966ff);
    bar.setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      bar.width = barWidth * value;
    });

    // Placeholder assets — replace with real sprites
    // this.load.image('hero', 'assets/sprites/hero.png');
    // this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
  }

  create(): void {
    this.scene.start('MainScene');
    this.scene.launch('UIScene');
  }
}
