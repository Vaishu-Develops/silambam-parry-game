import { GAME_CONFIG } from '../config/gameConfig';
import combosData from '../data/combos.json';
import { ActiveAttackState, AttackPhase, AttackType, ComboDefinition } from '../types';

/**
 * Runs enemy combo timelines using the Phaser game clock.
 * State transitions: IDLE -> WINDUP -> SPARK -> IMPACT -> RECOVERY -> IDLE.
 */
export class AttackSystem {
  private combos: ComboDefinition[];
  private comboIndex = 0;
  private stepIndex = 0;
  private state: ActiveAttackState | null = null;
  private nextAttackAtMs = 0;

  constructor(startTimeMs: number) {
    this.combos = combosData as ComboDefinition[];
    this.nextAttackAtMs = startTimeMs + GAME_CONFIG.ATTACK.INITIAL_DELAY_MS;
  }

  public getState(): ActiveAttackState | null {
    return this.state;
  }

  public getPhase(): AttackPhase {
    return this.state ? this.state.phase : 'IDLE';
  }

  public markResolved(): void {
    if (this.state) {
      this.state.resolved = true;
    }
  }

  /**
   * Cancels any active recovery and pauses attacks until the given timestamp.
   */
  public pauseUntil(untilMs: number): void {
    this.state = null;
    this.nextAttackAtMs = untilMs;
  }

  public update(nowMs: number): { missedWindow: boolean } {
    let missedWindow = false;

    if (!this.state) {
      if (nowMs >= this.nextAttackAtMs) {
        this.startNextStep(nowMs);
      }
      return { missedWindow };
    }

    const attack = this.state;

    if (!attack.resolved && nowMs > attack.impactTimeMs + GAME_CONFIG.TIMING.PARRY_WINDOW_MS) {
      attack.resolved = true;
      missedWindow = true;
    }

    if (nowMs >= attack.recoveryEndTimeMs) {
      this.nextAttackAtMs = nowMs + attack.gapAfterMs;
      this.state = null;
    } else if (nowMs >= attack.impactTimeMs) {
      attack.phase = 'RECOVERY';
    } else if (nowMs >= attack.sparkTimeMs) {
      attack.phase = 'SPARK';
    } else {
      attack.phase = 'WINDUP';
    }

    return { missedWindow };
  }

  private startNextStep(nowMs: number): void {
    const combo = this.combos[this.comboIndex];
    const step = combo.attacks[this.stepIndex];

    this.stepIndex += 1;
    if (this.stepIndex >= combo.attacks.length) {
      this.stepIndex = 0;
      this.comboIndex = (this.comboIndex + 1) % this.combos.length;
    }

    this.startAttack(step.type, step.gapAfterMs, nowMs);
  }

  private startAttack(type: AttackType, gapAfterMs: number, nowMs: number): void {
    const windupMs = GAME_CONFIG.ATTACK.WINDUP_MS;
    const impactTimeMs = nowMs + windupMs;
    const sparkTimeMs = impactTimeMs - GAME_CONFIG.ATTACK.SPARK_LEAD_MS;
    const recoveryEndTimeMs = impactTimeMs + GAME_CONFIG.ATTACK.RECOVERY_MS;

    this.state = {
      type,
      phase: 'WINDUP',
      startTimeMs: nowMs,
      windupMs,
      impactTimeMs,
      sparkTimeMs,
      recoveryEndTimeMs,
      gapAfterMs,
      resolved: false
    };
  }
}
