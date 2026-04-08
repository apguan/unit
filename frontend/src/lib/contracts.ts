// Minimal ABI for the BettingPool contract (functions used by the frontend)
export const BETTING_POOL_ABI = [
  // Read
  {
    name: "getMatch",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "matchId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "gameType",           type: "string"  },
          { name: "externalMatchId",    type: "string"  },
          { name: "player1",            type: "string"  },
          { name: "player2",            type: "string"  },
          {
            name: "requirement",
            type: "tuple",
            components: [
              { name: "requirementType", type: "string"  },
              { name: "threshold",       type: "uint256" },
            ],
          },
          { name: "startTime",          type: "uint256" },
          { name: "endTime",            type: "uint256" },
          { name: "status",             type: "uint8"   },
          { name: "player1Won",         type: "bool"    },
          { name: "player1MetricValue", type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "getBet",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "betId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "bettor",    type: "address" },
          { name: "matchId",   type: "uint256" },
          { name: "onPlayer1", type: "bool"    },
          { name: "amount",    type: "uint256" },
          { name: "claimed",   type: "bool"    },
        ],
      },
    ],
  },
  {
    name: "getPoolTotals",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "matchId", type: "uint256" }],
    outputs: [
      { name: "p1Pool", type: "uint256" },
      { name: "p2Pool", type: "uint256" },
    ],
  },
  {
    name: "getUserBets",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "", type: "uint256[]" }],
  },
  {
    name: "isBetWinner",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "betId", type: "uint256" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "matchCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  // Write
  {
    name: "placeBet",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "matchId",   type: "uint256" },
      { name: "onPlayer1", type: "bool"    },
      { name: "amount",    type: "uint256" },
    ],
    outputs: [{ name: "betId", type: "uint256" }],
  },
  {
    name: "claimPayout",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "betId", type: "uint256" }],
    outputs: [],
  },
] as const;

// ERC-20 approve ABI
export const ERC20_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount",  type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner",   type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;
