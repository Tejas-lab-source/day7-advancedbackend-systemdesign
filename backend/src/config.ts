// All settings in one place. Every value has a default for local use.
function positiveInt(name: string, fallback: number): number {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive whole number`);
  }
  return value;
}

export const config = {
  port: positiveInt("PORT", 4000),
  databaseUrl:
    process.env.DATABASE_URL || "postgres://portfolio:local_demo_only@localhost:5433/portfolio",
  maxDepth: positiveInt("MAX_DEPTH", 8),
  maxCost: positiveInt("MAX_COST", 1000),
  logSql: process.env.LOG_SQL !== "false",
};
