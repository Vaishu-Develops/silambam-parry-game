import Phaser from 'phaser';
import { GAME_CONFIG } from './config/gameConfig';
import { CalibrationScene } from './scenes/CalibrationScene';
import { FightScene } from './scenes/FightScene';
import { MenuScene } from './scenes/MenuScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ResultScene } from './scenes/ResultScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_CONFIG.DISPLAY.WIDTH,
  height: GAME_CONFIG.DISPLAY.HEIGHT,
  backgroundColor: GAME_CONFIG.DISPLAY.BACKGROUND_COLOR,
  input: {
    touch: true,
    mouse: true,
    activePointers: 3
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [PreloadScene, MenuScene, FightScene, ResultScene, CalibrationScene]
};

new Phaser.Game(config);

