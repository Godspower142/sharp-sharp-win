export type LaneIndex = 0 | 1 | 2; // Left, Center, Right

export interface CourseObstacle {
  id: number;
  timeMs: number; // timestamp when obstacle reaches player collision line
  lanes: LaneIndex[]; // 1 or 2 blocked lanes (never all 3, always at least 1 escape lane)
  type: 'asteroid' | 'laser_barrier';
  approachTimeMs?: number; // duration (ms) obstacle is visible from horizon to collision line
}

export interface CourseToken {
  id: number;
  timeMs: number; // timestamp when token reaches player collection line
  lane: LaneIndex;
  approachTimeMs?: number; // duration (ms) token is visible from horizon to player
}

export interface SpaceRunConfig {
  seed: string;
  courseDurationMs: number;
  pointsPerSecondSurvived: number;
  pointsPerToken: number;
  obstacles: CourseObstacle[];
  tokens: CourseToken[];
  rulesVersion: string;
}

export interface SpaceRunState {
  config: SpaceRunConfig;
  currentLane: LaneIndex;
  elapsedMs: number;
  survivalTimeMs: number;
  tokensCollected: number;
  score: number;
  crashed: boolean;
  crashedAtMs: number | null;
  collectedTokenIds: number[];
  moveHistory: { lane: LaneIndex; t: number }[];
  isComplete: boolean;
}

export type SpaceRunAction =
  | {
      type: 'MOVE';
      lane: LaneIndex;
      t: number;
    }
  | {
      type: 'TICK';
      t: number;
    };

