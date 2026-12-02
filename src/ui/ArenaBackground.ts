import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Draws a rich Tamil temple courtyard at sunset:
 * stormy purple-to-fiery-orange sky, layered Dravidian gopurams & mandapam colonnades,
 * carved stone pillars with hanging banyan vines, and wet stone floor reflections.
 */
export class ArenaBackground {
  constructor(scene: Phaser.Scene) {
    const { WIDTH, HEIGHT } = GAME_CONFIG.DISPLAY;
    const floorY = GAME_CONFIG.ARENA.FLOOR_Y;

    // 1. Sunset sky gradient (deep indigo-purple -> fiery sunset orange)
    const sky = scene.add.graphics().setDepth(-10);
    sky.fillGradientStyle(0x1f1238, 0x1f1238, 0xff6b35, 0xff6b35, 1);
    sky.fillRect(0, 0, WIDTH, floorY);

    // Warm golden horizon glow
    scene.add.ellipse(WIDTH / 2, floorY - 20, 620, 260, 0xff9e44, 0.28).setDepth(-9);
    scene.add.ellipse(WIDTH / 2, floorY - 10, 320, 140, 0xf5b301, 0.16).setDepth(-9);

    // 2. Distant Dravidian temple gopurams & mandapam colonnades
    const temple = scene.add.graphics().setDepth(-8);
    this.drawGopuram(temple, 340, floorY, 0.9, 0x241432, 0.88);
    this.drawGopuram(temple, 960, floorY, 0.72, 0x241432, 0.78);
    this.drawGopuram(temple, 640, floorY, 0.55, 0x351a3d, 0.65);

    // Side mandapam colonnades
    temple.fillStyle(0x190e24, 0.85);
    temple.fillRect(80, floorY - 125, 210, 125);
    temple.fillRect(WIDTH - 290, floorY - 125, 210, 125);
    temple.fillStyle(0xff6b35, 0.22);
    for (let x = 105; x < 260; x += 42) {
      temple.fillRect(x, floorY - 90, 20, 90);
      temple.fillRect(WIDTH - x - 20, floorY - 90, 20, 90);
    }

    // 3. Carved granite foreground pillars + hanging banyan vines
    const pillars = scene.add.graphics().setDepth(-7);
    this.drawCarvedPillar(pillars, 0, HEIGHT, 1);
    this.drawCarvedPillar(pillars, WIDTH, HEIGHT, -1);

    // Banyan vines & leaves at upper corners
    pillars.fillStyle(0x0a0a0f, 0.9);
    for (const vx of [68, 108, 148, WIDTH - 68, WIDTH - 108, WIDTH - 148]) {
      const len = Phaser.Math.Between(90, 170);
      pillars.fillRect(vx, 0, 3, len);
      pillars.fillEllipse(vx + 6, len * 0.6, 14, 7);
      pillars.fillEllipse(vx - 6, len * 0.85, 12, 6);
    }

    // 4. Wet stone courtyard floor with sunset reflection
    const floor = scene.add.graphics().setDepth(-6);
    floor.fillGradientStyle(0x3b1f2b, 0x3b1f2b, 0x0a0a0f, 0x0a0a0f, 1);
    floor.fillRect(0, floorY, WIDTH, HEIGHT - floorY);
    floor.fillStyle(0xff8c42, 0.22);
    floor.fillEllipse(WIDTH / 2, floorY + 50, 580, 110);
    floor.fillStyle(0xff6b35, 0.28);
    floor.fillRect(0, floorY, WIDTH, 3);
    // Subtle stone tile joints
    floor.lineStyle(1, 0x0a0a0f, 0.45);
    for (let x = 140; x < WIDTH; x += 160) {
      floor.lineBetween(x, floorY, x + (x - WIDTH / 2) * 0.35, HEIGHT);
    }
  }

  private drawGopuram(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    floorY: number,
    scale: number,
    color: number,
    alpha: number
  ): void {
    g.fillStyle(color, alpha);
    const tiers = [
      { w: 170, h: 60 },
      { w: 140, h: 52 },
      { w: 112, h: 46 },
      { w: 86, h: 40 },
      { w: 62, h: 34 },
      { w: 40, h: 26 }
    ];
    let y = floorY;
    for (const t of tiers) {
      const w = t.w * scale;
      const h = t.h * scale;
      y -= h;
      g.fillRect(cx - w / 2, y, w, h);
    }
    // Kalasam finials at top
    for (const dx of [-10, 0, 10]) {
      g.fillRect(cx + dx * scale - 2, y - 14 * scale, 4 * scale, 14 * scale);
    }
  }

  private drawCarvedPillar(
    g: Phaser.GameObjects.Graphics,
    edgeX: number,
    height: number,
    dir: 1 | -1
  ): void {
    g.fillStyle(0x0a0a0f, 0.96);
    const x0 = dir === 1 ? 0 : edgeX - 78;
    g.fillRect(x0, 0, 78, height);

    // Stepped temple pillar corbels & capital carvings
    const bands = [70, 140, 260, 420, 530];
    for (const by of bands) {
      g.fillStyle(0x161224, 0.95);
      g.fillRect(x0 - (dir === -1 ? 14 : 0), by, 92, 16);
    }
  }
}
