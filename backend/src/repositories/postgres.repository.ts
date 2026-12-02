import { Pool, type PoolClient } from "pg";
import type { DatabaseState } from "../types.js";
import type { HotelRepository } from "./repository.js";

/**
 * Durable single-hotel state repository.
 *
 * A row lock serializes mutations across API processes, so booking overlap checks
 * and multi-step hotel operations remain atomic even when the API is scaled out.
 */
export class PostgresHotelRepository implements HotelRepository {
  private readonly pool: Pool;
  private readonly ready: Promise<void>;
  private readonly defaults: DatabaseState;

  constructor(seed: DatabaseState, connectionString: string) {
    this.defaults = structuredClone(seed);
    this.pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
    });
    this.ready = this.initialize(seed);
  }

  private async initialize(seed: DatabaseState): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS stayflow_state (
        id SMALLINT PRIMARY KEY CHECK (id = 1),
        state JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.pool.query(
      "INSERT INTO stayflow_state (id, state) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING",
      [JSON.stringify(seed)],
    );
  }

  private normalize(stored: Partial<DatabaseState>): DatabaseState {
    return {
      ...structuredClone(this.defaults),
      ...stored,
      settings: { ...this.defaults.settings, ...(stored.settings || {}) },
      roomBlocks: stored.roomBlocks || [],
    };
  }

  private async stateFrom(client: PoolClient): Promise<DatabaseState> {
    const result = await client.query<{ state: DatabaseState }>(
      "SELECT state FROM stayflow_state WHERE id = 1 FOR UPDATE",
    );
    if (!result.rows[0]) throw new Error("STAYFLOW database state row is missing");
    return this.normalize(result.rows[0].state as Partial<DatabaseState>);
  }

  async readState(): Promise<DatabaseState> {
    await this.ready;
    const result = await this.pool.query<{ state: DatabaseState }>(
      "SELECT state FROM stayflow_state WHERE id = 1",
    );
    if (!result.rows[0]) throw new Error("STAYFLOW database state row is missing");
    return structuredClone(result.rows[0].state);
  }

  async writeState(next: DatabaseState): Promise<void> {
    await this.ready;
    await this.pool.query(
      "UPDATE stayflow_state SET state = $1::jsonb, updated_at = NOW() WHERE id = 1",
      [JSON.stringify(next)],
    );
  }

  async transaction<T>(work: (state: DatabaseState) => T | Promise<T>): Promise<T> {
    await this.ready;
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const draft = await this.stateFrom(client);
      const result = await work(draft);
      await client.query(
        "UPDATE stayflow_state SET state = $1::jsonb, updated_at = NOW() WHERE id = 1",
        [JSON.stringify(draft)],
      );
      await client.query("COMMIT");
      return structuredClone(result);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
