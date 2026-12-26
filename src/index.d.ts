export function sin(x: number): number;
export function cos(x: number): number;
export function atan2(y: number, x: number): number;
export function hypot(x: number, y: number): number;
export class FixedStepClock {
  constructor(ticksPerSecond?: number, maxTicksPerFrame?: number);
  readonly stepSeconds: number;
  readonly tick: number;
  advance(frameSeconds: number, onTick: (stepSeconds: number, tick: number) => void): number;
  discardPending(): void;
}
export function fingerprint(math?: {
  sin(x: number): number;
  cos(x: number): number;
  atan2(y: number, x: number): number;
  hypot(x: number, y: number): number;
}): string;
