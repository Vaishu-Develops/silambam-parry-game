import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';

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

/**
 * Human Silambam martial-artist silhouette wearing traditional veshti/dhoti,
 * grounded on the wet temple floor with a flipped reflection and long staff.
 * Facing: 1 = facing right (player), -1 = facing left (enemy).
 */
export class FighterSilhouette {
  private container: Phaser.GameObjects.Container;
  private bodyGfx: Phaser.GameObjects.Graphics;
  private reflectionGfx: Phaser.GameObjects.Graphics;
  private staff: Phaser.GameObjects.Rectangle;
  private spinBlur: Phaser.GameObjects.Arc;

  private baseX: number;
  private baseY: number;
  private facing: 1 | -1;
  private currentTint = 0x0a0a0f;
  private lastPose: FighterPose = 'idle';

  constructor(scene: Phaser.Scene, x: number, floorY: number, facing: 1 | -1) {
    this.baseX = x;
    this.baseY = floorY;
    this.facing = facing;

    this.container = scene.add.container(x, floorY).setDepth(2);

    // Wet-floor reflection below feet
    this.reflectionGfx = scene.add.graphics();
    this.reflectionGfx.setScale(1, -0.45).setAlpha(0.22);

    // Human silhouette body + veshti
    this.bodyGfx = scene.add.graphics();

  // Long Silambam bamboo staff (kambu)
  this.staff = scene.add
    .rectangle(36 * facing, -108, GAME_CONFIG.ARENA.STAFF_LENGTH, GAME_CONFIG.ARENA.STAFF_THICKNESS, 0x0a0a0f)
    .setOrigin(0.35, 0.5);

  // Faint spin motion blur ring (only visible during spin)
  this.spinBlur = scene.add
    .arc(28 * facing, -104, 72, 0, 300, false)
    .setStrokeStyle(4, 0xf4ede4, 0.28)
    .setFillStyle(0, 0)
    .setVisible(false);

  this.container.add([this.reflectionGfx, this.bodyGfx, this.spinBlur, this.staff]);
  this.drawHumanBody(0x0a0a0f, false);
}

  public getStaffTipWorld(): { x: number; y: number } {
    const rad = Phaser.Math.DegToRad(this.staff.angle);
    const tipDist = GAME_CONFIG.ARENA.STAFF_LENGTH * 0.65;
    return {
      x: this.container.x + this.staff.x + Math.cos(rad) * tipDist * this.facing,
      y: this.container.y + this.staff.y + Math.sin(rad) * tipDist * this.facing
    };
  }

    public setPose(pose: FighterPose, tintHex = 0x0a0a0f): void {
      const f = this.facing;
      const isCrouch = pose === 'windup_low' || pose === 'parry_low';

        if (tintHex !== this.currentTint || isCrouch !== (this.lastPose === 'windup_low' || this.lastPose === 'parry_low')) {
          this.currentTint = tintHex;
          this.drawHumanBody(tintHex, isCrouch);
        }
        this.lastPose = pose;
        this.staff.setFillStyle(tintHex);
        this.spinBlur.setVisible(pose === 'windup_spin');

        // Feet stay planted on FLOOR_Y; only upper stance/lunge & staff angle move
        if (pose === 'windup_high') {
          this.container.setPosition(this.baseX - 8 * f, this.baseY);
          this.staff.setPosition(10 * f, -148).setAngle(-58 * f);
        } else if (pose === 'windup_low') {
          this.container.setPosition(this.baseX - 10 * f, this.baseY);
          this.staff.setPosition(-6 * f, -66).setAngle(22 * f);
        } else if (pose === 'windup_spin') {
          this.container.setPosition(this.baseX, this.baseY);
          this.staff.setPosition(28 * f, -104).setAngle((this.staff.angle + 22) % 360);
          this.spinBlur.setAngle((this.spinBlur.angle + 18) % 360);
        } else if (pose === 'parry_high') {
          // Thrust staff up & forward to cross enemy's high strike at center
          this.container.setPosition(this.baseX + 18 * f, this.baseY);
          this.staff.setPosition(44 * f, -118).setAngle(-28 * f);
        } else if (pose === 'parry_low') {
          // Sweep staff forward & low to block sweep at center
          this.container.setPosition(this.baseX + 18 * f, this.baseY);
          this.staff.setPosition(42 * f, -74).setAngle(24 * f);
        } else if (pose === 'parry_spin') {
          // Plant and block across the center
          this.container.setPosition(this.baseX + 14 * f, this.baseY);
          this.staff.setPosition(48 * f, -104).setAngle(-76 * f);
        } else if (pose === 'clash') {
          // Enemy staff lunges forward to touch player's staff at center
          this.container.setPosition(this.baseX + 22 * f, this.baseY);
          this.staff.setPosition(48 * f, -104).setAngle(14 * f);
        } else if (pose === 'hit') {
          this.container.setPosition(this.baseX - 18 * f, this.baseY);
          this.staff.setPosition(6 * f, -90).setAngle(52 * f);
        } else {
          // Grounded ready Silambam stance
          this.container.setPosition(this.baseX, this.baseY);
          this.staff.setPosition(34 * f, -106).setAngle(-22 * f);
        }
      }

  private drawHumanBody(color: number, crouched: boolean): void {
      const f = this.facing;
      const drop = crouched ? 18 : 0;

      for (const g of [this.bodyGfx, this.reflectionGfx]) {
        g.clear();
        g.fillStyle(color, 1);

        // Back leg (extended wide)
        g.fillPoints(
          [
            { x: -16 * f, y: -68 + drop },
            { x: -4 * f, y: -68 + drop },
            { x: -46 * f, y: 0 },
            { x: -58 * f, y: 0 }
          ],
          true
        );

        // Front leg (bent knee lunge)
        g.fillPoints(
          [
            { x: 6 * f, y: -68 + drop },
            { x: 22 * f, y: -68 + drop },
            { x: 48 * f, y: -34 + drop * 0.4 },
            { x: 38 * f, y: 0 },
            { x: 24 * f, y: 0 },
            { x: 30 * f, y: -32 + drop * 0.4 }
          ],
          true
        );

        // Traditional Tamil veshti / dhoti wrap with flowing folds
        g.fillPoints(
          [
            { x: -20 * f, y: -84 + drop },
            { x: 22 * f, y: -84 + drop },
            { x: 38 * f, y: -32 + drop * 0.5 },
            { x: 6 * f, y: -26 + drop * 0.5 },
            { x: -12 * f, y: -42 + drop * 0.5 },
            { x: -34 * f, y: -28 + drop * 0.5 }
          ],
          true
        );

        // Muscular torso & waist
        g.fillPoints(
          [
            { x: -16 * f, y: -82 + drop },
            { x: 18 * f, y: -82 + drop },
            { x: 24 * f, y: -134 + drop },
            { x: -18 * f, y: -134 + drop }
          ],
          true
        );

        // Front & back arms gripping the staff
        g.fillPoints(
          [
            { x: 14 * f, y: -130 + drop },
            { x: 24 * f, y: -124 + drop },
            { x: 42 * f, y: -102 + drop },
            { x: 32 * f, y: -96 + drop }
          ],
          true
        );
        g.fillPoints(
          [
            { x: -14 * f, y: -128 + drop },
            { x: -4 * f, y: -124 + drop },
            { x: 14 * f, y: -108 + drop },
            { x: 4 * f, y: -102 + drop }
          ],
          true
        );

        // Head + traditional hair/kudumi profile
        g.fillCircle(4 * f, -152 + drop, 15);
        g.fillCircle(-8 * f, -154 + drop, 7);
      }
    }
  }
