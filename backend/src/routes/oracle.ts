import { Router, Request, Response } from "express";
import { z } from "zod";
import { matchService } from "../services/matchService";
import { riotService } from "../services/riotService";
import { chessService } from "../services/chessService";
import { oracleService } from "../services/oracleService";

export const oracleRouter = Router();

const ResolveSchema = z.object({
  matchId: z.string().min(1),
  /** Optional: provide explicit result (admin override or for Chess) */
  override: z
    .object({
      player1Won: z.boolean(),
      player1MetricValue: z.number().int().min(0),
    })
    .optional(),
  /** For Chess: provide year and month to fetch games */
  chessYear: z.number().int().optional(),
  chessMonth: z.number().int().min(1).max(12).optional(),
});

/**
 * POST /api/oracle/resolve
 * Fetches match result from the gaming API and submits it on-chain.
 */
oracleRouter.post("/resolve", async (req: Request, res: Response) => {
  const parsed = ResolveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { matchId, override, chessYear, chessMonth } = parsed.data;

  const match = matchService.getById(matchId);
  if (!match) return res.status(404).json({ error: "Match not found" });
  if (match.status !== "OPEN") {
    return res.status(400).json({ error: "Match is not open" });
  }
  if (match.onChainMatchId == null) {
    return res.status(400).json({ error: "Match has no on-chain ID" });
  }

  let player1Won: boolean;
  let player1MetricValue: number;

  if (override) {
    ({ player1Won, player1MetricValue } = override);
  } else {
    try {
      if (match.gameType === "LOL") {
        ({ player1Won, player1MetricValue } = await riotService.resolveLolMatch(
          match.externalMatchId,
          match.player1
        ));
      } else if (match.gameType === "VALORANT") {
        ({ player1Won, player1MetricValue } = await riotService.resolveValorantMatch(
          match.externalMatchId,
          match.player1
        ));
      } else if (match.gameType === "CHESS") {
        const year  = chessYear  ?? new Date().getFullYear();
        const month = chessMonth ?? new Date().getMonth() + 1;
        ({ player1Won, player1MetricValue } = await chessService.resolveChessMatch(
          match.player1,
          match.player2,
          year,
          month
        ));
      } else {
        return res.status(400).json({ error: "Unsupported game type" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      return res.status(502).json({ error: `Gaming API error: ${msg}` });
    }
  }

  // Submit resolution on-chain
  let txHash: string;
  try {
    txHash = await oracleService.submitResolution(
      match.onChainMatchId,
      player1Won,
      player1MetricValue
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return res.status(500).json({ error: `On-chain submission failed: ${msg}` });
  }

  // Update in-memory store
  matchService.resolve(matchId, {
    player1Won,
    player1MetricValue,
    resolvedAt: Math.floor(Date.now() / 1000),
  });

  res.json({ success: true, txHash, player1Won, player1MetricValue });
});

/**
 * GET /api/oracle/status
 * Health check confirming oracle is configured.
 */
oracleRouter.get("/status", (_req: Request, res: Response) => {
  const configured =
    !!process.env.ORACLE_PRIVATE_KEY && !!process.env.BETTING_POOL_ADDRESS;
  res.json({ configured });
});
