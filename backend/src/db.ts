import pg from "pg";
import { config } from "./config.ts";
import { log } from "./log.ts";

export function createPool(connectionString: string): pg.Pool {
  const pool = new pg.Pool({ connectionString, max: 10 });
  // Without this listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => log("BOOT", `idle database connection lost: ${error.message}`));
  return pool;
}

/**
 * One RequestDb is created for each HTTP request.
 * All reads and writes go through query(), so sqlCount is a real count, not a guess.
 */
export class RequestDb {
  sqlCount = 0;
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  async query<Row extends pg.QueryResultRow>(
    label: string,
    sql: string,
    values: unknown[],
  ): Promise<Row[]> {
    this.sqlCount += 1;
    if (config.logSql) log("SQL", `#${this.sqlCount} ${label} ${JSON.stringify(values)}`);
    const result = await this.pool.query<Row>(sql, values);
    return result.rows;
  }
}
