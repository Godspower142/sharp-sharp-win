export interface GameResult {
  score: number;
  success: boolean;
  tiebreak: Record<string, number>;
}

export interface GameEngine<Config, State, Action> {
  id: string;
  rulesVersion: string;
  createConfig(seed: string): Config;
  init(config: Config): State;
  reduce(state: State, action: Action & { t: number }): State;
  isFinished(state: State, tMs: number): boolean;
  result(state: State): GameResult;
}

