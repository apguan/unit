"use client";

import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { parseUnits } from "viem";
import { BETTING_POOL_ABI, ERC20_ABI } from "@/lib/contracts";

const POOL_ADDRESS = (process.env.NEXT_PUBLIC_BETTING_POOL_ADDRESS || "") as `0x${string}`;
const USDC_ADDRESS = (process.env.NEXT_PUBLIC_USDC_ADDRESS || "") as `0x${string}`;

/** Fetch on-chain pool totals for a match */
export function usePoolTotals(onChainMatchId: bigint | undefined) {
  return useReadContract({
    address: POOL_ADDRESS,
    abi: BETTING_POOL_ABI,
    functionName: "getPoolTotals",
    args: onChainMatchId !== undefined ? [onChainMatchId] : undefined,
    query: { enabled: onChainMatchId !== undefined },
  });
}

/** Fetch user's bet IDs */
export function useUserBets() {
  const { address } = useAccount();
  return useReadContract({
    address: POOL_ADDRESS,
    abi: BETTING_POOL_ABI,
    functionName: "getUserBets",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
}

/** Fetch a single bet */
export function useBet(betId: bigint | undefined) {
  return useReadContract({
    address: POOL_ADDRESS,
    abi: BETTING_POOL_ABI,
    functionName: "getBet",
    args: betId !== undefined ? [betId] : undefined,
    query: { enabled: betId !== undefined },
  });
}

/** Check if a bet is a winner */
export function useIsBetWinner(betId: bigint | undefined) {
  return useReadContract({
    address: POOL_ADDRESS,
    abi: BETTING_POOL_ABI,
    functionName: "isBetWinner",
    args: betId !== undefined ? [betId] : undefined,
    query: { enabled: betId !== undefined },
  });
}

/** USDC balance for current user */
export function useUsdcBalance() {
  const { address } = useAccount();
  return useReadContract({
    address: USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
}

/** Place a bet: approve USDC then call placeBet */
export function usePlaceBet() {
  const { writeContractAsync, isPending, data: txHash, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const approve = async (amountUsdc: number) => {
    const amount = parseUnits(String(amountUsdc), 6);
    return writeContractAsync({
      address: USDC_ADDRESS,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [POOL_ADDRESS, amount],
    });
  };

  const placeBet = async (onChainMatchId: bigint, onPlayer1: boolean, amountUsdc: number) => {
    const amount = parseUnits(String(amountUsdc), 6);
    return writeContractAsync({
      address: POOL_ADDRESS,
      abi: BETTING_POOL_ABI,
      functionName: "placeBet",
      args: [onChainMatchId, onPlayer1, amount],
    });
  };

  return { approve, placeBet, isPending, isConfirming, isSuccess, txHash, error };
}

/** Claim payout for a bet */
export function useClaimPayout() {
  const { writeContractAsync, isPending, data: txHash, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const claim = (betId: bigint) =>
    writeContractAsync({
      address: POOL_ADDRESS,
      abi: BETTING_POOL_ABI,
      functionName: "claimPayout",
      args: [betId],
    });

  return { claim, isPending, isConfirming, isSuccess, txHash, error };
}
