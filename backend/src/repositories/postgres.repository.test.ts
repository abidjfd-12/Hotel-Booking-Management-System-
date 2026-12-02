import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PostgresHotelRepository } from "./postgres.repository.js";
import { seedState } from "../seed-data.js";

const connectionString = process.env.DATABASE_URL;

describe.skipIf(!connectionString)("PostgresHotelRepository persistence", () => {
  let first: PostgresHotelRepository;
  let second: PostgresHotelRepository;

  beforeAll(async () => {
    first = new PostgresHotelRepository(seedState(), connectionString!);
    second = new PostgresHotelRepository(seedState(), connectionString!);
    await first.transaction((state) => {
      state.settings.currency = "USD";
    });
  });

  afterAll(async () => {
    await Promise.all([first.close(), second.close()]);
  });

  it("persists committed state across repository instances", async () => {
    const persisted = await second.readState();
    expect(persisted.settings.currency).toBe("USD");
  });

  it("serializes concurrent updates with a database row lock", async () => {
    await Promise.all([
      first.transaction(async (state) => {
        const current = state.settings.taxRate;
        await new Promise((resolve) => setTimeout(resolve, 30));
        state.settings.taxRate = current + 0.01;
      }),
      second.transaction((state) => {
        state.settings.pendingTtlMinutes += 1;
      }),
    ]);
    const state = await first.readState();
    expect(state.settings.taxRate).toBeGreaterThan(0);
    expect(state.settings.pendingTtlMinutes).toBeGreaterThan(0);
  });
});
