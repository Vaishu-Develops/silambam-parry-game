import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { InputAction } from '../types';

export type InputCallback = (action: InputAction, timestampMs: number) => void;
export type PointerDebugCallback = (
  eventName: string,
  x: number,
  y: number,
  dx: number,
  dy: number
) => void;

/**
 * Handles whole-screen touch/mouse swipes and taps, plus temporary desktop keyboard fallback.
 */
export class InputSystem {
  private scene: Phaser.Scene;
  private onInput: InputCallback;
  private onPointerDebug?: PointerDebugCallback;

  private isTracking = false;
  private swipeFired = false;
  private startX = 0;
  private startY = 0;
  private activePointerId: number | null = null;
  private touchPreventHandler = (e: TouchEvent): void => {
    e.preventDefault();
  };

  constructor(
    scene: Phaser.Scene,
    onInput: InputCallback,
    onPointerDebug?: PointerDebugCallback
  ) {
    this.scene = scene;
    this.onInput = onInput;
    this.onPointerDebug = onPointerDebug;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.scene.input.on('pointerdown', this.handlePointerDown, this);
    this.scene.input.on('pointermove', this.handlePointerMove, this);
    this.scene.input.on('pointerup', this.handlePointerUp, this);
    this.scene.input.on('pointercancel', this.handlePointerCancel, this);
    this.scene.input.keyboard?.on('keydown', this.handleKeyDown, this);

    const canvas = this.scene.game.canvas;
    canvas.addEventListener('touchstart', this.touchPreventHandler, { passive: false });
    canvas.addEventListener('touchmove', this.touchPreventHandler, { passive: false });
  }

  public destroy(): void {
    this.scene.input.off('pointerdown', this.handlePointerDown, this);
    this.scene.input.off('pointermove', this.handlePointerMove, this);
    this.scene.input.off('pointerup', this.handlePointerUp, this);
    this.scene.input.off('pointercancel', this.handlePointerCancel, this);
    this.scene.input.keyboard?.off('keydown', this.handleKeyDown, this);

    const canvas = this.scene.game.canvas;
    canvas.removeEventListener('touchstart', this.touchPreventHandler);
    canvas.removeEventListener('touchmove', this.touchPreventHandler);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.isTracking = true;
    this.swipeFired = false;
    this.activePointerId = pointer.id;
    this.startX = pointer.x;
    this.startY = pointer.y;
    this.onPointerDebug?.('pointerdown', pointer.x, pointer.y, 0, 0);
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.isTracking || pointer.id !== this.activePointerId) {
      return;
    }

    const dx = pointer.x - this.startX;
    const dy = pointer.y - this.startY;
    this.onPointerDebug?.('pointermove', pointer.x, pointer.y, dx, dy);

    if (this.swipeFired) {
      return;
    }

    const threshold = GAME_CONFIG.CONTROLS.SWIPE_THRESHOLD_PX;
    if (Math.abs(dy) >= threshold && Math.abs(dy) >= Math.abs(dx)) {
      this.swipeFired = true;
      const action: InputAction = dy < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN';
      this.onInput(action, this.scene.time.now);
    } else if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy)) {
      this.swipeFired = true;
      const action: InputAction = dx < 0 ? 'TAP_LEFT' : 'TAP_RIGHT';
      this.onInput(action, this.scene.time.now);
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.activePointerId) {
      return;
    }

    const dx = pointer.x - this.startX;
    const dy = pointer.y - this.startY;
    this.onPointerDebug?.('pointerup', pointer.x, pointer.y, dx, dy);

    // Tap = pointerdown + pointerup without crossing swipe threshold
    if (this.isTracking && !this.swipeFired) {
      const dist = Math.hypot(dx, dy);
      if (dist < GAME_CONFIG.CONTROLS.SWIPE_THRESHOLD_PX) {
        const action: InputAction =
          pointer.x < GAME_CONFIG.DISPLAY.WIDTH / 2 ? 'TAP_LEFT' : 'TAP_RIGHT';
        this.onInput(action, this.scene.time.now);
      }
    }

    this.isTracking = false;
    this.swipeFired = false;
    this.activePointerId = null;
  }

  private handlePointerCancel(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.activePointerId) {
      this.onPointerDebug?.('pointercancel', pointer.x, pointer.y, 0, 0);
      this.isTracking = false;
      this.swipeFired = false;
      this.activePointerId = null;
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    // TEST ONLY, remove later
    const now = this.scene.time.now;
    switch (event.code) {
      case 'ArrowUp':
        this.onInput('SWIPE_UP', now);
        break;
      case 'ArrowDown':
        this.onInput('SWIPE_DOWN', now);
        break;
      case 'ArrowLeft':
        this.onInput('TAP_LEFT', now);
        break;
      case 'ArrowRight':
        this.onInput('TAP_RIGHT', now);
        break;
    }
  }
}
