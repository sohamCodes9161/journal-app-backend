import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../src/app.js";
import JournalEntry from "../src/models/JournalEntry.js";

async function getAuthHeader() {
  const user = {
    username: `journal_${Date.now().toString().slice(-6)}`,
    email: `journal_${Date.now()}@test.com`,
    password: "Password123!",
  };

  await request(app).post("/api/v1/auth/register").send(user);
  const loginRes = await request(app).post("/api/v1/auth/login").send({
    email: user.email,
    password: user.password,
  });

  return `Bearer ${loginRes.body.data.accessToken}`;
}

describe("Journals API (/api/v1/journals)", () => {
  it("blocks unauthenticated requests", async () => {
    const res = await request(app).get("/api/v1/journals");
    expect(res.status).toBe(401);
  });

  it("rejects invalid mood enum or missing title", async () => {
    const authHeader = await getAuthHeader();

    const res = await request(app)
      .post("/api/v1/journals")
      .set("Authorization", authHeader)
      .send({
        title: "",
        mood: "invalid-mood",
        content: { type: "doc", content: [] },
      });

    expect(res.status).toBe(400);
  });

  it("encrypts journal content at rest and supports full CRUD lifecycle", async () => {
    const authHeader = await getAuthHeader();

    const sampleContent = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Private reflection secret text." }],
        },
      ],
    };

    // 1. Create
    const createRes = await request(app)
      .post("/api/v1/journals")
      .set("Authorization", authHeader)
      .send({
        title: "Deep Focus Session",
        content: sampleContent,
        mood: "grateful",
        category: "work",
        tags: ["ci", "testing"],
        styleSettings: {
          themePreset: "midnight-ink",
          layoutWidth: "max-w-5xl",
        },
      });
    if (createRes.status !== 201) {
      throw new Error(
        `POST /api/v1/journals failed with ${createRes.status}: ${JSON.stringify(createRes.body)}`
      );
    }
    expect(createRes.status).toBe(201);

    // Fetch raw MongoDB record to verify AES-256-CBC encryption at rest
    const rawDoc = await JournalEntry.findOne({
      title: "Deep Focus Session",
    }).lean();
    expect(rawDoc).not.toBeNull();
    expect(rawDoc.content.encryptedData).toBeDefined();
    expect(rawDoc.content.iv).toBeDefined();
    expect(rawDoc.content.encryptedData).not.toContain(
      "Private reflection secret text."
    );

    const journalId =
      createRes.body.data?._id ||
      createRes.body.data?.id ||
      rawDoc._id.toString();

    // 2. List
    const listRes = await request(app)
      .get("/api/v1/journals")
      .set("Authorization", authHeader);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data.journals)).toBe(true);

    // 3. Get Single (decrypted)
    const singleRes = await request(app)
      .get(`/api/v1/journals/${journalId}`)
      .set("Authorization", authHeader);
    expect(singleRes.status).toBe(200);
    expect(singleRes.body.data.title).toBe("Deep Focus Session");

    // 4. Update
    const updateRes = await request(app)
      .patch(`/api/v1/journals/${journalId}`)
      .set("Authorization", authHeader)
      .send({
        title: "Updated Reflection Title",
        mood: "reflective",
      });
    expect(updateRes.status).toBe(200);

    // 5. Delete
    const deleteRes = await request(app)
      .delete(`/api/v1/journals/${journalId}`)
      .set("Authorization", authHeader);
    expect(deleteRes.status).toBe(200);
  });
});
