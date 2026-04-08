import { expect } from "chai";
import hre from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("BettingPool", function () {
  async function deployFixture() {
    const [owner, oracle, alice, bob] = await hre.ethers.getSigners();

    const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
    const usdc = await MockUSDC.deploy();

    const BettingPool = await hre.ethers.getContractFactory("BettingPool");
    const pool = await BettingPool.deploy(await usdc.getAddress(), oracle.address);

    // Mint 1000 USDC (6 decimals) to alice and bob
    const mintAmount = 1_000_000_000n; // 1000 USDC
    await usdc.mint(alice.address, mintAmount);
    await usdc.mint(bob.address, mintAmount);

    return { pool, usdc, owner, oracle, alice, bob };
  }

  async function createOpenMatch(pool: any, owner: any) {
    const now = BigInt(await time.latest());
    const startTime = now + 3600n;  // 1 hr from now
    const endTime   = startTime + 7200n; // 2 hrs after start

    await pool.connect(owner).createMatch(
      "LOL",
      "match-001",
      "player1",
      "player2",
      "MIN_KILLS",
      10n,
      startTime,
      endTime
    );
    return { matchId: 0n, startTime, endTime };
  }

  it("deploys correctly", async function () {
    const { pool, usdc, oracle } = await deployFixture();
    expect(await pool.oracle()).to.equal(oracle.address);
    expect(await pool.usdc()).to.equal(await usdc.getAddress());
  });

  it("owner can create a match", async function () {
    const { pool, owner } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);
    const m = await pool.getMatch(matchId);
    expect(m.gameType).to.equal("LOL");
    expect(m.status).to.equal(0); // Open
  });

  it("users can place bets before match starts", async function () {
    const { pool, usdc, owner, alice, bob } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);

    const betAmount = 100_000_000n; // 100 USDC
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    await pool.connect(alice).placeBet(matchId, true, betAmount);

    await usdc.connect(bob).approve(await pool.getAddress(), betAmount);
    await pool.connect(bob).placeBet(matchId, false, betAmount);

    const [p1, p2] = await pool.getPoolTotals(matchId);
    expect(p1).to.equal(betAmount);
    expect(p2).to.equal(betAmount);
  });

  it("oracle can resolve a match and winner claims payout", async function () {
    const { pool, usdc, owner, oracle, alice, bob } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);

    const betAmount = 100_000_000n; // 100 USDC
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    await pool.connect(alice).placeBet(matchId, true, betAmount);

    await usdc.connect(bob).approve(await pool.getAddress(), betAmount);
    await pool.connect(bob).placeBet(matchId, false, betAmount);

    // Resolve: player1 won with 15 kills (>= threshold of 10)
    await pool.connect(oracle).resolveMatch(matchId, true, 15n);

    const betId = 0n;
    expect(await pool.isBetWinner(betId)).to.be.true;

    const balBefore = await usdc.balanceOf(alice.address);
    await pool.connect(alice).claimPayout(betId);
    const balAfter = await usdc.balanceOf(alice.address);

    // Alice gets back her stake plus net winnings (minus fee)
    expect(balAfter).to.be.greaterThan(balBefore);
  });

  it("cancelled match allows full refund", async function () {
    const { pool, usdc, owner, alice } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);

    const betAmount = 50_000_000n; // 50 USDC
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    await pool.connect(alice).placeBet(matchId, true, betAmount);

    await pool.connect(owner).cancelMatch(matchId);

    const betId = 0n;
    const balBefore = await usdc.balanceOf(alice.address);
    await pool.connect(alice).claimPayout(betId);
    const balAfter = await usdc.balanceOf(alice.address);

    expect(balAfter - balBefore).to.equal(betAmount);
  });

  it("non-winner cannot claim payout", async function () {
    const { pool, usdc, owner, oracle, alice, bob } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);

    const betAmount = 100_000_000n;
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    await pool.connect(alice).placeBet(matchId, true, betAmount);
    await usdc.connect(bob).approve(await pool.getAddress(), betAmount);
    await pool.connect(bob).placeBet(matchId, false, betAmount);

    // Resolve: player1 won
    await pool.connect(oracle).resolveMatch(matchId, true, 15n);

    // Bob bet on player2 – not a winner
    const bobBetId = 1n;
    expect(await pool.isBetWinner(bobBetId)).to.be.false;
    await expect(pool.connect(bob).claimPayout(bobBetId)).to.be.revertedWith(
      "BettingPool: not a winner"
    );
  });

  it("cannot bet after match has started", async function () {
    const { pool, usdc, owner, alice } = await deployFixture();
    const { matchId, startTime } = await createOpenMatch(pool, owner);

    // Fast-forward past startTime
    await time.increaseTo(startTime + 1n);

    const betAmount = 10_000_000n;
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    await expect(
      pool.connect(alice).placeBet(matchId, true, betAmount)
    ).to.be.revertedWith("BettingPool: match started");
  });

  it("cannot place bet on non-existent match", async function () {
    const { pool, usdc, alice } = await deployFixture();
    const betAmount = 10_000_000n;
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    // Non-existent match has default values: status=Open, startTime=0
    // block.timestamp > 0, so it reverts with "match started"
    await expect(
      pool.connect(alice).placeBet(999n, true, betAmount)
    ).to.be.reverted;
  });

  it("only oracle can resolve match", async function () {
    const { pool, owner, alice } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);
    await expect(
      pool.connect(alice).resolveMatch(matchId, true, 0n)
    ).to.be.revertedWith("BettingPool: not oracle");
  });

  it("platform fee is deducted from payout", async function () {
    const { pool, usdc, owner, oracle, alice, bob } = await deployFixture();
    const { matchId } = await createOpenMatch(pool, owner);

    const betAmount = 100_000_000n; // 100 USDC each
    await usdc.connect(alice).approve(await pool.getAddress(), betAmount);
    await pool.connect(alice).placeBet(matchId, true, betAmount);
    await usdc.connect(bob).approve(await pool.getAddress(), betAmount);
    await pool.connect(bob).placeBet(matchId, false, betAmount);

    await pool.connect(oracle).resolveMatch(matchId, true, 15n);

    const aliceBalBefore = await usdc.balanceOf(alice.address);
    await pool.connect(alice).claimPayout(0n);
    const aliceBalAfter = await usdc.balanceOf(alice.address);

    const payout = aliceBalAfter - aliceBalBefore;
    // Total = 200, fee = 2% of 100 (losing pool) = 2, prize = 198
    // Alice owns all of the winning pool, so payout = 198
    expect(payout).to.equal(198_000_000n);
  });
});
