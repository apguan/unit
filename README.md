# Unit – Web3 Gaming Bets

A full-stack Web3 application where users deposit USDC into smart contracts to bet on gaming matches across League of Legends, Valorant, and Chess.com.

## Architecture

```
unit/
├── contracts/   Solidity smart contracts (Hardhat)
├── backend/     Node.js REST API + gaming oracle (Express + TypeScript)
└── frontend/    Next.js UI with wallet integration (wagmi + viem)
```

## How It Works

1. **Smart contract** (`BettingPool.sol`) holds USDC in escrow per match.
2. Users **approve USDC** and **place bets** on a player/side before the match starts.
3. After the match, the **oracle backend** fetches the result from the gaming API (Riot / Chess.com) and calls `resolveMatch` on-chain.
4. Winners **claim their proportional payout** (minus a 2% platform fee).

## Supported Games & Requirements

| Game | API | Bet Requirements |
|------|-----|-----------------|
| League of Legends | Riot Match v5 | WIN_MATCH, MIN_KILLS, MIN_CS |
| Valorant | Riot Val Match v1 | WIN_MATCH, MIN_KILLS |
| Chess.com | Chess.com Public API | WIN_GAME |

## Quick Start

### Prerequisites
- Node.js 18+
- A wallet (MetaMask etc.) for local testing

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in your keys (see comments in .env.example)
```

### 3. Start a local blockchain & deploy contracts
```bash
# Terminal 1 – local hardhat node
npm run -w contracts node

# Terminal 2 – deploy
npm run -w contracts deploy:local
# Copy the printed addresses into .env
```

### 4. Run tests
```bash
# Smart contract tests
npm run contracts:test

# Backend tests
npm run -w backend test
```

### 5. Start the app
```bash
# Starts backend (port 4000) + frontend (port 3000)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Smart Contract

`BettingPool.sol` key functions:

| Function | Who calls | Description |
|----------|-----------|-------------|
| `createMatch(...)` | Owner | Create a new bettable match |
| `placeBet(matchId, onPlayer1, amount)` | User | Deposit USDC and record bet |
| `resolveMatch(matchId, player1Won, metric)` | Oracle | Set match outcome |
| `claimPayout(betId)` | User | Withdraw winnings or refund |
| `cancelMatch(matchId)` | Owner | Cancel + allow refunds |

## Backend API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/matches` | List open matches |
| POST | `/api/matches` | Create a match |
| DELETE | `/api/matches/:id` | Cancel a match |
| GET | `/api/bets/pool/:matchId` | Pool totals for a match |
| POST | `/api/oracle/resolve` | Resolve match via gaming API |
| GET | `/api/oracle/status` | Oracle configuration status |

## Deployment (Sepolia testnet)

1. Fund your deployer wallet with Sepolia ETH.
2. Set `SEPOLIA_RPC_URL` and `DEPLOYER_PRIVATE_KEY` in `.env`.
3. Use a real USDC address (e.g. Circle's testnet USDC) and update `BETTING_POOL_ADDRESS` / `NEXT_PUBLIC_*` vars.
4. `npx hardhat run scripts/deploy.ts --network sepolia`
