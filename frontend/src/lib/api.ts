import axios from "axios";
import { GameMatch } from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const api = axios.create({ baseURL: API_BASE });

export const matchesApi = {
  getOpen: () => api.get<GameMatch[]>("/api/matches").then((r) => r.data),
  getAll:  () => api.get<GameMatch[]>("/api/matches/all").then((r) => r.data),
  getById: (id: string) =>
    api.get<GameMatch>(`/api/matches/${id}`).then((r) => r.data),
};
