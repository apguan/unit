import request from "supertest";
import app from "../index";
import { matchService } from "../services/matchService";

const BASE_MATCH = {
  gameType: "LOL",
  externalMatchId: "NA1_123",
  player1: "faker",
  player2: "caps",
  requirementType: "MIN_KILLS",
  requirementThreshold: 5,
  startTime: Math.floor(Date.now() / 1000) + 3600,
  endTime: Math.floor(Date.now() / 1000) + 7200,
};

beforeEach(() => {
  matchService._clear();
});

describe("GET /health", () => {
  it("returns 200 ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("Matches API", () => {
  it("POST /api/matches creates a match", async () => {
    const res = await request(app).post("/api/matches").send(BASE_MATCH);
    expect(res.status).toBe(201);
    expect(res.body.gameType).toBe("LOL");
    expect(res.body.status).toBe("OPEN");
  });

  it("GET /api/matches returns open matches", async () => {
    await request(app).post("/api/matches").send(BASE_MATCH);
    const res = await request(app).get("/api/matches");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
  });

  it("GET /api/matches/:id returns a specific match", async () => {
    const createRes = await request(app).post("/api/matches").send(BASE_MATCH);
    const matchId = createRes.body.id;
    const res = await request(app).get(`/api/matches/${matchId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(matchId);
  });

  it("GET /api/matches/:id returns 404 for unknown id", async () => {
    const res = await request(app).get("/api/matches/nonexistent");
    expect(res.status).toBe(404);
  });

  it("POST /api/matches returns 400 for invalid payload", async () => {
    const res = await request(app).post("/api/matches").send({ gameType: "INVALID" });
    expect(res.status).toBe(400);
  });

  it("DELETE /api/matches/:id cancels a match", async () => {
    const createRes = await request(app).post("/api/matches").send(BASE_MATCH);
    const matchId = createRes.body.id;
    const res = await request(app).delete(`/api/matches/${matchId}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("CANCELLED");
  });

  it("GET /api/matches/all returns all matches", async () => {
    await request(app).post("/api/matches").send(BASE_MATCH);
    const createRes = await request(app).post("/api/matches").send({
      ...BASE_MATCH,
      externalMatchId: "NA1_456",
    });
    await request(app).delete(`/api/matches/${createRes.body.id}`);

    const res = await request(app).get("/api/matches/all");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });
});

describe("Bets API", () => {
  it("GET /api/bets/pool/:matchId returns pool info", async () => {
    const createRes = await request(app).post("/api/matches").send(BASE_MATCH);
    const matchId = createRes.body.id;
    const res = await request(app).get(`/api/bets/pool/${matchId}`);
    expect(res.status).toBe(200);
    expect(res.body.matchId).toBe(matchId);
  });

  it("GET /api/bets/pool/:matchId returns 404 for unknown match", async () => {
    const res = await request(app).get("/api/bets/pool/nonexistent");
    expect(res.status).toBe(404);
  });
});

describe("Oracle API", () => {
  it("GET /api/oracle/status returns configuration status", async () => {
    const res = await request(app).get("/api/oracle/status");
    expect(res.status).toBe(200);
    expect(typeof res.body.configured).toBe("boolean");
  });

  it("POST /api/oracle/resolve returns 404 for unknown match", async () => {
    const res = await request(app)
      .post("/api/oracle/resolve")
      .send({ matchId: "nonexistent" });
    expect(res.status).toBe(404);
  });

  it("POST /api/oracle/resolve returns 400 if match has no onChainMatchId", async () => {
    const createRes = await request(app).post("/api/matches").send(BASE_MATCH);
    const matchId = createRes.body.id;

    const res = await request(app)
      .post("/api/oracle/resolve")
      .send({ matchId, override: { player1Won: true, player1MetricValue: 10 } });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("on-chain");
  });
});
