import Phaser from 'phaser';

export type FighterPose =
  | 'idle'
  | 'windup_high'
  | 'windup_low'
  | 'windup_spin'
  | 'parry_high'
  | 'parry_low'
  | 'parry_spin'
  | 'clash'
  | 'hit';

const IDLE_SCALE = 0.72;
const SHEET_SCALE = 0.94;

/**
 * Renders an animated Silambam fighter sprite with a wet-floor reflection.
 * Facing: 1 = facing right (player), -1 = facing left (enemy).
 */
export class FighterSilhouette {
  private sprite: Phaser.GameObjects.Sprite;
  private reflection: Phaser.GameObjects.Sprite;
  private baseX: number;
  private baseY: number;
  private facing: 1 | -1;
  private currentPose: FighterPose = 'idle';

  constructor(scene: Phaser.Scene, x: number, floorY: number, facing: 1 | -1) {
    this.baseX = x;
    this.baseY = floorY;
    this.facing = facing;

    const idleKey = facing === 1 ? 'player_idle' : 'enemy_idle';

    this.reflection = scene.add
      .sprite(x, floorY - 6, idleKey)
      .setOrigin(0.5, 0.92)
      .setScale(IDLE_SCALE, -IDLE_SCALE * 0.35)
      .setFlipX(facing === -1)
      .setTint(0x0a0a0f)
      .setAlpha(0.24)
      .setDepth(1);

    this.sprite = scene.add
      .sprite(x, floorY, idleKey)
      .setOrigin(0.5, 0.92)
      .setScale(IDLE_SCALE)
      .setFlipX(facing === -1)
      .setDepth(2);
  }

  public getStaffTipWorld(): { x: number; y: number } {
    return {
      x: this.sprite.x + 115 * this.facing,
      y: this.sprite.y - 170
    };
  }

  public setPose(pose: FighterPose, tintHex?: number): void {
    if (pose !== this.currentPose) {
      this.currentPose = pose;
      this.applyPoseAnimation(pose);
    }

    const lungeX = pose === 'clash' || pose.startsWith('parry_') ? 26 * this.facing : 0;
    const recoilX = pose === 'hit' ? -18 * this.facing : 0;
    const x = this.baseX + lungeX + recoilX;

    this.sprite.setPosition(x, this.baseY);
    this.reflection.setPosition(x, this.baseY - 6);

    if (tintHex && tintHex !== 0x0a0a0f) {
      this.sprite.setTint(tintHex);
    } else {
      this.sprite.clearTint();
    }
  }

  private applyPoseAnimation(pose: FighterPose): void {
    if (pose === 'idle') {
      const idleKey = this.facing === 1 ? 'player_idle' : 'enemy_idle';
      this.sprite.anims.stop();
      this.reflection.anims.stop();
      this.sprite.setTexture(idleKey).setScale(IDLE_SCALE);
      this.reflection.setTexture(idleKey).setScale(IDLE_SCALE, -IDLE_SCALE * 0.35);
      return;
    }

    this.sprite.setScale(SHEET_SCALE);
    this.reflection.setScale(SHEET_SCALE, -SHEET_SCALE * 0.35);

    if (this.facing === 1) {
      if (pose === 'parry_high') {
        this.setStaticSheetFrame('player_parry', 1);
      } else if (pose === 'parry_low') {
        this.setStaticSheetFrame('player_parry', 2);
      } else if (pose === 'parry_spin') {
        this.setStaticSheetFrame('player_parry', 3);
      } else if (pose === 'hit') {
        this.playSheetAnim('player_hit_anim');
      } else {
        this.playSheetAnim('player_finisher_anim');
      }
    } else {
      if (pose === 'windup_high') {
        this.playSheetAnim('enemy_windup_high_anim');
      } else if (pose === 'windup_low') {
        this.playSheetAnim('enemy_windup_low_anim');
      } else if (pose === 'windup_spin') {
        this.playSheetAnim('enemy_windup_spin_anim');
      } else if (pose === 'clash') {
        this.playSheetAnim('enemy_attack_high_anim');
      } else if (pose === 'hit') {
        this.playSheetAnim('enemy_hit_anim');
      }
    }
  }

  private setStaticSheetFrame(key: string, frame: number): void {
    this.sprite.anims.stop();
    this.reflection.anims.stop();
    this.sprite.setTexture(key, frame);
    this.reflection.setTexture(key, frame);
  }

  private playSheetAnim(animKey: string): void {
    this.sprite.play(animKey);
    this.reflection.play(animKey);
  }
}
