import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { createPool } from "./db.ts";
import { log } from "./log.ts";
import { setupDatabase } from "./setup-db.ts";

const pool = createPool(config.databaseUrl);
await setupDatabase(pool);

const server = createApp(pool).listen(config.port, (error) => {
  if (error) throw error;
  log("BOOT", `page     http://localhost:${config.port}`);
  log("BOOT", `GraphQL  http://localhost:${config.port}/graphql`);
  log("BOOT", `limits   depth ${config.maxDepth}, cost ${config.maxCost}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    log("BOOT", "stopping");
    server.close(() => void pool.end());
    // Open subscriptions never finish by themselves, so close them.
    server.closeAllConnections();
  });
}
