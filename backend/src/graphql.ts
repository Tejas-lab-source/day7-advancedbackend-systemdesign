import { readFileSync } from "node:fs";
import type { Request, Response } from "express";
import { getOperationAST, GraphQLError, type ExecutionArgs } from "graphql";
import { createSchema, createYoga, type Plugin } from "graphql-yoga";
import { config } from "./config.ts";
import { checkLimits } from "./limits.ts";
import { createLoaders } from "./loaders.ts";
import { log } from "./log.ts";
import { resolvers, type Context } from "./resolvers.ts";

type ServerContext = { req: Request; res: Response };

const typeDefs = readFileSync(new URL("./schema.graphql", import.meta.url), "utf8");
export const schema = createSchema<ServerContext & Context>({ typeDefs, resolvers });

const nameOf = (args: ExecutionArgs) =>
  getOperationAST(args.document, args.operationName)?.name?.value ?? "(no name)";

// Runs after the query is parsed and validated, but before any resolver.
// Why not a validation rule? Yoga caches validation by query text. The cost also depends on the
// variables, so a cached "ok" for first=1 would wrongly let first=50 through.
const limitsPlugin: Plugin<Context> = {
  onExecute: ({ args, setResultAndStopExecution }) => {
    const rejected = rejectIfOverLimit(args);
    if (rejected) setResultAndStopExecution({ errors: [rejected] });
  },
  onSubscribe: ({ args, setResultAndStopExecution }) => {
    const rejected = rejectIfOverLimit(args);
    if (rejected) setResultAndStopExecution({ errors: [rejected] });
  },
};

function rejectIfOverLimit(args: ExecutionArgs): GraphQLError | null {
  try {
    const { depth, cost } = checkLimits(
      {
        schema: args.schema,
        document: args.document,
        variables: args.variableValues ?? {},
        operationName: args.operationName,
      },
      config,
    );
    log("GRAPHQL", `${nameOf(args)} accepted: depth ${depth}/${config.maxDepth}, cost ${cost}/${config.maxCost}`);
    return null;
  } catch (error) {
    if (!(error instanceof GraphQLError)) throw error;
    log("LIMIT", `${nameOf(args)} REJECTED before it ran: ${error.message}`);
    return error;
  }
}

// Sends the real SQL count to the client in a header, so it does not change the body size.
const sqlCountPlugin: Plugin<Context, ServerContext> = {
  onResponse: ({ response, serverContext }) => {
    const db = serverContext?.res.locals.db;
    if (db) response.headers.set("X-SQL-Count", String(db.sqlCount));
  },
};

export const yoga = createYoga<ServerContext, Context>({
  schema,
  cors: false, // the page is served from the same address, so other sites need no access
  logging: "warn", // hide Yoga's own request logs, because app.ts already prints one line per request
  plugins: [limitsPlugin, sqlCountPlugin],
  // This function runs for every request. That is how each request gets its own loaders.
  context: ({ req, res }) => {
    // Demo switch only. A real API would not let a client turn this off.
    const loaderEnabled = req.get("x-dataloader") !== "off";
    const db = res.locals.db;
    return { db, loaderEnabled, loaders: createLoaders(db, loaderEnabled) };
  },
});
