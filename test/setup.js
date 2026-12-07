import dotenv from "dotenv";
import mongoose from "mongoose";
import { beforeAll, afterEach, afterAll } from "vitest";

dotenv.config();

const workerId = process.env.VITEST_POOL_ID || "1";

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: `journal_app_test_${workerId}`,
  });
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
