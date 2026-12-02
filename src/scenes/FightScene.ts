import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { AttackSystem } from '../systems/AttackSystem';
import { ComboSystem } from '../systems/ComboSystem';
import { InputSystem } from '../systems/InputSystem';
import { AttackType, InputAction } from '../types';
import { PostureBar } from '../ui/PostureBar';

const EXPECTED_ACTION: Record<AttackType, InputAction> = {
  HIGH: 'SWIPE_UP',
  LOW: 'SWIPE_DOWN',
  SPIN_L: 'TAP_LEFT',
  SPIN_R: 'TAP_RIGHT'
};

/**
 * Milestone 2: Gray-box fight scene with all 4 attacks, combo counter,
 * 5-orb posture bar, edge arrows for SPIN attacks, and placeholder Finisher.
 */
export class FightScene extends Phaser.Scene {
  private attackSystem!: AttackSystem;
  private comboSystem!: ComboSystem;
  private inputSystem!: InputSystem;
  private postureBar!: PostureBar;

  private playerRect!: Phaser.GameObjects.Rectangle;
  private enemyRect!: Phaser.GameObjects.Rectangle;
  private enemyStaff!: Phaser.GameObjects.Rectangle;
  private sparkIndicator!: Phaser.GameObjects.Arc;
  private leftArrow!: Phaser.GameObjects.Text;
  private rightArrow!: Phaser.GameObjects.Text;

  private feedbackText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private phaseText!: Phaser.GameObjects.Text;
  private debugInputText!: Phaser.GameObjects.Text;

  private feedbackUntilMs = 0;
  private finisherUntilMs = 0;
  private playerParryUntilMs = 0;
  private playerHitUntilMs = 0;
  private playerGuardUntilMs = 0;
  private lastGuardAction: InputAction | null = null;

  private playerBaseX = 0;
  private playerBaseY = 0;
  private enemyBaseY = 0;

  constructor() {
    super('FightScene');
  }

