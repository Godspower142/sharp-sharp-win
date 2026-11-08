export interface MovingTargetDef {
  id: number;
  spawnTimeMs: number;
  lifetimeMs: number;
  startX: number; // 0.1 .. 0.9 normalized
  startY: number; // 0.15 .. 0.85 normalized
  vx: number; // velocity normalized units per sec
  vy: number; // velocity normalized units per sec
  radius: number; // hit radius normalized
}

export interface TapLogEntry {
  x: number;
  y: number;
  t: number;
  isHit: boolean;
  targetId: number | null;
  pointsDelta: number;
}

export interface TargetHitConfig {
  seed: string;
  roundDurationMs: number;
  totalTargets: number;
  pointsPerHit: number;
  pointsPerMiss: number;
  successThreshold: number;
  targetLifetimeMs: number;
  targets: MovingTargetDef[];
  rulesVersion: string;
}

export interface TargetHitState {
  config: TargetHitConfig;
  elapsedMs: number;
  score: number;
  hits: number;
  misses: number;
  hitTargetIds: number[];
  tapHistory: TapLogEntry[];
  isComplete: boolean;
}

export type TargetHitAction =
  | {
      type: 'TAP';
      x: number; // normalized 0..1
      y: number; // normalized 0..1
      t: number; // timestamp in ms from start
    }
  | {
      type: 'FINISH';
      t: number;
    };

