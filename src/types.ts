/**
 * Shared TypeScript types for Silambam Parry.
 */

export type AttackType = 'HIGH' | 'LOW' | 'SPIN_L' | 'SPIN_R';

export type AttackPhase = 'IDLE' | 'WINDUP' | 'SPARK' | 'IMPACT' | 'RECOVERY';

export type JudgmentResult = 'PERFECT' | 'GREAT' | 'GOOD' | 'EARLY' | 'LATE' | 'WRONG';

export type InputAction = 'SWIPE_UP' | 'SWIPE_DOWN' | 'TAP_LEFT' | 'TAP_RIGHT';

export interface ComboStep {
  type: AttackType;
  gapAfterMs: number;
}

export interface ComboDefinition {
  id: string;
  attacks: ComboStep[];
}

export interface ActiveAttackState {
  type: AttackType;
  phase: AttackPhase;
  startTimeMs: number;
  windupMs: number;
  impactTimeMs: number;
  sparkTimeMs: number;
  recoveryEndTimeMs: number;
  gapAfterMs: number;
  resolved: boolean;
}
