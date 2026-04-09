import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { authRouter } from "./modules/auth/auth.routes.js";
import { crmRouter } from "./modules/crm/crm.routes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/v1/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      service: "crm-api",
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/crm", crmRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Route not found" },
  });
});

export default app;
