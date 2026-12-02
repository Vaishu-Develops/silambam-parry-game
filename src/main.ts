import Phaser from 'phaser';
import { GAME_CONFIG } from './config/gameConfig';
import { FightScene } from './scenes/FightScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_CONFIG.DISPLAY.WIDTH,
  height: GAME_CONFIG.DISPLAY.HEIGHT,
  backgroundColor: GAME_CONFIG.DISPLAY.BACKGROUND_COLOR,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [FightScene]
};

new Phaser.Game(config);

