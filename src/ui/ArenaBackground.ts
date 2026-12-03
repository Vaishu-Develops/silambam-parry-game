import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Displays the painted Tamil temple courtyard sunset background.
 */
export class ArenaBackground {
  constructor(scene: Phaser.Scene) {
    const { WIDTH, HEIGHT } = GAME_CONFIG.DISPLAY;

    if (scene.textures.exists('bg_sunset')) {
      scene.add
        .image(WIDTH / 2, HEIGHT / 2, 'bg_sunset')
        .setDisplaySize(WIDTH, HEIGHT)
        .setDepth(-10);
    } else {
      const sky = scene.add.graphics().setDepth(-10);
      sky.fillGradientStyle(0x1f1238, 0x1f1238, 0xff6b35, 0xff6b35, 1);
      sky.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }
}
