import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { FighterPose, FighterSilhouette } from '../entities/FighterSilhouette';
import strings from '../data/strings.json';
import { AttackSystem } from '../systems/AttackSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { ComboSystem } from '../systems/ComboSystem';
import { InputSystem } from '../systems/InputSystem';
import { JudgmentSystem } from '../systems/JudgmentSystem';
import { JuiceSystem } from '../systems/JuiceSystem';
import { SaveSystem } from '../systems/SaveSystem';
import { AttackType, InputAction } from '../types';
import { AmbientEffects } from '../ui/AmbientEffects';
import { ArenaBackground } from '../ui/ArenaBackground';
import { PostureBar } from '../ui/PostureBar';

const EXPECTED_ACTION: Record<AttackType, InputAction> = {
  HIGH: 'SWIPE_UP',
  LOW: 'SWIPE_DOWN',
  SPIN_L: 'TAP_LEFT',
  SPIN_R: 'TAP_RIGHT'
};

const INPUT_LABEL: Record<InputAction, string> = {
  SWIPE_UP: 'UP',
  SWIPE_DOWN: 'DOWN',
  TAP_LEFT: 'LEFT',
  TAP_RIGHT: 'RIGHT'
};

/**
 * Milestone 1: Gray-box parry scene with TAP TO START, single HIGH attack loop,
 * 5-orb posture bar, and live top-left debug overlay.
 */
export class FightScene extends Phaser.Scene {
  private attackSystem!: AttackSystem;
  private audioSystem!: AudioSystem;
  private comboSystem!: ComboSystem;
  private inputSystem!: InputSystem;
  private juiceSystem!: JuiceSystem;
  private ambientEffects!: AmbientEffects;
  private postureBar!: PostureBar;

  private playerFighter!: FighterSilhouette;
  private enemyFighter!: FighterSilhouette;
  private sparkFlash!: Phaser.GameObjects.Arc;
  private leftArrow!: Phaser.GameObjects.Text;
  private rightArrow!: Phaser.GameObjects.Text;

  private feedbackText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private heartsText!: Phaser.GameObjects.Text;
  private enemyHpText!: Phaser.GameObjects.Text;
  private startOverlay!: Phaser.GameObjects.Text;

  // Debug overlay elements
  private debugText!: Phaser.GameObjects.Text;
  private debugToggleBtn!: Phaser.GameObjects.Text;
  private greenDot!: Phaser.GameObjects.Arc;
  private debugVisible = false;
  private greenDotUntilMs = 0;

  private lastEventName = 'none';
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastDx = 0;
  private lastDy = 0;
  private lastDetectedInput = 'none';
  private lastDeltaMs: number | null = null;

  private started = false;
  private calibrationOffsetMs = 0;
  private lastAudioPhase = 'IDLE';
  private playerHearts = 3;
  private enemyHp = 3;
  private maxCombo = 0;
  private fightEnded = false;
  private feedbackUntilMs = 0;
  private playerParryUntilMs = 0;
  private playerGuardUntilMs = 0;
  private playerHitUntilMs = 0;
  private lastGuardAction: InputAction | null = null;

  private playerBaseY = 0;

  constructor() {
    super('FightScene');
  }

