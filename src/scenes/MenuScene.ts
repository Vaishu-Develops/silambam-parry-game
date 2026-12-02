import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { SaveSystem } from '../systems/SaveSystem';
import { ArenaBackground } from '../ui/ArenaBackground';

/**
 * Main Menu screen: title, tagline, Start Fight, and Calibrate buttons.
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  public create(): void {
    const { ARENA, COLORS } = GAME_CONFIG;
    new ArenaBackground(this);

    this.add
      .text(ARENA.CENTER_X, 170, 'SILAMBAM PARRY', {
        fontFamily: 'sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: COLORS.TEXT_WHITE
      })
      .setOrigin(0.5);

    this.add
      .text(ARENA.CENTER_X, 232, 'Oru Viral. Oru Vetri.', {
        fontFamily: 'sans-serif',
        fontSize: '24px',
        fontStyle: 'italic',
        color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5);

    const save = SaveSystem.load();
    this.add
      .text(ARENA.CENTER_X, 285, `Rank: ${save.rank}  (${save.xp} XP)`, {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: COLORS.TEXT_MUTED
      })
      .setOrigin(0.5);

    const startBtn = this.add
      .text(ARENA.CENTER_X, 370, 'START FIGHT', {
        fontFamily: 'sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#0A0A0F',
        backgroundColor: COLORS.PARRY_GOLD,
        padding: { x: 28, y: 12 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    startBtn.on('pointerdown', () => this.scene.start('FightScene'));

    const calBtn = this.add
      .text(ARENA.CENTER_X, 455, 'CALIBRATE', {
        fontFamily: 'sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: COLORS.TEXT_WHITE,
        backgroundColor: '#2A263D',
        padding: { x: 22, y: 10 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    calBtn.on('pointerdown', () => this.scene.start('CalibrationScene'));
  }
}

