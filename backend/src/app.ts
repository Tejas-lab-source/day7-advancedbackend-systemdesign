import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import type pg from "pg";
import { RequestDb } from "./db.ts";
import { yoga } from "./graphql.ts";
import { log } from "./log.ts";
import { rest } from "./rest.ts";

const UI_FOLDER = fileURLToPath(new URL("../../frontend/dist", import.meta.url));

export function createApp(pool: pg.Pool) {
  const app = express();
  app.disable("x-powered-by");

  app.get("/health", async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "database unavailable" });
    }
  });

  // REST and GraphQL both get a fresh SQL counter for each request, and one summary log line.
  app.use(["/api", "/graphql"], (req, res, next) => {
    const db = new RequestDb(pool);
    res.locals.db = db;
    const path = req.originalUrl.split("?")[0];
    res.on("finish", () => {
      const isGraphql = path === "/graphql";
      const loader = isGraphql ? ` dataloader=${req.get("x-dataloader") === "off" ? "OFF" : "on"}` : "";
      log(isGraphql ? "GRAPHQL" : "REST", `${req.method} ${path} -> ${res.statusCode} sql=${db.sqlCount}${loader}`);
    });
    next();
  });

  app.use("/api", rest);
  app.all("/graphql", (req, res) => yoga(req, res));
  app.use(express.static(UI_FOLDER));

  app.use((error: Error, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    log("REST", `error: ${error.message}`);
    res.status(500).json({ error: "Internal server error" }); // hide details from the client
  });

  return app;
}
