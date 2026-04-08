import axios from "axios";
import { ChessGameData } from "../types";

const CHESS_BASE = "https://api.chess.com/pub";

export const chessService = {
  /**
   * Fetch a player's games for a given month.
   * @param username Chess.com username
   * @param year  e.g. 2024
   * @param month e.g. 3 (March)
   */
  async getPlayerGames(username: string, year: number, month: number): Promise<ChessGameData[]> {
    const mm = String(month).padStart(2, "0");
    const url = `${CHESS_BASE}/player/${username.toLowerCase()}/games/${year}/${mm}`;
    const res = await axios.get(url);
    return (res.data.games ?? []) as ChessGameData[];
  },

  /**
   * Find the most recent game between two players in a given month.
   */
  async findHeadToHeadGame(
    player1: string,
    player2: string,
    year: number,
    month: number
  ): Promise<ChessGameData | null> {
    const games = await this.getPlayerGames(player1, year, month);
    const p2Lower = player2.toLowerCase();
    return (
      games.find(
        (g) =>
          g.white.username.toLowerCase() === p2Lower ||
          g.black.username.toLowerCase() === p2Lower
      ) ?? null
    );
  },

  /**
   * Determine winner of a chess game for the given player1 username.
   * Returns { player1Won: boolean }.
   */
  resolveChessGame(game: ChessGameData, player1: string): { player1Won: boolean } {
    const p1Lower = player1.toLowerCase();
    const isWhite = game.white.username.toLowerCase() === p1Lower;
    const result = isWhite ? game.white.result : game.black.result;
    return { player1Won: result === "win" };
  },

  /**
   * Convenience: find the most recent head-to-head game and resolve it.
   */
  async resolveChessMatch(
    player1: string,
    player2: string,
    year: number,
    month: number
  ): Promise<{ player1Won: boolean; player1MetricValue: number }> {
    const game = await this.findHeadToHeadGame(player1, player2, year, month);
    if (!game) throw new Error(`No game found between ${player1} and ${player2}`);
    const { player1Won } = this.resolveChessGame(game, player1);
    return { player1Won, player1MetricValue: 0 }; // Chess has no kill metric
  },
};
