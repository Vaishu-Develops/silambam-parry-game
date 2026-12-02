import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { InputAction } from '../types';

export type InputCallback = (action: InputAction, timestampMs: number) => void;

/**
 * Detects vertical swipes (on pointermove) and left/right taps (on pointerdown
 * during spin attacks, or on pointerup if the touch did not swipe).
 * Also supports arrow/WASD keys for desktop testing.
 */
export class InputSystem {
  private scene: Phaser.Scene;
  private onInput: InputCallback;
  private shouldTapOnDown: () => boolean;

  private isTracking = false;
  private startX = 0;
  private startY = 0;
  private activePointerId: number | null = null;

  constructor(
    scene: Phaser.Scene,
    onInput: InputCallback,
    shouldTapOnDown: () => boolean
  ) {
    this.scene = scene;
    this.onInput = onInput;
    this.shouldTapOnDown = shouldTapOnDown;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.scene.input.on('pointerdown', this.handlePointerDown, this);
    this.scene.input.on('pointermove', this.handlePointerMove, this);
    this.scene.input.on('pointerup', this.handlePointerUp, this);
    this.scene.input.on('pointercancel', this.handlePointerCancel, this);
    this.scene.input.keyboard?.on('keydown', this.handleKeyDown, this);
  }

  public destroy(): void {
    this.scene.input.off('pointerdown', this.handlePointerDown, this);
    this.scene.input.off('pointermove', this.handlePointerMove, this);
    this.scene.input.off('pointerup', this.handlePointerUp, this);
    this.scene.input.off('pointercancel', this.handlePointerCancel, this);
    this.scene.input.keyboard?.off('keydown', this.handleKeyDown, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.shouldTapOnDown()) {
      this.isTracking = false;
      this.activePointerId = null;
      this.emitTap(pointer.x);
      return;
    }

    this.isTracking = true;
    this.activePointerId = pointer.id;
    this.startX = pointer.x;
    this.startY = pointer.y;
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.isTracking || pointer.id !== this.activePointerId) {
      return;
    }

    this.checkSwipe(pointer);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.activePointerId || !this.isTracking) {
      return;
    }

    const swiped = this.checkSwipe(pointer);
    this.isTracking = false;
    this.activePointerId = null;

    if (!swiped) {
      this.emitTap(pointer.x);
    }
  }

  private handlePointerCancel(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.activePointerId) {
      this.isTracking = false;
      this.activePointerId = null;
    }
  }

  private checkSwipe(pointer: Phaser.Input.Pointer): boolean {
    const dx = pointer.x - this.startX;
    const dy = pointer.y - this.startY;
    const threshold = GAME_CONFIG.CONTROLS.SWIPE_THRESHOLD_PX;

    if (Math.abs(dy) >= threshold && Math.abs(dy) >= Math.abs(dx)) {
      this.isTracking = false;
      this.activePointerId = null;
      const action: InputAction = dy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
      this.onInput(action, this.scene.time.now);
      return true;
    }

    return false;
  }

  private emitTap(x: number): void {
    const action: InputAction = x < GAME_CONFIG.DISPLAY.WIDTH / 2 ? 'TAP_LEFT' : 'TAP_RIGHT';
    this.onInput(action, this.scene.time.now);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const now = this.scene.time.now;
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.onInput('SWIPE_UP', now);
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.onInput('SWIPE_DOWN', now);
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.onInput('TAP_LEFT', now);
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.onInput('TAP_RIGHT', now);
        break;
    }
  }
}
