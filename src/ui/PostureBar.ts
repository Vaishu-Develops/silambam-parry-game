import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Displays the 5-orb enemy posture bar at the top-center of the screen.
 */
export class PostureBar {
  private orbs: Phaser.GameObjects.Arc[] = [];
  private fifthRing: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene) {
    const { ARENA, COLORS, POSTURE, UI } = GAME_CONFIG;
    const centerX = ARENA.CENTER_X;
    const barY = POSTURE.BAR_Y;

    // Ornate frame around the 5 orbs
    scene.add
      .rectangle(centerX, barY, POSTURE.FRAME_WIDTH_PX, POSTURE.FRAME_HEIGHT_PX, COLORS.BACKGROUND_HEX, 0.85)
      .setStrokeStyle(2, COLORS.POSTURE_FRAME_HEX);

    scene.add
      .text(centerX, barY - POSTURE.FRAME_HEIGHT_PX / 2 - 10, 'POSTURE', {
        fontFamily: 'sans-serif',
        fontSize: UI.POSTURE_LABEL_FONT_SIZE,
        fontStyle: 'bold',
        color: COLORS.TEXT_MUTED
      })
      .setOrigin(0.5);

    const totalWidth = (POSTURE.MAX_ORBS - 1) * POSTURE.ORB_SPACING_PX;
    const startX = centerX - totalWidth / 2;

    // Thin connecting line behind orbs
    scene.add.rectangle(centerX, barY, totalWidth, 2, COLORS.POSTURE_FRAME_HEX);

    for (let i = 0; i < POSTURE.MAX_ORBS; i++) {
      const orbX = startX + i * POSTURE.ORB_SPACING_PX;
      const orb = scene.add
        .circle(orbX, barY, POSTURE.ORB_RADIUS_PX, COLORS.POSTURE_EMPTY_HEX)
        .setStrokeStyle(2, COLORS.POSTURE_FRAME_HEX);
      this.orbs.push(orb);
    }

    // Highlight ring around the 5th orb when 4 orbs are lit
    const fifthX = startX + (POSTURE.MAX_ORBS - 1) * POSTURE.ORB_SPACING_PX;
    this.fifthRing = scene.add
      .circle(fifthX, barY, POSTURE.ORB_RADIUS_PX + 5)
      .setStrokeStyle(2, COLORS.SPARK_GOLD_HEX)
      .setVisible(false);
  }

  public setLitCount(litCount: number): void {
    const { COLORS, POSTURE } = GAME_CONFIG;

    for (let i = 0; i < this.orbs.length; i++) {
      const isLit = i < litCount;
      this.orbs[i].setFillStyle(isLit ? COLORS.SPARK_GOLD_HEX : COLORS.POSTURE_EMPTY_HEX);
      this.orbs[i].setStrokeStyle(2, isLit ? COLORS.SPARK_GOLD_HEX : COLORS.POSTURE_FRAME_HEX);
    }

    this.fifthRing.setVisible(litCount === POSTURE.MAX_ORBS - 1);
  }
}

