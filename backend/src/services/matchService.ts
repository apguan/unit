import { GameMatch, MatchResult } from "../types";

// In-memory store for development. Replace with a database in production.
const matchStore = new Map<string, GameMatch>();

export const matchService = {
  create(match: GameMatch): GameMatch {
    matchStore.set(match.id, match);
    return match;
  },

  getById(id: string): GameMatch | undefined {
    return matchStore.get(id);
  },

  getAll(): GameMatch[] {
    return Array.from(matchStore.values());
  },

  getOpen(): GameMatch[] {
    return this.getAll().filter((m) => m.status === "OPEN");
  },

  resolve(id: string, result: MatchResult): GameMatch | null {
    const match = matchStore.get(id);
    if (!match || match.status !== "OPEN") return null;
    match.status = "RESOLVED";
    match.result = result;
    matchStore.set(id, match);
    return match;
  },

  cancel(id: string): GameMatch | null {
    const match = matchStore.get(id);
    if (!match || match.status !== "OPEN") return null;
    match.status = "CANCELLED";
    matchStore.set(id, match);
    return match;
  },

  /** Clear the store (used in tests) */
  _clear(): void {
    matchStore.clear();
  },
};
