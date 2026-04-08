import { Router, Request, Response } from "express";
import { z } from "zod";
import { matchService } from "../services/matchService";
import { GameMatch } from "../types";

export const matchesRouter = Router();

const CreateMatchSchema = z.object({
  gameType: z.enum(["LOL", "VALORANT", "CHESS"]),
  externalMatchId: z.string().min(1),
  player1: z.string().min(1),
  player2: z.string().min(1),
  requirementType: z.enum(["WIN_MATCH", "MIN_KILLS", "MIN_CS", "WIN_GAME"]),
  requirementThreshold: z.number().int().min(0),
  startTime: z.number().int().positive(),
  endTime: z.number().int().positive(),
});

/** GET /api/matches – list all open matches */
matchesRouter.get("/", (_req: Request, res: Response) => {
  res.json(matchService.getOpen());
});

/** GET /api/matches/all – list all matches regardless of status */
matchesRouter.get("/all", (_req: Request, res: Response) => {
  res.json(matchService.getAll());
});

/** GET /api/matches/:id */
matchesRouter.get("/:id", (req: Request, res: Response) => {
  const match = matchService.getById(req.params.id);
  if (!match) return res.status(404).json({ error: "Match not found" });
  res.json(match);
});

/** POST /api/matches – create a new match (admin/oracle only) */
matchesRouter.post("/", (req: Request, res: Response) => {
  const parsed = CreateMatchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const d = parsed.data;

  const match: GameMatch = {
    id: `${d.gameType}-${d.externalMatchId}-${Date.now()}`,
    gameType: d.gameType,
    externalMatchId: d.externalMatchId,
    player1: d.player1,
    player2: d.player2,
    requirement: {
      type: d.requirementType,
      threshold: d.requirementThreshold,
    },
    startTime: d.startTime,
    endTime: d.endTime,
    status: "OPEN",
  };

  res.status(201).json(matchService.create(match));
});

/** DELETE /api/matches/:id – cancel a match */
matchesRouter.delete("/:id", (req: Request, res: Response) => {
  const match = matchService.cancel(req.params.id);
  if (!match) return res.status(404).json({ error: "Match not found or not open" });
  res.json(match);
});
