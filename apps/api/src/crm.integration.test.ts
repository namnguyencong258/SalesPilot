import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import app from "./app.js";

/** Run against a real DB in CI, or locally with `RUN_INTEGRATION_TESTS=1` after migrate + seed. */
const runIntegration =
  process.env.CI === "true" || process.env.RUN_INTEGRATION_TESTS === "1";

describe.skipIf(!runIntegration)("CRM API (integration)", () => {
  let accessToken: string;

  beforeAll(async () => {
    const res = await request(app).post("/api/v1/auth/login").send({
      email: "admin@crm.local",
      password: "Admin123!",
    });
    expect(res.status).toBe(200);
    expect(res.body.data?.accessToken).toBeDefined();
    accessToken = res.body.data.accessToken as string;
  });

  it("returns summary for authenticated user", async () => {
    const res = await request(app)
      .get("/api/v1/crm/summary")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
  });

  it("exports audit logs as CSV", async () => {
    const res = await request(app)
      .get("/api/v1/crm/audit-logs/export")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.text).toContain("id,createdAt,action");
  });
});
