// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title BettingPool
 * @notice Handles USDC deposits, bet placement, and payout for gaming matches.
 *         Match outcomes are resolved by a trusted oracle address (the backend).
 *
 * Lifecycle:
 *   1. Owner creates a match (createMatch).
 *   2. Users approve USDC and place bets (placeBet).
 *   3. Oracle resolves the match with outcome data (resolveMatch).
 *   4. Winners claim their payout (claimPayout).
 */
contract BettingPool is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─── Types ───────────────────────────────────────────────────────────────

    enum MatchStatus { Open, Resolved, Cancelled }

    struct BetRequirement {
        string requirementType; // e.g. "WIN_MATCH", "MIN_KILLS", "WIN_GAME"
        uint256 threshold;      // e.g. 10 (kills), 0 (just win)
    }

    struct Match {
        string   gameType;        // "LOL" | "VALORANT" | "CHESS"
        string   externalMatchId; // ID from gaming API
        string   player1;         // player/team identifier
        string   player2;
        BetRequirement requirement;
        uint256  startTime;
        uint256  endTime;
        MatchStatus status;
        // resolved data
        bool     player1Won;
        uint256  player1MetricValue; // e.g. kills achieved
    }

    struct Bet {
        address bettor;
        uint256 matchId;
        bool    onPlayer1;   // true = betting on player1
        uint256 amount;      // USDC (6 decimals)
        bool    claimed;
    }

    // ─── State ───────────────────────────────────────────────────────────────

    IERC20  public immutable usdc;
    address public oracle;

    uint256 public matchCount;
    uint256 public betCount;
    uint256 public platformFeeBps = 200; // 2%

    mapping(uint256 => Match)   public matches;
    mapping(uint256 => Bet)     public bets;

    /// matchId => side (true=p1, false=p2) => total USDC staked
    mapping(uint256 => mapping(bool => uint256)) public poolTotals;

    /// bettor => list of betIds
    mapping(address => uint256[]) public userBets;

    // ─── Events ──────────────────────────────────────────────────────────────

    event MatchCreated(uint256 indexed matchId, string gameType, string externalMatchId);
    event BetPlaced(uint256 indexed betId, address indexed bettor, uint256 matchId, bool onPlayer1, uint256 amount);
    event MatchResolved(uint256 indexed matchId, bool player1Won, uint256 player1MetricValue);
    event MatchCancelled(uint256 indexed matchId);
    event PayoutClaimed(uint256 indexed betId, address indexed bettor, uint256 payout);

    // ─── Constructor ─────────────────────────────────────────────────────────

    constructor(address _usdc, address _oracle) Ownable(msg.sender) {
        require(_usdc   != address(0), "BettingPool: zero usdc");
        require(_oracle != address(0), "BettingPool: zero oracle");
        usdc   = IERC20(_usdc);
        oracle = _oracle;
    }

    // ─── Admin ───────────────────────────────────────────────────────────────

    function setOracle(address _oracle) external onlyOwner {
        require(_oracle != address(0), "BettingPool: zero oracle");
        oracle = _oracle;
    }

    function setPlatformFeeBps(uint256 _bps) external onlyOwner {
        require(_bps <= 1000, "BettingPool: fee too high"); // max 10%
        platformFeeBps = _bps;
    }

    // ─── Match Management ────────────────────────────────────────────────────

    function createMatch(
        string calldata gameType,
        string calldata externalMatchId,
        string calldata player1,
        string calldata player2,
        string calldata requirementType,
        uint256         requirementThreshold,
        uint256         startTime,
        uint256         endTime
    ) external onlyOwner returns (uint256 matchId) {
        require(endTime > startTime, "BettingPool: invalid times");
        matchId = matchCount++;
        matches[matchId] = Match({
            gameType:            gameType,
            externalMatchId:     externalMatchId,
            player1:             player1,
            player2:             player2,
            requirement:         BetRequirement(requirementType, requirementThreshold),
            startTime:           startTime,
            endTime:             endTime,
            status:              MatchStatus.Open,
            player1Won:          false,
            player1MetricValue:  0
        });
        emit MatchCreated(matchId, gameType, externalMatchId);
    }

    function resolveMatch(
        uint256 matchId,
        bool    player1Won,
        uint256 player1MetricValue
    ) external {
        require(msg.sender == oracle, "BettingPool: not oracle");
        Match storage m = matches[matchId];
        require(m.status == MatchStatus.Open, "BettingPool: not open");
        m.status             = MatchStatus.Resolved;
        m.player1Won         = player1Won;
        m.player1MetricValue = player1MetricValue;
        emit MatchResolved(matchId, player1Won, player1MetricValue);
    }

    function cancelMatch(uint256 matchId) external onlyOwner {
        Match storage m = matches[matchId];
        require(m.status == MatchStatus.Open, "BettingPool: not open");
        m.status = MatchStatus.Cancelled;
        emit MatchCancelled(matchId);
    }

    // ─── Betting ─────────────────────────────────────────────────────────────

    function placeBet(
        uint256 matchId,
        bool    onPlayer1,
        uint256 amount
    ) external nonReentrant returns (uint256 betId) {
        require(amount > 0, "BettingPool: zero amount");
        Match storage m = matches[matchId];
        require(m.status == MatchStatus.Open,           "BettingPool: match not open");
        require(block.timestamp < m.startTime,          "BettingPool: match started");

        usdc.safeTransferFrom(msg.sender, address(this), amount);

        betId = betCount++;
        bets[betId] = Bet({
            bettor:    msg.sender,
            matchId:   matchId,
            onPlayer1: onPlayer1,
            amount:    amount,
            claimed:   false
        });
        poolTotals[matchId][onPlayer1] += amount;
        userBets[msg.sender].push(betId);

        emit BetPlaced(betId, msg.sender, matchId, onPlayer1, amount);
    }

    // ─── Payout ──────────────────────────────────────────────────────────────

    /**
     * @notice Determine whether a bet is a winner given the resolved match.
     *         The requirement check is evaluated here so callers can verify
     *         before claiming.
     */
    function isBetWinner(uint256 betId) public view returns (bool) {
        Bet    storage b = bets[betId];
        Match  storage m = matches[b.matchId];
        require(m.status == MatchStatus.Resolved, "BettingPool: not resolved");

        bool playerWon = b.onPlayer1 ? m.player1Won : !m.player1Won;
        if (!playerWon) return false;

        // Optional metric requirement (threshold == 0 means "just win")
        if (m.requirement.threshold > 0) {
            uint256 metric = b.onPlayer1
                ? m.player1MetricValue
                : 0; // only player1 metric tracked; extend as needed
            if (metric < m.requirement.threshold) return false;
        }
        return true;
    }

    function claimPayout(uint256 betId) external nonReentrant {
        Bet    storage b = bets[betId];
        Match  storage m = matches[b.matchId];
        require(b.bettor  == msg.sender,          "BettingPool: not bettor");
        require(!b.claimed,                        "BettingPool: already claimed");

        if (m.status == MatchStatus.Cancelled) {
            b.claimed = true;
            usdc.safeTransfer(msg.sender, b.amount);
            emit PayoutClaimed(betId, msg.sender, b.amount);
            return;
        }

        require(isBetWinner(betId), "BettingPool: not a winner");

        bool winningSide = b.onPlayer1;
        uint256 winPool  = poolTotals[b.matchId][winningSide];
        uint256 losePool = poolTotals[b.matchId][!winningSide];
        uint256 totalPool = winPool + losePool;

        // Platform fee from losing pool
        uint256 fee    = (losePool * platformFeeBps) / 10000;
        uint256 prize  = totalPool - fee;

        // Bettor's proportional share
        uint256 payout = (b.amount * prize) / winPool;

        b.claimed = true;
        usdc.safeTransfer(msg.sender, payout);
        emit PayoutClaimed(betId, msg.sender, payout);
    }

    // ─── Views ───────────────────────────────────────────────────────────────

    function getUserBets(address user) external view returns (uint256[] memory) {
        return userBets[user];
    }

    function getMatch(uint256 matchId) external view returns (Match memory) {
        return matches[matchId];
    }

    function getBet(uint256 betId) external view returns (Bet memory) {
        return bets[betId];
    }

    function getPoolTotals(uint256 matchId) external view returns (uint256 p1Pool, uint256 p2Pool) {
        p1Pool = poolTotals[matchId][true];
        p2Pool = poolTotals[matchId][false];
    }
}
