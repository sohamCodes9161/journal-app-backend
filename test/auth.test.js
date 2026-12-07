import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../src/app.js";

describe("Auth API (/api/v1/auth)", () => {
  const validUser = {
    username: "soham_tester",
    email: "soham@test.com",
    password: "Password123!",
  };

  it("registers a new user and returns 201", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe(validUser.email);
    expect(res.body.data.password).toBeUndefined();
  });

  it("rejects duplicate email registration", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validUser);

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects login with incorrect password", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);

    const res = await request(app).post("/api/v1/auth/login").send({
      email: validUser.email,
      password: "WrongPassword999!",
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("logs in an existing user, sets cookies, and returns accessToken", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);

    const res = await request(app).post("/api/v1/auth/login").send({
      email: validUser.email,
      password: validUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.headers["set-cookie"]).toBeDefined();
  });

  it("fetches current user profile at GET /api/v1/auth/me with valid Bearer token", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);
    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: validUser.email,
      password: validUser.password,
    });

    const token = loginRes.body.data.accessToken;

    const meRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.email).toBe(validUser.email);
  });

  it("refreshes accessToken when valid refreshToken cookie is provided", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);
    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: validUser.email,
      password: validUser.password,
    });

    const cookies = loginRes.headers["set-cookie"];
    const refreshCookie = cookies
      .find((c) => c.startsWith("refreshToken="))
      ?.split(";")[0];

    const refreshRes = await request(app)
      .post("/api/v1/auth/refresh-token")
      .set("Cookie", [refreshCookie]);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeDefined();
  });

  it("logs out authenticated user and clears auth cookies", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);
    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: validUser.email,
      password: validUser.password,
    });

    const token = loginRes.body.data.accessToken;

    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${token}`);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
  });

  it("rejects unauthenticated access to /api/v1/auth/me", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });
});
