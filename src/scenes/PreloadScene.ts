import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { SaveSystem } from '../systems/SaveSystem';

const PLAYER_SHEETS = [
  'player_parry',
  'player_counter',
  'player_hit',
  'player_finisher',
  'player_windup_high',
  'player_windup_low',
  'player_windup_spin'
];

const ENEMY_SHEETS = [
  'enemy_windup_high',
  'enemy_attack_high',
  'enemy_windup_low',
  'enemy_attack_low',
  'enemy_windup_spin',
  'enemy_attack_spin',
  'enemy_hit',
  'enemy_stagger',
  'enemy_finisher'
];

/**
 * Preloads the temple courtyard background, single-frame idle poses,
 * and 4-frame (240x540) Silambam animation sprite sheets.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  public preload(): void {
    const { ARENA, COLORS } = GAME_CONFIG;
    this.cameras.main.setBackgroundColor(GAME_CONFIG.DISPLAY.BACKGROUND_COLOR);

    const loadingText = this.add
      .text(ARENA.CENTER_X, 340, 'LOADING...', {
        fontFamily: 'sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5);

    const barBg = this.add.rectangle(ARENA.CENTER_X, 395, 360, 14, 0x2a263d);
    const barFill = this.add
      .rectangle(ARENA.CENTER_X - 180, 395, 0, 14, COLORS.SPARK_GOLD_HEX)
      .setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      barFill.width = 360 * value;
    });

    this.load.on('complete', () => {
      loadingText.destroy();
      barBg.destroy();
      barFill.destroy();
    });

    this.load.image('bg_sunset', 'assets/backgrounds/arena_sunset.png');
    this.load.image('player_idle', 'assets/player/player_idle.png');
    this.load.image('enemy_idle', 'assets/enemy/enemy_idle.png');

    for (const key of PLAYER_SHEETS) {
      this.load.spritesheet(key, `assets/player/${key}.png`, {
        frameWidth: 240,
        frameHeight: 540
      });
    }

    for (const key of ENEMY_SHEETS) {
      this.load.spritesheet(key, `assets/enemy/${key}.png`, {
        frameWidth: 240,
        frameHeight: 540
      });
    }
  }

  public create(): void {
    for (const key of [...PLAYER_SHEETS, ...ENEMY_SHEETS]) {
      if (!this.anims.exists(`${key}_anim`)) {
        const isSpin = key.includes('spin');
        this.anims.create({
          key: `${key}_anim`,
          frames: this.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
          frameRate: key.includes('attack') ? 12 : 8,
          repeat: isSpin ? -1 : 0
        });
      }
    }

    const save = SaveSystem.load();
    this.scene.start(save.hasCalibrated ? 'MenuScene' : 'CalibrationScene');
  }
}
