import mongoose from "mongoose";
import { describe, it, expect } from "vitest";
import Todo from "../src/modules/todo/todo.model.js";
import JournalEntry from "../src/models/JournalEntry.js";
import { computeWorkspaceAnalytics } from "../src/modules/analysis/analysis.service.js";

describe("computeWorkspaceAnalytics Service", () => {
  it("returns zeroed baseline metrics when user has no activity", async () => {
    const userId = new mongoose.Types.ObjectId();
    const result = await computeWorkspaceAnalytics(userId, "week");

    expect(result.range).toBe("week");
    expect(result.summary.totalCreated).toBe(0);
    expect(result.summary.completionRate).toBe(0);
    expect(result.summary.northStarSuccessRate).toBe(0);
    expect(result.mindset.dominantMood).toBe("neutral");
    expect(result.spatialDistribution).toEqual({ today: 0, week: 0, later: 0 });
    expect(result.timeline).toHaveLength(7);
  });

  it("accurately computes completion rates, spatial burden, and mood distribution", async () => {
    const userId = new mongoose.Types.ObjectId();
    const now = new Date();

    // Create 2 completed pinned todos & 2 pending todos across horizons
    await Todo.create([
      {
        userId,
        title: "Pinned Done",
        horizonType: "today",
        status: "completed",
        isPinned: true,
        completedAt: now,
      },
      {
        userId,
        title: "Pinned Open",
        horizonType: "today",
        status: "pending",
        isPinned: true,
      },
      {
        userId,
        title: "Weekly Task",
        horizonType: "week",
        status: "pending",
        isPinned: false,
      },
      {
        userId,
        title: "Later Task",
        horizonType: "later",
        status: "pending",
        isPinned: false,
      },
    ]);

    // Create 2 published journal entries and 1 draft (draft should be ignored)
    await JournalEntry.create([
      {
        userId,
        title: "Morning Entry",
        content: {
          encryptedData: "mocked_encrypted_hex_1",
          iv: "mocked_iv_hex_1",
        },
        mood: "grateful",
        category: "personal",
        wordCount: 120,
        isDraft: false,
      },
      {
        userId,
        title: "Evening Entry",
        content: {
          encryptedData: "mocked_encrypted_hex_2",
          iv: "mocked_iv_hex_2",
        },
        mood: "grateful",
        category: "work",
        wordCount: 180,
        isDraft: false,
      },
      {
        userId,
        title: "Unfinished Draft",
        content: {
          encryptedData: "mocked_encrypted_hex_3",
          iv: "mocked_iv_hex_3",
        },
        mood: "anxious",
        category: "personal",
        wordCount: 50,
        isDraft: true,
      },
    ]);

    const result = await computeWorkspaceAnalytics(userId, "month");

    expect(result.range).toBe("month");
    expect(result.timeline).toHaveLength(30);
    expect(result.summary.totalCreated).toBe(4);
    expect(result.summary.totalCompleted).toBe(1);
    expect(result.summary.completionRate).toBe(25);
    expect(result.summary.northStarSuccessRate).toBe(50);
    expect(result.spatialDistribution).toEqual({
      today: 1,
      week: 1,
      later: 1,
    });
    expect(result.mindset.journalCount).toBe(2);
    expect(result.mindset.dominantMood).toBe("grateful");
    expect(result.mindset.averageWordCount).toBe(150);
  });
});
