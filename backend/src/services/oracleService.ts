import { ethers } from "ethers";

// Minimal ABI for the oracle's resolveMatch function
const POOL_ABI = [
  "function resolveMatch(uint256 matchId, bool player1Won, uint256 player1MetricValue) external",
];

/**
 * OracleService submits resolved match results to the BettingPool contract
 * using the oracle private key.
 */
export const oracleService = {
  getContract() {
    const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
    const privateKey = process.env.ORACLE_PRIVATE_KEY || "";
    const contractAddress = process.env.BETTING_POOL_ADDRESS || "";

    if (!privateKey) throw new Error("ORACLE_PRIVATE_KEY not set");
    if (!contractAddress) throw new Error("BETTING_POOL_ADDRESS not set");

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(privateKey, provider);
    return new ethers.Contract(contractAddress, POOL_ABI, signer);
  },

  async submitResolution(
    onChainMatchId: number,
    player1Won: boolean,
    player1MetricValue: number
  ): Promise<string> {
    const contract = this.getContract();
    const tx = await contract.resolveMatch(
      onChainMatchId,
      player1Won,
      BigInt(player1MetricValue)
    );
    const receipt = await tx.wait();
    return receipt.hash as string;
  },
};
