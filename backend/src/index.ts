import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import { matchesRouter } from "./routes/matches";
import { betsRouter } from "./routes/bets";
import { oracleRouter } from "./routes/oracle";

dotenv.config({ path: "../.env" });

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
  })
);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/matches", matchesRouter);
app.use("/api/bets", betsRouter);
app.use("/api/oracle", oracleRouter);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

export default app;
