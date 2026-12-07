import request from "supertest";
import mongoose from "mongoose";
import { describe, it, expect, vi, beforeEach } from "vitest";
import app from "../src/app.js";
import Todo from "../src/modules/todo/todo.model.js";
import JournalEntry from "../src/models/JournalEntry.js";
import { computeWorkspaceAnalytics } from "../src/modules/analysis/analysis.service.js";

describe("Backend API & Services", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 404 for unknown routes", async () => {
    const res = await request(app).get("/api/v1/unknown");
    expect(res.status).toBe(404);
  });

  it("blocks unauthenticated requests to protected routes", async () => {
    const res = await request(app).get("/api/v1/todos");
    expect(res.status).toBe(401);
  });

  it("rejects invalid register input", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "A",
      email: "invalid",
      password: "123",
    });
    expect(res.status).toBe(400);
  });

  it("computes baseline analytics when user has no data", async () => {
    vi.spyOn(Todo, "aggregate").mockResolvedValue([]);
    vi.spyOn(JournalEntry, "aggregate").mockResolvedValue([]);

    const result = await computeWorkspaceAnalytics(
      new mongoose.Types.ObjectId(),
      "week"
    );

    expect(result.summary.completionRate).toBe(0);
    expect(result.timeline).toHaveLength(7);
  });
});
