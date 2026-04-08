export type GameType = "LOL" | "VALORANT" | "CHESS";

export type RequirementType = "WIN_MATCH" | "MIN_KILLS" | "MIN_CS" | "WIN_GAME";

export interface MatchRequirement {
  type: RequirementType;
  threshold: number;
}

export interface MatchResult {
  player1Won: boolean;
  player1MetricValue: number;
  resolvedAt: number;
}

export interface GameMatch {
  id: string;
  gameType: GameType;
  externalMatchId: string;
  player1: string;
  player2: string;
  requirement: MatchRequirement;
  startTime: number;
  endTime: number;
  status: "OPEN" | "RESOLVED" | "CANCELLED";
  result?: MatchResult;
  onChainMatchId?: number;
}
