export type GameType = "LOL" | "VALORANT" | "CHESS";

export type RequirementType = "WIN_MATCH" | "MIN_KILLS" | "MIN_CS" | "WIN_GAME";

export interface MatchRequirement {
  type: RequirementType;
  threshold: number; // 0 means just win
}

export interface GameMatch {
  id: string;
  gameType: GameType;
  externalMatchId: string;
  player1: string;
  player2: string;
  requirement: MatchRequirement;
  startTime: number; // unix seconds
  endTime: number;
  status: "OPEN" | "RESOLVED" | "CANCELLED";
  result?: MatchResult;
  onChainMatchId?: number;
}

export interface MatchResult {
  player1Won: boolean;
  player1MetricValue: number;
  resolvedAt: number;
}

export interface LolParticipant {
  puuid: string;
  summonerName: string;
  win: boolean;
  kills: number;
  assists: number;
  deaths: number;
  totalMinionsKilled: number;
  championName: string;
}

export interface LolMatchData {
  matchId: string;
  participants: LolParticipant[];
  gameDuration: number;
  gameEndTimestamp: number;
}

export interface ChessGameData {
  url: string;
  white: { username: string; result: string };
  black: { username: string; result: string };
  end_time: number;
}
