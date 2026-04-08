import hre from "hardhat";

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  // Deploy mock USDC (local dev only; use real USDC address on testnets/mainnet)
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const usdc = await MockUSDC.deploy();
  await usdc.waitForDeployment();
  console.log("MockUSDC deployed to:", await usdc.getAddress());

  // Use deployer as oracle for dev; replace with actual oracle address
  const oracleAddress = process.env.ORACLE_ADDRESS || deployer.address;

  const BettingPool = await hre.ethers.getContractFactory("BettingPool");
  const pool = await BettingPool.deploy(await usdc.getAddress(), oracleAddress);
  await pool.waitForDeployment();
  console.log("BettingPool deployed to:", await pool.getAddress());

  console.log("\nAdd these to your .env:");
  console.log(`NEXT_PUBLIC_USDC_ADDRESS=${await usdc.getAddress()}`);
  console.log(`NEXT_PUBLIC_BETTING_POOL_ADDRESS=${await pool.getAddress()}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
