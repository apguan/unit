"use client";

import { useState } from "react";
import { formatUnits } from "viem";
import { useUserBets, useBet, useClaimPayout, useIsBetWinner } from "@/hooks/useBetting";

function BetRow({ betId }: { betId: bigint }) {
  const { data: bet } = useBet(betId);
  const { data: isWinner } = useIsBetWinner(betId);
  const { claim, isPending, isConfirming, isSuccess } = useClaimPayout();

  if (!bet) return null;

  const amount = formatUnits(bet.amount as bigint, 6);
  const side = bet.onPlayer1 ? "Player 1" : "Player 2";
  const claimed = bet.claimed as boolean;

  return (
    <div className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-xl px-4 py-3">
      <div>
        <p className="text-white text-sm font-semibold">Bet #{betId.toString()}</p>
        <p className="text-gray-400 text-xs">
          Match #{(bet.matchId as bigint).toString()} · {side} · {amount} USDC
        </p>
      </div>
      <div className="flex items-center gap-3">
        {claimed ? (
          <span className="text-gray-500 text-xs">Claimed</span>
        ) : isWinner ? (
          <button
            onClick={() => claim(betId)}
            disabled={isPending || isConfirming || isSuccess}
            className="px-3 py-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition"
          >
            {isPending || isConfirming ? "Claiming…" : isSuccess ? "Claimed ✓" : "Claim"}
          </button>
        ) : (
          <span className="text-yellow-500 text-xs">Pending</span>
        )}
      </div>
    </div>
  );
}

export function UserDashboard() {
  const { data: betIds } = useUserBets();
  const [expanded, setExpanded] = useState(true);

  const ids = betIds as bigint[] | undefined;

  if (!ids || ids.length === 0) {
    return (
      <div className="text-gray-500 text-sm text-center py-6">
        You have no bets yet. Browse matches and place your first bet!
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-2 text-white font-semibold text-lg mb-4"
      >
        My Bets ({ids.length}){" "}
        <span className="text-gray-500 text-sm">{expanded ? "▲" : "▼"}</span>
      </button>

      {expanded && (
        <div className="flex flex-col gap-3">
          {ids.map((betId) => (
            <BetRow key={betId.toString()} betId={betId} />
          ))}
        </div>
      )}
    </div>
  );
}
