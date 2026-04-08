import axios from "axios";
import { LolMatchData } from "../types";

const RIOT_API_KEY = process.env.RIOT_API_KEY || "";
const LOL_BASE = "https://americas.api.riotgames.com";
const VAL_BASE = "https://na.api.riotgames.com";

const riotHeaders = () => ({ "X-Riot-Token": RIOT_API_KEY });

export const riotService = {
  /**
   * Fetch League of Legends match details by match ID.
   * Match IDs look like "NA1_1234567890"
   */
  async getLolMatch(matchId: string): Promise<LolMatchData> {
    const url = `${LOL_BASE}/lol/match/v5/matches/${matchId}`;
    const res = await axios.get(url, { headers: riotHeaders() });
    const data = res.data;
    return {
      matchId: data.metadata.matchId,
      gameDuration: data.info.gameDuration,
      gameEndTimestamp: data.info.gameEndTimestamp,
      participants: data.info.participants.map((p: Record<string, unknown>) => ({
        puuid: p.puuid,
        summonerName: p.summonerName || p.riotIdGameName,
        win: p.win,
        kills: p.kills,
        assists: p.assists,
        deaths: p.deaths,
        totalMinionsKilled: p.totalMinionsKilled,
        championName: p.championName,
      })),
    };
  },

  /**
   * Fetch PUUID for a summoner (needed to look up matches).
   */
  async getSummonerPuuid(summonerName: string, tagLine: string): Promise<string> {
    const url = `${LOL_BASE}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
      summonerName
    )}/${encodeURIComponent(tagLine)}`;
    const res = await axios.get(url, { headers: riotHeaders() });
    return res.data.puuid as string;
  },

  /**
   * Get recent match IDs for a player (LoL).
   */
  async getRecentLolMatchIds(puuid: string, count = 5): Promise<string[]> {
    const url = `${LOL_BASE}/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}`;
    const res = await axios.get(url, { headers: riotHeaders() });
    return res.data as string[];
  },

  /**
   * Fetch Valorant match details.
   */
  async getValorantMatch(matchId: string): Promise<Record<string, unknown>> {
    const url = `${VAL_BASE}/val/match/v1/matches/${matchId}`;
    const res = await axios.get(url, { headers: riotHeaders() });
    return res.data as Record<string, unknown>;
  },

  /**
   * Resolve LoL match outcome for a given player (by summoner name or puuid).
   * Returns player1Won and kills for the player.
   */
  async resolveLolMatch(
    matchId: string,
    player1Identifier: string
  ): Promise<{ player1Won: boolean; player1MetricValue: number }> {
    const match = await this.getLolMatch(matchId);
    const p1Lower = player1Identifier.toLowerCase();
    const participant = match.participants.find(
      (p) =>
        p.summonerName.toLowerCase() === p1Lower ||
        p.puuid.toLowerCase() === p1Lower
    );
    if (!participant) {
      throw new Error(`Player ${player1Identifier} not found in match ${matchId}`);
    }
    return {
      player1Won: participant.win,
      player1MetricValue: participant.kills,
    };
  },

  /**
   * Resolve Valorant match outcome for a given player.
   */
  async resolveValorantMatch(
    matchId: string,
    player1Puuid: string
  ): Promise<{ player1Won: boolean; player1MetricValue: number }> {
    const match = await this.getValorantMatch(matchId);
    const players = match.players as { subject: string; stats: { kills: number }; teamId: string }[];
    const teams = match.teams as { teamId: string; won: boolean }[];

    const p1 = players.find((p) => p.subject === player1Puuid);
    if (!p1) throw new Error(`Player ${player1Puuid} not found in Valorant match ${matchId}`);

    const winningTeam = teams.find((t) => t.won);
    const player1Won = winningTeam ? winningTeam.teamId === p1.teamId : false;
    return { player1Won, player1MetricValue: p1.stats.kills };
  },
};
