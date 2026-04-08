"use client";

import { useState } from "react";
import { ConnectWallet } from "@/components/ConnectWallet";
import { MatchCard } from "@/components/MatchCard";
import { BetModal } from "@/components/BetModal";
import { UserDashboard } from "@/components/UserDashboard";
import { useMatches } from "@/hooks/useMatches";
import { GameMatch, GameType } from "@/types";

const GAME_FILTERS: { label: string; value: GameType | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "⚔️ League of Legends", value: "LOL" },
  { label: "🔫 Valorant", value: "VALORANT" },
  { label: "♟️ Chess", value: "CHESS" },
];

export default function HomePage() {
  const { data: matches, isLoading, isError, refetch } = useMatches();
  const [selectedMatch, setSelectedMatch] = useState<GameMatch | null>(null);
  const [gameFilter, setGameFilter] = useState<GameType | "ALL">("ALL");
  const [activeTab, setActiveTab] = useState<"browse" | "dashboard">("browse");

  const filtered =
    gameFilter === "ALL"
      ? matches
      : matches?.filter((m) => m.gameType === gameFilter);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-black text-white tracking-tight">UNIT</span>
            <span className="text-xs bg-indigo-600 text-white px-2 py-0.5 rounded-full font-semibold">
              BETA
            </span>
          </div>
          <ConnectWallet />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-10">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4">
            Bet on Your Game.{" "}
            <span className="text-indigo-400">Win in USDC.</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Place USDC bets on League of Legends, Valorant, and Chess.com matches.
            Results are verified by gaming APIs and settled trustlessly on-chain.
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { label: "Games Supported", value: "3" },
            { label: "Open Matches", value: String(matches?.length ?? "—") },
            { label: "Platform Fee", value: "2%" },
          ].map((s) => (
            <div key={s.label} className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-gray-400 text-xs mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-800 mb-8">
          {(["browse", "dashboard"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-semibold capitalize transition ${
                activeTab === tab
                  ? "text-white border-b-2 border-indigo-500"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {tab === "browse" ? "Browse Matches" : "My Bets"}
            </button>
          ))}
        </div>

        {/* Browse tab */}
        {activeTab === "browse" && (
          <>
            {/* Game type filter */}
            <div className="flex flex-wrap gap-2 mb-6">
              {GAME_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setGameFilter(f.value)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                    gameFilter === f.value
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {isLoading && (
              <div className="text-center py-20 text-gray-500">Loading matches…</div>
            )}
            {isError && (
              <div className="text-center py-20">
                <p className="text-red-400 mb-4">Failed to load matches.</p>
                <button
                  onClick={() => refetch()}
                  className="px-4 py-2 bg-gray-800 text-gray-300 rounded-lg text-sm hover:bg-gray-700"
                >
                  Retry
                </button>
              </div>
            )}
            {!isLoading && !isError && (!filtered || filtered.length === 0) && (
              <div className="text-center py-20 text-gray-500">
                No open matches right now. Check back soon!
              </div>
            )}
            {filtered && filtered.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    onSelect={setSelectedMatch}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Dashboard tab */}
        {activeTab === "dashboard" && (
          <UserDashboard />
        )}
      </main>

      {/* Bet modal */}
      {selectedMatch && (
        <BetModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
        />
      )}

      <footer className="border-t border-gray-800 mt-20 py-8 text-center text-gray-600 text-xs">
        Unit · Web3 Gaming Bets · Results powered by Riot Games API & Chess.com API
      </footer>
    </div>
  );
}
