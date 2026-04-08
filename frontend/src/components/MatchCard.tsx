"use client";

import { GameMatch } from "@/types";
import { formatDistanceToNow } from "../lib/dateUtils";

const GAME_ICONS: Record<string, string> = {
  LOL: "⚔️",
  VALORANT: "🔫",
  CHESS: "♟️",
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: "bg-green-500/20 text-green-400",
  RESOLVED: "bg-gray-500/20 text-gray-400",
  CANCELLED: "bg-red-500/20 text-red-400",
};

interface MatchCardProps {
  match: GameMatch;
  onSelect?: (match: GameMatch) => void;
}

export function MatchCard({ match, onSelect }: MatchCardProps) {
  const icon = GAME_ICONS[match.gameType] ?? "🎮";
  const statusClass = STATUS_COLORS[match.status] ?? "";
  const startIn = formatDistanceToNow(match.startTime * 1000);

  return (
    <div
      className="bg-gray-800 border border-gray-700 rounded-xl p-5 hover:border-indigo-500 transition cursor-pointer"
      onClick={() => onSelect?.(match)}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusClass}`}>
          {match.status}
        </span>
      </div>

      <h3 className="text-white font-semibold text-lg mb-1">
        {match.player1} <span className="text-gray-500">vs</span> {match.player2}
      </h3>

      <p className="text-gray-400 text-sm mb-3">
        {match.gameType} · {match.externalMatchId}
      </p>

      <div className="bg-gray-900 rounded-lg p-3 mb-3">
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Bet Requirement</p>
        <p className="text-white text-sm font-medium">
          {match.requirement.type.replace("_", " ")}
          {match.requirement.threshold > 0 && ` ≥ ${match.requirement.threshold}`}
        </p>
      </div>

      <div className="flex justify-between text-xs text-gray-500">
        <span>Starts {startIn}</span>
        <span className="text-indigo-400 font-medium">Place Bet →</span>
      </div>
    </div>
  );
}
