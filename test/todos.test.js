import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../src/app.js";

async function createAuthenticatedUser() {
  const user = {
    username: `todo_${Date.now().toString().slice(-6)}`,
    email: `todo_${Date.now()}@test.com`,
    password: "Password123!",
  };

  await request(app).post("/api/v1/auth/register").send(user);
  const loginRes = await request(app).post("/api/v1/auth/login").send({
    email: user.email,
    password: user.password,
  });

  // Support either JSON accessToken or Set-Cookie header (strip Secure flag for HTTP test)
  const token =
    loginRes.body?.data?.accessToken ||
    loginRes.body?.accessToken ||
    loginRes.headers["set-cookie"]?.[0]?.split(";")[0]?.split("=")[1];

  return token;
}

describe("Todos API (/api/v1/todos)", () => {
  it("blocks unauthenticated requests", async () => {
    const res = await request(app).get("/api/v1/todos");
    expect(res.status).toBe(401);
  });

  it("creates, lists, updates, and deletes an intention", async () => {
    const token = await createAuthenticatedUser();
    const authHeader = `Bearer ${token}`;

    // 1. Create
    const createRes = await request(app)
      .post("/api/v1/todos")
      .set("Authorization", authHeader)
      .send({
        title: "Ship Backend CI",
        horizonType: "today",
        isPinned: true,
      });
    expect([200, 201]).toContain(createRes.status);
    const todoId = createRes.body.data?._id || createRes.body.data?.id;
    expect(todoId).toBeDefined();

    // 2. List
    const listRes = await request(app)
      .get("/api/v1/todos")
      .set("Authorization", authHeader);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.length).toBe(1);

    // 3. Update (mark completed)
    const updateRes = await request(app)
      .patch(`/api/v1/todos/${todoId}`)
      .set("Authorization", authHeader)
      .send({ status: "completed" });
    expect(updateRes.status).toBe(200);

    // 4. Delete
    const deleteRes = await request(app)
      .delete(`/api/v1/todos/${todoId}`)
      .set("Authorization", authHeader);
    expect(deleteRes.status).toBe(200);
  });
});