  public create(): void {
    const { ARENA, COLORS, DISPLAY, UI } = GAME_CONFIG;
    this.cameras.main.setBackgroundColor(DISPLAY.BACKGROUND_COLOR);

    this.add
      .rectangle(ARENA.CENTER_X, ARENA.FLOOR_Y, DISPLAY.WIDTH, 2, COLORS.FLOOR_LINE_HEX)
      .setOrigin(0.5);

    const halfSpacing = ARENA.FIGHTER_SPACING_PX / 2;
    this.playerBaseX = ARENA.CENTER_X - halfSpacing;
    const enemyX = ARENA.CENTER_X + halfSpacing;
    this.playerBaseY = ARENA.FLOOR_Y - ARENA.PLAYER_HEIGHT / 2;
    this.enemyBaseY = ARENA.FLOOR_Y - ARENA.ENEMY_HEIGHT / 2;

    this.playerRect = this.add.rectangle(
      this.playerBaseX, this.playerBaseY, ARENA.PLAYER_WIDTH, ARENA.PLAYER_HEIGHT, COLORS.PLAYER_HEX
    );
    this.enemyRect = this.add.rectangle(
      enemyX, this.enemyBaseY, ARENA.ENEMY_WIDTH, ARENA.ENEMY_HEIGHT, COLORS.ENEMY_HEX
    );
    this.enemyStaff = this.add.rectangle(
      enemyX - ARENA.ENEMY_WIDTH / 2, this.enemyBaseY, ARENA.STAFF_LENGTH, ARENA.STAFF_THICKNESS, COLORS.ENEMY_HEX
    );
    this.sparkIndicator = this.add
      .circle(enemyX - ARENA.ENEMY_WIDTH, this.enemyBaseY - 30, 16, COLORS.SPARK_GOLD_HEX)
      .setVisible(false);

    this.postureBar = new PostureBar(this);

    this.leftArrow = this.add
      .text(DISPLAY.SAFE_MARGIN_X + UI.EDGE_ARROW_OFFSET_X, DISPLAY.HEIGHT / 2, '◀ TAP', {
        fontFamily: 'sans-serif', fontSize: UI.EDGE_ARROW_FONT_SIZE, fontStyle: 'bold', color: COLORS.PARRY_GOLD
      })
      .setOrigin(0, 0.5)
      .setVisible(false);

    this.rightArrow = this.add
      .text(DISPLAY.WIDTH - DISPLAY.SAFE_MARGIN_X - UI.EDGE_ARROW_OFFSET_X, DISPLAY.HEIGHT / 2, 'TAP ▶', {
        fontFamily: 'sans-serif', fontSize: UI.EDGE_ARROW_FONT_SIZE, fontStyle: 'bold', color: COLORS.PARRY_GOLD
      })
      .setOrigin(1, 0.5)
      .setVisible(false);

    this.comboText = this.add
      .text(DISPLAY.WIDTH - DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y, 'COMBO: 0', {
        fontFamily: 'sans-serif', fontSize: UI.COMBO_FONT_SIZE, fontStyle: 'bold', color: COLORS.TEXT_WHITE
      })
      .setOrigin(1, 0);

    this.phaseText = this.add
      .text(DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y, 'IDLE', {
        fontFamily: 'sans-serif', fontSize: UI.PHASE_FONT_SIZE, color: COLORS.TEXT_MUTED
      })
      .setOrigin(0, 0);

    this.feedbackText = this.add
      .text(ARENA.CENTER_X, UI.FEEDBACK_Y, '', {
        fontFamily: 'sans-serif', fontSize: UI.FEEDBACK_FONT_SIZE, fontStyle: 'bold', color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.debugInputText = this.add
      .text(DISPLAY.SAFE_MARGIN_X, DISPLAY.HEIGHT - DISPLAY.SAFE_MARGIN_Y, 'INPUT: none', {
        fontFamily: 'sans-serif', fontSize: UI.HINT_FONT_SIZE, color: COLORS.TEXT_MUTED
      })
      .setOrigin(0, 1);

    this.add
      .text(DISPLAY.WIDTH - DISPLAY.SAFE_MARGIN_X, DISPLAY.HEIGHT - DISPLAY.SAFE_MARGIN_Y,
        'HIGH: Swipe Up | LOW: Swipe Down | SPIN: Tap Left/Right', {
          fontFamily: 'sans-serif', fontSize: UI.HINT_FONT_SIZE, color: COLORS.TEXT_MUTED
        })
      .setOrigin(1, 1);

    this.attackSystem = new AttackSystem(this.time.now);
    this.comboSystem = new ComboSystem();
    this.inputSystem = new InputSystem(
      this,
      (action, timestampMs) => this.handlePlayerInput(action, timestampMs),
      () => {
        const atk = this.attackSystem.getState();
        return Boolean(atk && !atk.resolved && (atk.type === 'SPIN_L' || atk.type === 'SPIN_R'));
      }
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.inputSystem.destroy());
  }

  public update(time: number): void {
    if (time < this.finisherUntilMs) {
      this.updateVisuals(time);
      return;
    }

    if (this.finisherUntilMs > 0 && time >= this.finisherUntilMs) {
      this.finisherUntilMs = 0;
      this.comboSystem.resetPosture();
      this.postureBar.setLitCount(0);
    }

    const { missedWindow } = this.attackSystem.update(time);
    if (missedWindow) {
      this.registerHit(time);
    }

    this.updateVisuals(time);
  }

  private handlePlayerInput(action: InputAction, timestampMs: number): void {
    this.debugInputText.setText(`INPUT: ${action}`);
    this.lastGuardAction = action;
    this.playerGuardUntilMs = timestampMs + GAME_CONFIG.ARENA.PLAYER_GUARD_MS;

    if (timestampMs < this.finisherUntilMs) {
      return;
    }

    const attack = this.attackSystem.getState();
    if (!attack || attack.resolved) {
      return;
    }

    const deltaMs = timestampMs - attack.impactTimeMs;
    if (deltaMs < -GAME_CONFIG.TIMING.EARLY_ACCEPT_MS) {
      return;
    }

    this.attackSystem.markResolved();

    const isRightDirection = action === EXPECTED_ACTION[attack.type];
    const isRightTiming = Math.abs(deltaMs) <= GAME_CONFIG.TIMING.PARRY_WINDOW_MS;

    if (isRightDirection && isRightTiming) {
      this.registerParry(timestampMs);
    } else {
      this.registerHit(timestampMs);
    }
  }

  private registerParry(nowMs: number): void {
    const result = this.comboSystem.registerParry();
    this.comboText.setText(`COMBO: ${result.comboCount}`);
    this.postureBar.setLitCount(result.postureOrbs);
    this.playerParryUntilMs = nowMs + GAME_CONFIG.UI.FEEDBACK_DURATION_MS;

    if (result.postureBroken) {
      this.finisherUntilMs = nowMs + GAME_CONFIG.POSTURE.FINISHER_DURATION_MS;
      this.attackSystem.pauseUntil(this.finisherUntilMs);
      this.showFeedback('VETRI ADI!', GAME_CONFIG.COLORS.PARRY_GOLD, nowMs, GAME_CONFIG.POSTURE.FINISHER_DURATION_MS);
    } else {
      this.showFeedback('PARRY!', GAME_CONFIG.COLORS.PARRY_GOLD, nowMs);
    }
  }

  private registerHit(nowMs: number): void {
    this.comboSystem.registerMiss();
    this.comboText.setText('COMBO: 0');
    this.postureBar.setLitCount(0);
    this.playerHitUntilMs = nowMs + GAME_CONFIG.ARENA.PLAYER_HIT_FLASH_MS;
    this.showFeedback('HIT!', GAME_CONFIG.COLORS.HIT_RED, nowMs);
  }

  private showFeedback(
    label: string,
    color: string,
    nowMs: number,
    durationMs: number = GAME_CONFIG.UI.FEEDBACK_DURATION_MS
  ): void {
    this.feedbackText.setText(label).setColor(color).setVisible(true);
    this.feedbackUntilMs = nowMs + durationMs;
  }

  private updateVisuals(nowMs: number): void {
    if (this.feedbackText.visible && nowMs >= this.feedbackUntilMs) {
      this.feedbackText.setVisible(false);
    }

    this.updatePlayerVisual(nowMs);
    this.updateEnemyVisual();
  }

  private updatePlayerVisual(nowMs: number): void {
    const { ARENA, COLORS } = GAME_CONFIG;
    let offsetX = 0;
    let offsetY = 0;

    if (nowMs < this.playerGuardUntilMs || nowMs < this.playerParryUntilMs) {
      if (this.lastGuardAction === 'SWIPE_UP') offsetY = -ARENA.PLAYER_PARRY_LIFT_PX;
      else if (this.lastGuardAction === 'SWIPE_DOWN') offsetY = ARENA.PLAYER_PARRY_DROP_PX;
      else if (this.lastGuardAction === 'TAP_LEFT') offsetX = -ARENA.PLAYER_PARRY_SHIFT_X;
      else if (this.lastGuardAction === 'TAP_RIGHT') offsetX = ARENA.PLAYER_PARRY_SHIFT_X;
    }

    this.playerRect.setPosition(this.playerBaseX + offsetX, this.playerBaseY + offsetY);

    if (nowMs < this.playerParryUntilMs) {
      this.playerRect.setFillStyle(COLORS.SPARK_GOLD_HEX);
    } else if (nowMs < this.playerHitUntilMs) {
      this.playerRect.setFillStyle(COLORS.HIT_RED_HEX);
    } else {
      this.playerRect.setFillStyle(COLORS.PLAYER_HEX);
    }
  }

  private updateEnemyVisual(): void {
    const { ARENA, COLORS } = GAME_CONFIG;
    const attack = this.attackSystem.getState();
    const phase = this.attackSystem.getPhase();
    const activeTelegraph = phase === 'WINDUP' || phase === 'SPARK';

    this.phaseText.setText(attack ? `${attack.type} (${phase})` : 'IDLE');
    this.leftArrow.setVisible(activeTelegraph && attack?.type === 'SPIN_L');
    this.rightArrow.setVisible(activeTelegraph && attack?.type === 'SPIN_R');
    this.sparkIndicator.setVisible(phase === 'SPARK');

    if (!attack || !activeTelegraph) {
      this.enemyRect.setPosition(this.enemyRect.x, this.enemyBaseY).setFillStyle(COLORS.ENEMY_HEX);
      this.enemyStaff.setPosition(this.enemyRect.x - ARENA.ENEMY_WIDTH / 2, this.enemyBaseY).setAngle(0).setFillStyle(COLORS.ENEMY_HEX);
      return;
    }

    if (attack.type === 'HIGH') {
      const y = this.enemyBaseY - ARENA.ENEMY_HIGH_LIFT_PX;
      this.enemyRect.setY(y).setFillStyle(COLORS.ENEMY_HIGH_HEX);
      this.enemyStaff.setY(y - ARENA.ENEMY_HEIGHT / 2).setAngle(0).setFillStyle(COLORS.ENEMY_HIGH_HEX);
      this.sparkIndicator.setY(y - ARENA.ENEMY_HEIGHT / 2);
    } else if (attack.type === 'LOW') {
      const y = this.enemyBaseY + ARENA.ENEMY_LOW_DROP_PX;
      this.enemyRect.setY(y).setFillStyle(COLORS.ENEMY_LOW_HEX);
      this.enemyStaff.setY(y + ARENA.ENEMY_HEIGHT / 2 - 12).setAngle(0).setFillStyle(COLORS.ENEMY_LOW_HEX);
      this.sparkIndicator.setY(y + ARENA.ENEMY_HEIGHT / 2 - 12);
    } else {
      this.enemyRect.setY(this.enemyBaseY).setFillStyle(COLORS.ENEMY_SPIN_HEX);
      this.enemyStaff.setY(this.enemyBaseY).setAngle((this.enemyStaff.angle + 18) % 360).setFillStyle(COLORS.ENEMY_SPIN_HEX);
      this.sparkIndicator.setY(this.enemyBaseY);
    }
  }
}
