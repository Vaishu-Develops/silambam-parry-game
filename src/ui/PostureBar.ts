import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Displays the ornate 5-orb enemy posture bar at the top-center of the screen.
 */
export class PostureBar {
  private orbs: Phaser.GameObjects.Arc[] = [];
  private orbGlows: Phaser.GameObjects.Arc[] = [];
  private fifthRing: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene) {
    const { ARENA, COLORS, POSTURE, UI } = GAME_CONFIG;
    const centerX = ARENA.CENTER_X;
    const barY = POSTURE.BAR_Y;

    // Ornate bevelled frame
    scene.add
      .rectangle(centerX, barY, POSTURE.FRAME_WIDTH_PX + 28, POSTURE.FRAME_HEIGHT_PX + 8, 0x0a0a0f, 0.8)
      .setStrokeStyle(2, 0x8b6f47);

    scene.add
      .text(centerX, barY - POSTURE.FRAME_HEIGHT_PX / 2 - 14, 'Posture / Rhythm', {
        fontFamily: 'sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: COLORS.TEXT_WHITE
      })
      .setOrigin(0.5);

    scene.add
      .text(centerX, barY + POSTURE.FRAME_HEIGHT_PX / 2 + 12, 'POSTURE', {
        fontFamily: 'sans-serif',
        fontSize: UI.POSTURE_LABEL_FONT_SIZE,
        fontStyle: 'bold',
        color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5);

    const totalWidth = (POSTURE.MAX_ORBS - 1) * POSTURE.ORB_SPACING_PX;
    const startX = centerX - totalWidth / 2;

    // Connecting gold-tinted line
    scene.add.rectangle(centerX, barY, totalWidth, 2, 0x8b6f47);

    for (let i = 0; i < POSTURE.MAX_ORBS; i++) {
      const orbX = startX + i * POSTURE.ORB_SPACING_PX;
      const glow = scene.add
        .circle(orbX, barY, POSTURE.ORB_RADIUS_PX + 6, COLORS.SPARK_GOLD_HEX, 0.25)
        .setVisible(false);
      const orb = scene.add
        .circle(orbX, barY, POSTURE.ORB_RADIUS_PX, COLORS.POSTURE_EMPTY_HEX)
        .setStrokeStyle(2, 0x8b6f47);
      this.orbGlows.push(glow);
      this.orbs.push(orb);
    }

    const fifthX = startX + (POSTURE.MAX_ORBS - 1) * POSTURE.ORB_SPACING_PX;
    this.fifthRing = scene.add
      .circle(fifthX, barY, POSTURE.ORB_RADIUS_PX + 6)
      .setStrokeStyle(2, COLORS.SPARK_GOLD_HEX)
      .setVisible(false);
  }

  public setLitCount(litCount: number): void {
    const { COLORS, POSTURE } = GAME_CONFIG;

    for (let i = 0; i < this.orbs.length; i++) {
      const isLit = i < litCount;
      this.orbGlows[i].setVisible(isLit);
      this.orbs[i].setFillStyle(isLit ? COLORS.SPARK_GOLD_HEX : COLORS.POSTURE_EMPTY_HEX);
      this.orbs[i].setStrokeStyle(2, isLit ? 0xf4ede4 : 0x8b6f47);
    }

    this.fifthRing.setVisible(litCount === POSTURE.MAX_ORBS - 1);
  }
}
