import { GAME_CONFIG } from '../config/gameConfig';
import combosData from '../data/combos.json';
import { ActiveAttackState, AttackPhase, AttackType, ComboDefinition } from '../types';

/**
 * Runs one attack at a time from combos.json using the Phaser game clock:
 * IDLE -> WINDUP -> SPARK -> IMPACT -> RECOVERY -> IDLE.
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

  /**
   * Ends the active attack upon judgment and schedules the next attack
   * after the result display (700 ms) + wait (800 ms).
   */
  public resolveAttack(nowMs: number): void {
    if (!this.state) {
      return;
    }
    this.state.resolved = true;
    this.state.phase = 'RECOVERY';
    this.state.recoveryEndTimeMs = Math.min(
      this.state.recoveryEndTimeMs,
      nowMs + GAME_CONFIG.ATTACK.RECOVERY_MS
    );
    this.nextAttackAtMs =
      nowMs + GAME_CONFIG.ATTACK.RESULT_DISPLAY_MS + GAME_CONFIG.ATTACK.POST_RESULT_WAIT_MS;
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

    // Late miss if no input arrived by impact + 120 ms
    if (!attack.resolved && nowMs > attack.impactTimeMs + GAME_CONFIG.TIMING.PARRY_WINDOW_MS) {
      this.resolveAttack(nowMs);
      missedWindow = true;
    }

    if (nowMs >= attack.recoveryEndTimeMs) {
      this.state = null;
    } else if (attack.resolved || nowMs > attack.impactTimeMs + GAME_CONFIG.TIMING.PARRY_WINDOW_MS) {
      attack.phase = 'RECOVERY';
    } else if (nowMs >= attack.impactTimeMs) {
      attack.phase = 'IMPACT';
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
