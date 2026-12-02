/**
 * Synthesizes crisp, zero-latency combat audio cues via Web Audio API:
 * wind-up whoosh, spark clang, parry clangs (3 tiers), hit thud, and finisher boom.
 */
export class AudioSystem {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  public playWindupWhoosh(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSparkClang(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.tone(ctx, 'sine', 1320, 980, 0.09, 0.22, now);
    this.tone(ctx, 'triangle', 1980, 1480, 0.06, 0.12, now);
  }

  public playParryClang(tier: 'PERFECT' | 'GREAT' | 'GOOD'): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (tier === 'PERFECT') {
      this.tone(ctx, 'sine', 1560, 1180, 0.14, 0.28, now);
      this.tone(ctx, 'triangle', 2340, 1760, 0.12, 0.16, now);
    } else if (tier === 'GREAT') {
      this.tone(ctx, 'sine', 1240, 920, 0.12, 0.22, now);
    } else {
      this.tone(ctx, 'sine', 960, 720, 0.1, 0.16, now);
    }
  }

  public playHitThud(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.tone(ctx, 'sine', 130, 48, 0.18, 0.35, now);
  }

  public playFinisherBoom(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.tone(ctx, 'sine', 110, 36, 0.35, 0.45, now);
    this.tone(ctx, 'square', 680, 220, 0.1, 0.18, now);
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    volume: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + durationSec);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.01);
  }

  private getContext(): AudioContext | null {
    if (typeof AudioContext === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  private getReadyContext(): AudioContext | null {
    if (!this.enabled) {
      return null;
    }
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    return ctx;
  }
}

