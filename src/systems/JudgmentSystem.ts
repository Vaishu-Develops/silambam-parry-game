import { GAME_CONFIG } from '../config/gameConfig';
import strings from '../data/strings.json';
import { JudgmentResult } from '../types';

export interface JudgmentOutput {
  result: JudgmentResult;
  isParry: boolean;
  deltaMs: number;
  label: string;
}

/**
 * Evaluates a player input against the attack's impact time using the
 * calibrated offset and returns PERFECT / GREAT / GOOD / EARLY / LATE / WRONG.
 */
export class JudgmentSystem {
  public static evaluate(
    rawInputTimeMs: number,
    impactTimeMs: number,
    calibrationOffsetMs: number,
    isRightDirection: boolean
  ): JudgmentOutput {
    const adjustedTimeMs = rawInputTimeMs - calibrationOffsetMs;
    const deltaMs = adjustedTimeMs - impactTimeMs;

    if (!isRightDirection) {
      return { result: 'WRONG', isParry: false, deltaMs, label: strings.en.miss };
    }

    const absDelta = Math.abs(deltaMs);
    const { PERFECT_WINDOW_MS, GREAT_WINDOW_MS, PARRY_WINDOW_MS } = GAME_CONFIG.TIMING;

    if (absDelta <= PERFECT_WINDOW_MS) {
      return { result: 'PERFECT', isParry: true, deltaMs, label: strings.en.perfect };
    }
    if (absDelta <= GREAT_WINDOW_MS) {
      return { result: 'GREAT', isParry: true, deltaMs, label: strings.en.great };
    }
    if (absDelta <= PARRY_WINDOW_MS) {
      return { result: 'GOOD', isParry: true, deltaMs, label: strings.en.good };
    }
    if (deltaMs < 0) {
      return { result: 'EARLY', isParry: false, deltaMs, label: strings.en.miss };
    }
    return { result: 'LATE', isParry: false, deltaMs, label: strings.en.miss };
  }
}