  public create(): void {
    const { ARENA, COLORS, DISPLAY, UI } = GAME_CONFIG;
    this.cameras.main.setBackgroundColor(DISPLAY.BACKGROUND_COLOR);

    new ArenaBackground(this);
    this.ambientEffects = new AmbientEffects(this);

    const halfSpacing = ARENA.FIGHTER_SPACING_PX / 2;
    const playerX = ARENA.CENTER_X - halfSpacing;
    const enemyX = ARENA.CENTER_X + halfSpacing;
    this.playerBaseY = ARENA.FLOOR_Y - ARENA.PLAYER_HEIGHT / 2;

    this.playerFighter = new FighterSilhouette(this, playerX, ARENA.FLOOR_Y, 1);
    this.enemyFighter = new FighterSilhouette(this, enemyX, ARENA.FLOOR_Y, -1);

    // Bright gold spark cue at enemy staff tip
    this.sparkFlash = this.add
      .circle(enemyX - 50, ARENA.FLOOR_Y - 120, 18, COLORS.SPARK_GOLD_HEX)
      .setDepth(5)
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
      .text(DISPLAY.WIDTH - DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y + 36, 'COMBO: 0', {
        fontFamily: 'sans-serif', fontSize: UI.COMBO_FONT_SIZE, fontStyle: 'bold', color: COLORS.TEXT_WHITE
      })
      .setOrigin(1, 0);

    this.enemyHpText = this.add
      .text(DISPLAY.WIDTH - DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y, 'MAANAVAN: ■■■', {
        fontFamily: 'sans-serif', fontSize: '20px', fontStyle: 'bold', color: COLORS.TEXT_WHITE
      })
      .setOrigin(1, 0);

    this.heartsText = this.add
      .text(DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y + 110, 'HEARTS: ♥♥♥', {
        fontFamily: 'sans-serif', fontSize: '20px', fontStyle: 'bold', color: COLORS.PARRY_GOLD
      })
      .setOrigin(0, 0);

    this.feedbackText = this.add
      .text(ARENA.CENTER_X, UI.FEEDBACK_Y, '', {
        fontFamily: 'sans-serif', fontSize: UI.FEEDBACK_FONT_SIZE, fontStyle: 'bold', color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.startOverlay = this.add
      .text(ARENA.CENTER_X, ARENA.CENTER_X / 2, 'TAP TO START\n(Swipe UP on gold flash)', {
        fontFamily: 'sans-serif', fontSize: '36px', fontStyle: 'bold', color: COLORS.PARRY_GOLD, align: 'center'
      })
      .setOrigin(0.5);

    // Top-left debug overlay + toggle button
    this.started = false;
    this.fightEnded = false;
    this.playerHearts = 3;
    this.enemyHp = 3;
    this.maxCombo = 0;
    this.calibrationOffsetMs = SaveSystem.load().calibrationOffsetMs;

    this.debugToggleBtn = this.add
      .text(DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y, '[DBG: OFF] (D)', {
        fontFamily: 'monospace', fontSize: '14px', color: COLORS.TEXT_WHITE, backgroundColor: '#2A263D', padding: { x: 6, y: 4 }
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.toggleDebug());

    this.add
      .text(DISPLAY.SAFE_MARGIN_X + 122, DISPLAY.SAFE_MARGIN_Y, `[CAL: ${this.calibrationOffsetMs}ms]`, {
        fontFamily: 'monospace', fontSize: '14px', color: COLORS.PARRY_GOLD, backgroundColor: '#2A263D', padding: { x: 6, y: 4 }
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('CalibrationScene'));

    this.debugText = this.add.text(DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y + 28, '', {
      fontFamily: 'monospace', fontSize: '13px', color: '#8BE9FD', backgroundColor: '#0A0A0F99', padding: { x: 6, y: 4 }
    }).setVisible(false);

    this.greenDot = this.add.circle(DISPLAY.SAFE_MARGIN_X - 18, DISPLAY.SAFE_MARGIN_Y + 12, 7, 0x00ff66).setVisible(false);

    this.scene.scene.input.keyboard?.on('keydown-D', () => this.toggleDebug());

    this.attackSystem = new AttackSystem(this.time.now);
    this.audioSystem = new AudioSystem();
    this.comboSystem = new ComboSystem();
    this.juiceSystem = new JuiceSystem(this);
    this.inputSystem = new InputSystem(
      this,
      (action, timestampMs) => this.handlePlayerInput(action, timestampMs),
      (ev, x, y, dx, dy) => this.handlePointerDebug(ev, x, y, dx, dy)
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.inputSystem.destroy());
  }

  private toggleDebug(): void {
    this.debugVisible = !this.debugVisible;
    this.debugText.setVisible(this.debugVisible);
    this.debugToggleBtn.setText(this.debugVisible ? '[DBG: ON] (D)' : '[DBG: OFF] (D)');
  }

  private handlePointerDebug(ev: string, x: number, y: number, dx: number, dy: number): void {
    this.lastEventName = ev;
    this.lastPointerX = Math.round(x);
    this.lastPointerY = Math.round(y);
    this.lastDx = Math.round(dx);
    this.lastDy = Math.round(dy);
    this.greenDotUntilMs = this.time.now + GAME_CONFIG.UI.DEBUG_GREEN_DOT_MS;
  }

  public update(time: number, delta: number): void {
    if (this.juiceSystem.update()) {
      return;
    }

    const phase = this.attackSystem.getPhase();
    const isAttacking = phase === 'WINDUP' || phase === 'SPARK' || phase === 'IMPACT';
    this.ambientEffects.update(delta, isAttacking);

    if (this.started) {
      const { missedWindow } = this.attackSystem.update(time);
      const phase = this.attackSystem.getPhase();
      if (phase !== this.lastAudioPhase) {
        this.lastAudioPhase = phase;
        if (phase === 'WINDUP') this.audioSystem.playWindupWhoosh();
        else if (phase === 'SPARK') this.audioSystem.playSparkClang();
      }
      if (missedWindow) {
        this.lastDeltaMs = null;
        this.registerHit(time);
      }
    }

    this.updateVisuals(time);
    this.updateDebugOverlay(time);
  }

  private handlePlayerInput(action: InputAction, timestampMs: number): void {
    this.lastDetectedInput = INPUT_LABEL[action];
    this.lastGuardAction = action;
    this.playerGuardUntilMs = timestampMs + GAME_CONFIG.ARENA.PLAYER_PARRY_MOVE_MS;

    if (!this.started) {
      this.started = true;
      this.audioSystem.unlock();
      this.startOverlay.setVisible(false);
      this.attackSystem = new AttackSystem(timestampMs);
      return;
    }

    const attack = this.attackSystem.getState();
    if (!attack || attack.resolved) {
      return;
    }

    const deltaMs = timestampMs - this.calibrationOffsetMs - attack.impactTimeMs;
    if (deltaMs < -GAME_CONFIG.TIMING.EARLY_ACCEPT_MS) {
      return;
    }

    this.attackSystem.resolveAttack(timestampMs);

    const isRightDirection = action === EXPECTED_ACTION[attack.type];
    const judgment = JudgmentSystem.evaluate(
      timestampMs,
      attack.impactTimeMs,
      this.calibrationOffsetMs,
      isRightDirection
    );
    this.lastDeltaMs = Math.round(judgment.deltaMs);

    if (judgment.isParry) {
      const tier = judgment.result === 'PERFECT' || judgment.result === 'GREAT' ? judgment.result : 'GOOD';
      this.registerParry(timestampMs, judgment.label, tier);
    } else {
      this.registerHit(timestampMs, judgment.label);
    }
  }

  private registerParry(
    nowMs: number,
    label = 'PARRY!',
    tier: 'PERFECT' | 'GREAT' | 'GOOD' = 'GOOD'
  ): void {
    const result = this.comboSystem.registerParry();
    this.maxCombo = Math.max(this.maxCombo, result.comboCount);
    this.comboText.setText(`COMBO: ${result.comboCount}`);
    this.postureBar.setLitCount(result.postureOrbs);
    this.playerParryUntilMs = nowMs + GAME_CONFIG.ARENA.PLAYER_PARRY_MOVE_MS;

    const contactX = GAME_CONFIG.ARENA.CENTER_X;
    const contactY = GAME_CONFIG.ARENA.FLOOR_Y - 108;

    if (result.postureBroken) {
      this.comboSystem.resetPosture();
      this.postureBar.setLitCount(0);
      this.enemyHp = Math.max(0, this.enemyHp - 1);
      this.enemyHpText.setText(`MAANAVAN: ${'■'.repeat(this.enemyHp)}${'□'.repeat(3 - this.enemyHp)}`);
      this.audioSystem.playFinisherBoom();
      this.juiceSystem.triggerFinisher(contactX, contactY);
      this.showFeedback(strings.en.finisher, GAME_CONFIG.COLORS.PARRY_GOLD, nowMs);

      if (this.enemyHp <= 0 && !this.fightEnded) {
        this.fightEnded = true;
        this.time.delayedCall(900, () => {
          this.scene.start('ResultScene', {
            won: true,
            heartsLeft: this.playerHearts,
            maxCombo: this.maxCombo
          });
        });
      }
    } else {
      this.audioSystem.playParryClang(tier);
      this.juiceSystem.triggerParry(tier === 'PERFECT', contactX, contactY, this.comboText, result.comboCount);
      this.showFeedback(label, GAME_CONFIG.COLORS.PARRY_GOLD, nowMs);
    }
  }

  private registerHit(nowMs: number, label: string = strings.en.miss): void {
    this.comboSystem.registerMiss();
    this.comboText.setText('COMBO: 0');
    this.postureBar.setLitCount(0);
    this.playerHearts = Math.max(0, this.playerHearts - 1);
    this.heartsText.setText(`HEARTS: ${'♥'.repeat(this.playerHearts)}${'♡'.repeat(3 - this.playerHearts)}`);
    this.playerHitUntilMs = nowMs + GAME_CONFIG.ARENA.PLAYER_HIT_FLASH_MS;
    this.audioSystem.playHitThud();
    this.juiceSystem.triggerHit();
    this.showFeedback(label, GAME_CONFIG.COLORS.HIT_RED, nowMs);

    if (this.playerHearts <= 0 && !this.fightEnded) {
      this.fightEnded = true;
      this.time.delayedCall(700, () => {
        this.scene.start('ResultScene', {
          won: false,
          heartsLeft: 0,
          maxCombo: this.maxCombo
        });
      });
    }
  }

  private showFeedback(label: string, color: string, nowMs: number): void {
    this.feedbackText.setText(label).setColor(color).setVisible(true);
    this.feedbackUntilMs = nowMs + GAME_CONFIG.ATTACK.RESULT_DISPLAY_MS;
  }

  private updateVisuals(nowMs: number): void {
    const { ARENA, COLORS } = GAME_CONFIG;

    if (this.feedbackText.visible && nowMs >= this.feedbackUntilMs) {
      this.feedbackText.setVisible(false);
    }

    // Player silhouette: grounded staff parry poses (no jumping)
    let pose: FighterPose = 'idle';

    if (nowMs < this.playerParryUntilMs || nowMs < this.playerGuardUntilMs) {
      if (this.lastGuardAction === 'SWIPE_UP') pose = 'parry_high';
      else if (this.lastGuardAction === 'SWIPE_DOWN') pose = 'parry_low';
      else if (this.lastGuardAction === 'TAP_LEFT' || this.lastGuardAction === 'TAP_RIGHT') pose = 'parry_spin';
    }

    let tintHex = 0x0a0a0f;
    if (nowMs < this.playerHitUntilMs) {
      tintHex = COLORS.HIT_RED_HEX;
      pose = 'hit';
    }

    this.playerFighter.setPose(pose, tintHex);

    // Enemy silhouette: windup telegraphs & center staff clash on parry
    const attack = this.attackSystem.getState();
    const phase = this.attackSystem.getPhase();
    const activeTelegraph = phase === 'WINDUP' || phase === 'SPARK' || phase === 'IMPACT';

    this.leftArrow.setVisible(activeTelegraph && attack?.type === 'SPIN_L');
    this.rightArrow.setVisible(activeTelegraph && attack?.type === 'SPIN_R');

    if (nowMs < this.playerParryUntilMs) {
      this.enemyFighter.setPose('clash');
      this.sparkFlash.setVisible(false);
    } else if (!attack || !activeTelegraph) {
      this.enemyFighter.setPose('idle');
      this.sparkFlash.setVisible(false);
    } else if (attack.type === 'HIGH') {
      this.enemyFighter.setPose('windup_high');
      const tip = this.enemyFighter.getStaffTipWorld();
      this.sparkFlash.setPosition(tip.x, tip.y).setVisible(phase === 'SPARK');
    } else if (attack.type === 'LOW') {
      this.enemyFighter.setPose('windup_low');
      const tip = this.enemyFighter.getStaffTipWorld();
      this.sparkFlash.setPosition(tip.x, tip.y).setVisible(phase === 'SPARK');
    } else {
      this.enemyFighter.setPose('windup_spin');
      const tip = this.enemyFighter.getStaffTipWorld();
      this.sparkFlash.setPosition(tip.x, tip.y).setVisible(phase === 'SPARK');
    }
  }

  private updateDebugOverlay(nowMs: number): void {
    this.greenDot.setVisible(nowMs < this.greenDotUntilMs);

    if (!this.debugVisible) {
      return;
    }

    const attack = this.attackSystem.getState();
    const phase = this.started ? this.attackSystem.getPhase() : 'WAITING_START';
    const timeToImpact = attack ? `${Math.round(attack.impactTimeMs - nowMs)} ms` : '-';
    const deltaStr = this.lastDeltaMs !== null ? `${this.lastDeltaMs} ms` : '-';

    this.debugText.setText([
      `ev: ${this.lastEventName} (${this.lastPointerX}, ${this.lastPointerY})`,
      `dx/dy: ${this.lastDx}, ${this.lastDy} | input: ${this.lastDetectedInput}`,
      `phase: ${phase} | toImpact: ${timeToImpact}`,
      `lastDelta: ${deltaStr}`
    ]);
  }
}
