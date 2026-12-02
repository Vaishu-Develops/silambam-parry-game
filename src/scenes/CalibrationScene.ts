import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { SaveSystem } from '../systems/SaveSystem';

/**
 * Measures audio/touch delay by having the player tap 10 times to a steady beat.
 * Drops the 2 worst taps, averages the rest, clamps to [-150, +250] ms, and saves.
 */
export class CalibrationScene extends Phaser.Scene {
  private pulseCircle!: Phaser.GameObjects.Arc;
  private statusText!: Phaser.GameObjects.Text;
  private countText!: Phaser.GameObjects.Text;

  private audioCtx: AudioContext | null = null;
  private startBeatMs = 0;
  private lastBeatIndex = -1;
  private tapDiffs: number[] = [];
  private finished = false;

  constructor() {
    super('CalibrationScene');
  }

  public create(): void {
    const { ARENA, CALIBRATION, COLORS, DISPLAY } = GAME_CONFIG;
    this.cameras.main.setBackgroundColor(DISPLAY.BACKGROUND_COLOR);

    this.tapDiffs = [];
    this.finished = false;
    this.startBeatMs = this.time.now + CALIBRATION.BEAT_INTERVAL_MS;
    this.lastBeatIndex = -1;

    this.add
      .text(ARENA.CENTER_X, 150, 'Tap with the drum.', {
        fontFamily: 'sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: COLORS.TEXT_WHITE
      })
      .setOrigin(0.5);

    this.pulseCircle = this.add.circle(ARENA.CENTER_X, 340, 48, COLORS.SPARK_GOLD_HEX, 0.35);

    this.countText = this.add
      .text(ARENA.CENTER_X, 460, `0 / ${CALIBRATION.TOTAL_TAPS}`, {
        fontFamily: 'sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: COLORS.PARRY_GOLD
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(ARENA.CENTER_X, 530, 'Tap anywhere on the screen in rhythm', {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        color: COLORS.TEXT_MUTED
      })
      .setOrigin(0.5);

    // Skip button in top-right safe area
    const skipBtn = this.add
      .text(DISPLAY.WIDTH - DISPLAY.SAFE_MARGIN_X, DISPLAY.SAFE_MARGIN_Y, 'SKIP →', {
        fontFamily: 'sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: COLORS.TEXT_MUTED,
        backgroundColor: '#2A263D',
        padding: { x: 12, y: 6 }
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });

    skipBtn.on('pointerdown', (
      _pointer: Phaser.Input.Pointer,
      _lx: number,
      _ly: number,
      event: Phaser.Types.Input.EventData
    ) => {
      event.stopPropagation();
      this.scene.start('FightScene');
    });

    this.input.on('pointerdown', this.handleTap, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', this.handleTap, this);
    });
  }

  public update(time: number): void {
    if (this.finished || time < this.startBeatMs) {
      return;
    }

    const interval = GAME_CONFIG.CALIBRATION.BEAT_INTERVAL_MS;
    const beatIndex = Math.floor((time - this.startBeatMs) / interval);

    if (beatIndex > this.lastBeatIndex) {
      this.lastBeatIndex = beatIndex;
      this.triggerBeatPulse();
    }
  }

  private triggerBeatPulse(): void {
    this.pulseCircle.setScale(1.45).setAlpha(1);
    this.tweens.add({
      targets: this.pulseCircle,
      scale: 1,
      alpha: 0.35,
      duration: GAME_CONFIG.CALIBRATION.BEAT_INTERVAL_MS * 0.65,
      ease: 'Quad.easeOut'
    });
    this.playDrumBeep();
  }

  private playDrumBeep(): void {
    try {
      if (!this.audioCtx) {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, this.audioCtx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.11);
    } catch {
      // Ignore if Web Audio is blocked
    }
  }

  private handleTap(): void {
    if (this.finished) {
      return;
    }

    const { BEAT_INTERVAL_MS, TOTAL_TAPS } = GAME_CONFIG.CALIBRATION;
    const now = this.time.now;
    const beatFloat = (now - this.startBeatMs) / BEAT_INTERVAL_MS;
    const nearestBeatMs = this.startBeatMs + Math.round(beatFloat) * BEAT_INTERVAL_MS;
    const diffMs = now - nearestBeatMs;

    this.tapDiffs.push(diffMs);
    this.countText.setText(`${this.tapDiffs.length} / ${TOTAL_TAPS}`);

    if (this.tapDiffs.length >= TOTAL_TAPS) {
      this.finishCalibration();
    }
  }

  private finishCalibration(): void {
    this.finished = true;
    const { DROP_WORST_COUNT, MIN_OFFSET_MS, MAX_OFFSET_MS, DONE_PAUSE_MS } =
      GAME_CONFIG.CALIBRATION;

    // Drop the 2 worst taps (largest absolute error)
    const sorted = [...this.tapDiffs].sort((a, b) => Math.abs(b) - Math.abs(a));
    const kept = sorted.slice(DROP_WORST_COUNT);
    const avg = kept.reduce((sum, v) => sum + v, 0) / kept.length;
    const clamped = Math.round(Phaser.Math.Clamp(avg, MIN_OFFSET_MS, MAX_OFFSET_MS));

    SaveSystem.setCalibrationOffset(clamped);
    this.statusText.setText(`Calibrated. Sari! (Offset: ${clamped} ms)`).setColor(GAME_CONFIG.COLORS.PARRY_GOLD);

    this.time.delayedCall(DONE_PAUSE_MS, () => {
      this.scene.start('FightScene');
    });
  }
}

