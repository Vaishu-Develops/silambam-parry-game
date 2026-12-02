import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { SaveSystem } from '../systems/SaveSystem';
import { ArenaBackground } from '../ui/ArenaBackground';

export interface ResultData {
  won: boolean;
  heartsLeft: number;
  maxCombo: number;
}

/**
 * Post-fight Result screen with victory/defeat, stars, Retry, and Menu.
 */
export class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  public create(data: ResultData): void {
    const { ARENA, COLORS } = GAME_CONFIG;
    new ArenaBackground(this);

    const won = data?.won ?? false;
    const heartsLeft = data?.heartsLeft ?? 0;
    const maxCombo = data?.maxCombo ?? 0;
    const save = SaveSystem.addXp(won ? 60 + heartsLeft * 20 : 15);

    this.add
      .text(ARENA.CENTER_X, 170, won ? 'VETRI! (VICTORY)' : 'AYYO... (DEFEAT)', {
        fontFamily: 'sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: won ? COLORS.PARRY_GOLD : COLORS.HIT_RED
      })
      .setOrigin(0.5);

    const stars = won ? Math.max(1, Math.min(3, heartsLeft)) : 0;
    const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);

    this.add
      .text(ARENA.CENTER_X, 255, starText, {
        fontFamily: 'sans-serif',
        fontSize: '46px',
        color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5);

    this.add
      .text(ARENA.CENTER_X, 320, `Max Combo: ${maxCombo}  |  Rank: ${save.rank} (${save.xp} XP)`, {
        fontFamily: 'sans-serif',
        fontSize: '24px',
        color: COLORS.TEXT_WHITE
      })
      .setOrigin(0.5);

    const retryBtn = this.add
      .text(ARENA.CENTER_X - 110, 430, 'RETRY', {
        fontFamily: 'sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#0A0A0F',
        backgroundColor: COLORS.PARRY_GOLD,
        padding: { x: 24, y: 10 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    retryBtn.on('pointerdown', () => this.scene.start('FightScene'));

    const menuBtn = this.add
      .text(ARENA.CENTER_X + 110, 430, 'MENU', {
        fontFamily: 'sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: COLORS.TEXT_WHITE,
        backgroundColor: '#2A263D',
        padding: { x: 24, y: 10 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));
  }
}

