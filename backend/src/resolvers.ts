import { GraphQLError } from "graphql";
import { createPubSub } from "graphql-yoga";
import type { RequestDb } from "./db.ts";
import { createLoaders, type Loaders } from "./loaders.ts";
import { log } from "./log.ts";
import * as queries from "./queries.ts";

// A resolver is a function that fetches the value of one field.
// Fields such as Developer.name need no resolver: GraphQL reads parent.name by default.

export type Context = { db: RequestDb; loaders: Loaders; loaderEnabled: boolean };

// In memory: it reaches only the clients connected to this one server process.
// With many servers, replace it with Redis or another shared broker.
export const pubSub = createPubSub<{ projectAdded: [project: queries.Project] }>();

const MAX_PAGE_SIZE = 50;
const MAX_INT = 2_147_483_647; // largest value of a Postgres INT column

function badInput(message: string) {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

function toId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > MAX_INT) throw badInput(`"${value}" is not a valid id`);
  return id;
}

function checkPageSize(first: number): number {
  if (first < 1 || first > MAX_PAGE_SIZE) throw badInput(`"first" must be from 1 to ${MAX_PAGE_SIZE}`);
  return first;
}

function checkText(name: string, value: string, maxLength: number): string {
  const text = value.trim();
  if (!text || text.length > maxLength) throw badInput(`${name} must have 1 to ${maxLength} characters`);
  return text;
}

// Clients should treat the cursor as an opaque string, so we can change its content later.
const encodeCursor = (id: number) => Buffer.from(`dev:${id}`).toString("base64url");
const decodeCursor = (cursor: string) =>
  toId(Buffer.from(cursor, "base64url").toString().replace(/^dev:/, ""));

type FirstArg = { first: number };
type AddProjectArgs = {
  input: { developerId: string; title: string; summary: string; skillIds: string[] };
};

export const resolvers = {
  Query: {
    developer: (_: unknown, args: { id: string }, ctx: Context) =>
      ctx.loaders.developerById.load(toId(args.id)),

    developers: async (_: unknown, args: FirstArg & { after?: string | null }, ctx: Context) => {
      const first = checkPageSize(args.first);
      const afterId = args.after ? decodeCursor(args.after) : 0;
      // Ask for one extra row. If it exists, there is a next page, and we need no COUNT query.
      const rows = await queries.developersPage(ctx.db, first + 1, afterId);
      const nodes = rows.slice(0, first);
      const last = nodes.at(-1);
      return {
        nodes,
        pageInfo: { endCursor: last ? encodeCursor(last.id) : null, hasNextPage: rows.length > first },
      };
    },
  },

  Developer: {
    skills: (dev: queries.Developer, _: unknown, ctx: Context) =>
      ctx.loaders.skillsByDeveloper.load(dev.id),
    projects: (dev: queries.Developer, args: FirstArg, ctx: Context) =>
      ctx.loaders.projectsByDeveloper(checkPageSize(args.first)).load(dev.id),
    experience: (dev: queries.Developer, _: unknown, ctx: Context) =>
      ctx.loaders.experienceByDeveloper.load(dev.id),
    posts: (dev: queries.Developer, args: FirstArg, ctx: Context) =>
      ctx.loaders.postsByDeveloper(checkPageSize(args.first)).load(dev.id),
  },

  Project: {
    // This looks innocent, but it runs once per project. Without DataLoader, that is the N+1 problem.
    skills: (project: queries.Project, _: unknown, ctx: Context) =>
      ctx.loaders.skillsByProject.load(project.id),
    developer: (project: queries.Project, _: unknown, ctx: Context) =>
      ctx.loaders.developerById.load(project.developerId),
  },

  Mutation: {
    // No login in this demo. A real API must check who is allowed to add a project.
    addProject: async (_: unknown, { input }: AddProjectArgs, ctx: Context) => {
      const newProject = {
        developerId: toId(input.developerId),
        title: checkText("title", input.title, 80),
        summary: checkText("summary", input.summary, 300),
        skillIds: input.skillIds.map(toId),
      };
      const project = await queries.insertProject(ctx.db, newProject).catch((error) => {
        // 23503 = foreign key violation in Postgres
        if (error.code === "23503") throw badInput("Unknown developerId or skillId");
        throw error;
      });
      log("PUBSUB", `projectAdded id=${project.id} "${project.title}"`);
      pubSub.publish("projectAdded", project);
      return project;
    },
  },

  Subscription: {
    projectAdded: {
      subscribe: () => pubSub.subscribe("projectAdded"),
      resolve: (project: queries.Project, _: unknown, ctx: Context) => {
        // A subscription can stay open for hours. Fresh loaders for each event avoid old cached data.
        ctx.loaders = createLoaders(ctx.db, ctx.loaderEnabled);
        return project;
      },
    },
  },
};
