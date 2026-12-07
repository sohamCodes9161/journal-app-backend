import dotenv from "dotenv";
import mongoose from "mongoose";
import { beforeAll, afterEach, afterAll } from "vitest";

dotenv.config();

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: "journal_app_test",
  });
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});
