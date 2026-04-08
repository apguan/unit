import { Router, Request, Response } from "express";
import { matchService } from "../services/matchService";

export const betsRouter = Router();

/**
 * GET /api/bets/pool/:matchId
 * Returns the pool totals for a match (fetched from on-chain via a read call
 * or from a cached value). For now returns the on-chain pool data if available.
 */
betsRouter.get("/pool/:matchId", (req: Request, res: Response) => {
  const match = matchService.getById(req.params.matchId);
  if (!match) return res.status(404).json({ error: "Match not found" });

  // In production, query poolTotals from the contract via ethers.js
  res.json({
    matchId: match.id,
    status: match.status,
    note: "Query the BettingPool contract for live pool totals",
    onChainMatchId: match.onChainMatchId ?? null,
  });
});
