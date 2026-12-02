import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

interface RainDrop {
  line: Phaser.GameObjects.Rectangle;
  speed: number;
}

/**
 * Pooled ambient life for the Sunset Courtyard:
 * diagonal rain streaks, 2 drifting clouds, and flickering pillar lamps.
 * Drops motion speed to 50% during active attack telegraphs.
 */
export class AmbientEffects {
  private rain: RainDrop[] = [];
  private clouds: Phaser.GameObjects.Ellipse[] = [];
  private lamps: Phaser.GameObjects.Arc[] = [];

  constructor(scene: Phaser.Scene) {
    const { WIDTH, HEIGHT } = GAME_CONFIG.DISPLAY;

    // 2 drifting clouds
    this.clouds.push(
      scene.add.ellipse(280, 120, 260, 44, 0x26153d, 0.35).setDepth(-8),
      scene.add.ellipse(920, 165, 320, 52, 0x26153d, 0.28).setDepth(-8)
    );

    // 2 warm temple pillar lamps (not parry gold)
    this.lamps.push(
      scene.add.circle(52, 260, 6, 0xff8c42, 0.85).setDepth(-5),
      scene.add.circle(WIDTH - 52, 260, 6, 0xff8c42, 0.85).setDepth(-5)
    );

    // 40 pooled rain streaks
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(0, WIDTH);
      const y = Phaser.Math.Between(0, HEIGHT);
      const line = scene.add
        .rectangle(x, y, 2, 18, 0xf4ede4, 0.16)
        .setAngle(12)
        .setDepth(-4);
      this.rain.push({ line, speed: Phaser.Math.Between(520, 760) });
    }
  }

  public update(deltaMs: number, isAttacking: boolean): void {
    const { WIDTH, HEIGHT } = GAME_CONFIG.DISPLAY;
    const speedScale = isAttacking ? 0.5 : 1;
    const dt = (deltaMs / 1000) * speedScale;

    for (const drop of this.rain) {
      drop.line.y += drop.speed * dt;
      drop.line.x -= drop.speed * 0.2 * dt;
      if (drop.line.y > HEIGHT + 20) {
        drop.line.y = -20;
        drop.line.x = Phaser.Math.Between(0, WIDTH + 120);
      }
    }

    for (let i = 0; i < this.clouds.length; i++) {
      const cloud = this.clouds[i];
      cloud.x += (i === 0 ? 10 : 6) * dt;
      if (cloud.x > WIDTH + 180) {
        cloud.x = -180;
      }
    }

    for (const lamp of this.lamps) {
      lamp.setAlpha(0.75 + Math.random() * 0.25);
    }
  }
}

