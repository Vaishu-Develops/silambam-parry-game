import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

const SPARK_TEXTURE_KEY = 'gold_spark_px';

/**
 * Manages game-feel ("juice"): hit-stop, screen shake, gold spark particles,
 * red hit flash, slow-motion finisher, combo pop, and haptics.
 */
export class JuiceSystem {
  private scene: Phaser.Scene;
  private emitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private redFlashOverlay: Phaser.GameObjects.Rectangle;

  private hitStopUntilRealMs = 0;
  private slowMoUntilRealMs = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    if (!scene.textures.exists(SPARK_TEXTURE_KEY)) {
      const gfx = scene.add.graphics();
      gfx.fillStyle(GAME_CONFIG.COLORS.SPARK_GOLD_HEX, 1);
      gfx.fillRect(0, 0, 6, 6);
      gfx.generateTexture(SPARK_TEXTURE_KEY, 6, 6);
      gfx.destroy();
    }

    this.emitter = scene.add.particles(0, 0, SPARK_TEXTURE_KEY, {
      speed: { min: 140, max: 360 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.2, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: GAME_CONFIG.JUICE.SPARK_LIFESPAN_MS,
      emitting: false
    });

    const { WIDTH, HEIGHT } = GAME_CONFIG.DISPLAY;
    this.redFlashOverlay = scene.add
      .rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, GAME_CONFIG.COLORS.HIT_RED_HEX, 0)
      .setDepth(50);
  }

  /**
   * Updates real-time hit-stop and slow-motion timers.
   * Returns true while hit-stop is freezing gameplay.
   */
  public update(): boolean {
    const realNow = performance.now();

    if (this.slowMoUntilRealMs > 0 && realNow >= this.slowMoUntilRealMs) {
      this.slowMoUntilRealMs = 0;
      this.scene.time.timeScale = 1;
      this.scene.tweens.timeScale = 1;
    }

    return realNow < this.hitStopUntilRealMs;
  }

  public triggerParry(
    isPerfect: boolean,
    contactX: number,
    contactY: number,
    comboText: Phaser.GameObjects.Text,
    comboCount: number
  ): void {
    const { JUICE } = GAME_CONFIG;

    this.hitStopUntilRealMs =
      performance.now() + (isPerfect ? JUICE.HITSTOP_PERFECT_MS : JUICE.HITSTOP_PARRY_MS);

    this.scene.cameras.main.shake(
      isPerfect ? JUICE.SHAKE_MED_MS : JUICE.SHAKE_SMALL_MS,
      isPerfect ? JUICE.SHAKE_MED_INTENSITY : JUICE.SHAKE_SMALL_INTENSITY
    );

    this.emitter.explode(JUICE.SPARK_COUNT, contactX, contactY);

    if (comboCount === 3 || comboCount === 5) {
      this.scene.tweens.add({
        targets: comboText,
        scale: JUICE.COMBO_POP_SCALE,
        duration: JUICE.COMBO_POP_MS / 2,
        yoyo: true,
        ease: 'Quad.easeOut'
      });
    }

    this.vibrate(JUICE.HAPTIC_PARRY_MS);
  }

  public triggerHit(): void {
    const { JUICE } = GAME_CONFIG;

    this.scene.cameras.main.shake(JUICE.SHAKE_SMALL_MS, JUICE.SHAKE_SMALL_INTENSITY);

    this.redFlashOverlay.setAlpha(0.35);
    this.scene.tweens.add({
      targets: this.redFlashOverlay,
      alpha: 0,
      duration: JUICE.RED_FLASH_MS,
      ease: 'Quad.easeOut'
    });

    this.vibrate(JUICE.HAPTIC_HIT_MS);
  }

  public triggerFinisher(contactX: number, contactY: number): void {
    const { JUICE } = GAME_CONFIG;
    const realNow = performance.now();

    this.hitStopUntilRealMs = realNow + JUICE.HITSTOP_FINISHER_MS;
    this.slowMoUntilRealMs = realNow + JUICE.FINISHER_SLOWMO_MS;

    this.scene.time.timeScale = JUICE.FINISHER_TIMESCALE;
    this.scene.tweens.timeScale = JUICE.FINISHER_TIMESCALE;

    this.scene.cameras.main.shake(JUICE.SHAKE_LARGE_MS, JUICE.SHAKE_LARGE_INTENSITY);
    this.emitter.explode(JUICE.SPARK_COUNT, contactX, contactY);
    this.vibrate(JUICE.HAPTIC_FINISHER_MS);
  }

  private vibrate(ms: number): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  }
}

