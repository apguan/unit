"use client";

import { useQuery } from "@tanstack/react-query";
import { matchesApi } from "@/lib/api";

export function useMatches() {
  return useQuery({
    queryKey: ["matches"],
    queryFn: matchesApi.getOpen,
    refetchInterval: 30_000, // refresh every 30 s
  });
}

export function useMatch(id: string) {
  return useQuery({
    queryKey: ["match", id],
    queryFn: () => matchesApi.getById(id),
    enabled: !!id,
  });
}
