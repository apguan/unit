"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { formatUnits } from "viem";
import { GameMatch } from "@/types";
import { usePlaceBet, usePoolTotals, useUsdcBalance } from "@/hooks/useBetting";

interface BetModalProps {
  match: GameMatch;
  onClose: () => void;
}

export function BetModal({ match, onClose }: BetModalProps) {
  const { isConnected } = useAccount();
  const [side, setSide] = useState<"player1" | "player2">("player1");
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState<"idle" | "approving" | "betting" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const onChainMatchId = match.onChainMatchId !== undefined
    ? BigInt(match.onChainMatchId)
    : undefined;

  const { data: poolTotals } = usePoolTotals(onChainMatchId);
  const { data: usdcBalance } = useUsdcBalance();
  const { approve, placeBet, isPending, isConfirming } = usePlaceBet();

  const p1Pool = poolTotals ? formatUnits(poolTotals[0], 6) : "—";
  const p2Pool = poolTotals ? formatUnits(poolTotals[1], 6) : "—";
  const balance = usdcBalance ? formatUnits(usdcBalance as bigint, 6) : "—";

  async function handleBet() {
    if (!isConnected) {
      setErrorMsg("Connect your wallet first.");
      setStep("error");
      return;
    }
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      setErrorMsg("Enter a valid USDC amount.");
      setStep("error");
      return;
    }

    try {
      setStep("approving");
      await approve(amountNum);
      setStep("betting");
      if (onChainMatchId === undefined) {
        throw new Error("Match is not yet on-chain.");
      }
      await placeBet(onChainMatchId, side === "player1", amountNum);
      setStep("done");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Transaction failed.");
      setStep("error");
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-700 rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white text-xl font-bold">Place a Bet</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">✕</button>
        </div>

        <p className="text-gray-300 text-sm mb-5">
          <span className="font-semibold text-white">{match.player1}</span> vs{" "}
          <span className="font-semibold text-white">{match.player2}</span>{" "}
          <span className="text-gray-500">({match.gameType})</span>
        </p>

        {/* Pool totals */}
        <div className="grid grid-cols-2 gap-3 mb-5 text-center">
          <div className="bg-gray-900 rounded-xl p-3">
            <p className="text-gray-400 text-xs mb-1">{match.player1} pool</p>
            <p className="text-green-400 font-bold">{p1Pool} USDC</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-3">
            <p className="text-gray-400 text-xs mb-1">{match.player2} pool</p>
            <p className="text-green-400 font-bold">{p2Pool} USDC</p>
          </div>
        </div>

        {/* Side selector */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {(["player1", "player2"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSide(s)}
              className={`py-3 rounded-xl font-semibold text-sm transition ${
                side === s
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              {s === "player1" ? match.player1 : match.player2}
            </button>
          ))}
        </div>

        {/* Amount */}
        <div className="mb-2">
          <label className="text-gray-400 text-xs mb-1 block">Amount (USDC)</label>
          <div className="relative">
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 50"
              className="w-full bg-gray-900 border border-gray-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
              USDC
            </span>
          </div>
          <p className="text-gray-500 text-xs mt-1">Balance: {balance} USDC</p>
        </div>

        {/* Requirement reminder */}
        <div className="bg-indigo-900/30 border border-indigo-700/40 rounded-xl px-4 py-3 mb-5">
          <p className="text-indigo-300 text-xs">
            Win condition: <span className="font-semibold">{match.requirement.type.replace("_", " ")}</span>
            {match.requirement.threshold > 0 && ` ≥ ${match.requirement.threshold}`}
          </p>
        </div>

        {step === "error" && (
          <p className="text-red-400 text-sm mb-4">{errorMsg}</p>
        )}
        {step === "done" && (
          <p className="text-green-400 text-sm mb-4">Bet placed successfully! 🎉</p>
        )}

        <button
          onClick={handleBet}
          disabled={isPending || isConfirming || step === "done"}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl font-bold text-sm transition"
        >
          {step === "approving"
            ? "Approving USDC…"
            : step === "betting" || isConfirming
            ? "Confirming…"
            : step === "done"
            ? "Done ✓"
            : `Bet on ${side === "player1" ? match.player1 : match.player2}`}
        </button>
      </div>
    </div>
  );
}
