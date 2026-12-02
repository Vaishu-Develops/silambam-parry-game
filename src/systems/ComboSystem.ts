import { GAME_CONFIG } from '../config/gameConfig';

export interface ParryUpdateResult {
  comboCount: number;
  postureOrbs: number;
  postureBroken: boolean;
}

/**
 * Tracks the player's parry combo and the enemy's 5-orb posture bar.
 */
export class ComboSystem {
  private comboCount = 0;
  private postureOrbs = 0;

  public getComboCount(): number {
    return this.comboCount;
  }

  public getPostureOrbs(): number {
    return this.postureOrbs;
  }

  public registerParry(): ParryUpdateResult {
    this.comboCount += 1;
    this.postureOrbs = Math.min(this.postureOrbs + 1, GAME_CONFIG.POSTURE.MAX_ORBS);
    const postureBroken = this.postureOrbs >= GAME_CONFIG.POSTURE.MAX_ORBS;

    return {
      comboCount: this.comboCount,
      postureOrbs: this.postureOrbs,
      postureBroken
    };
  }

  public registerMiss(): void {
    this.comboCount = 0;
    this.postureOrbs = 0;
  }

  public resetPosture(): void {
    this.postureOrbs = 0;
  }
}

