import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import type pg from "pg";
import { buildDeepQuery, CARD_QUERY, cardRestPaths, N_PLUS_ONE_QUERY, WIDE_QUERY } from "../../shared/demo-queries.ts";
import { createApp } from "../src/app.ts";
import { config } from "../src/config.ts";
import { createPool, RequestDb } from "../src/db.ts";
import { createLoaders } from "../src/loaders.ts";
import { setupDatabase } from "../src/setup-db.ts";

// These tests use a real Postgres. They create their own database, so your demo data is not touched.
const testDatabase = `portfolio_test_${process.pid}`;
const adminPool = createPool(config.databaseUrl);
let pool: pg.Pool;
let server: Server;
let baseUrl: string;
let queriesSeenByDriver = 0;

before(async () => {
  await adminPool.query(`CREATE DATABASE ${testDatabase}`);
  const url = new URL(config.databaseUrl);
  url.pathname = testDatabase;
  pool = createPool(url.toString());
  await setupDatabase(pool);

  // A second, independent counter at the driver. It proves that X-SQL-Count is honest.
  const realQuery = pool.query.bind(pool) as (...args: unknown[]) => unknown;
  pool.query = ((...args: unknown[]) => {
    queriesSeenByDriver += 1;
    return realQuery(...args);
  }) as typeof pool.query;

  server = createApp(pool).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server?.close();
  server?.closeAllConnections();
  await pool?.end();
  await adminPool.query(`DROP DATABASE IF EXISTS ${testDatabase}`);
  await adminPool.end();
});

async function graphql(query: string, options: { variables?: object; dataloader?: "on" | "off"; othersActive?: boolean } = {}) {
  const seenBefore = queriesSeenByDriver;
  const response = await fetch(`${baseUrl}/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-dataloader": options.dataloader ?? "on" },
    body: JSON.stringify({ query, variables: options.variables }),
  });
  const body = (await response.json()) as { data?: any; errors?: any[] };
  const sql = Number(response.headers.get("x-sql-count"));
  // Skipped when a subscriber runs its own queries at the same moment.
  if (!options.othersActive) assert.equal(sql, queriesSeenByDriver - seenBefore, "X-SQL-Count must equal the real number of queries");
  return { status: response.status, sql, ...body };
}

test("FAILURE DEMO 1: without DataLoader, 3 SQL queries become 41", async () => {
  const on = await graphql(N_PLUS_ONE_QUERY, { dataloader: "on" });
  const off = await graphql(N_PLUS_ONE_QUERY, { dataloader: "off" });
  assert.equal(on.sql, 3);
  assert.equal(off.sql, 1 + 10 + 30);
  assert.equal(on.data.developers.nodes.length, 10);
  assert.deepEqual(on.data, off.data, "the answer is the same, only the work is different");
});

test("FAILURE DEMO 2: abusive queries are rejected with zero SQL", async () => {
  for (const [query, code] of [
    [buildDeepQuery(12), "QUERY_TOO_DEEP"],
    [WIDE_QUERY, "QUERY_TOO_EXPENSIVE"],
  ] as const) {
    const result = await graphql(query);
    assert.equal(result.status, 400);
    assert.equal(result.errors?.[0].extensions.code, code);
    assert.equal(result.data, undefined);
    assert.equal(result.sql, 0);
  }
});

test("a small first request does not open the door for a large one with the same text", async () => {
  const query = "query ($n: Int!) { developers(first: $n) { nodes { projects(first: $n) { title } } } }";
  assert.equal((await graphql(query, { variables: { n: 2 } })).status, 200);
  const large = await graphql(query, { variables: { n: 50 } });
  assert.equal(large.errors?.[0].extensions.code, "QUERY_TOO_EXPENSIVE");
});

test("one GraphQL query returns the same card data as five REST calls", async () => {
  const card = await graphql(CARD_QUERY, { variables: { id: "1" } });
  const responses = await Promise.all(cardRestPaths("1").map((path) => fetch(baseUrl + path)));
  const [developer, skills, projects] = (await Promise.all(responses.map((r) => r.json()))) as any[];
  const restSql = responses.reduce((sum, r) => sum + Number(r.headers.get("x-sql-count")), 0);

  assert.equal(card.data.developer.name, developer.name);
  assert.deepEqual(card.data.developer.skills, skills.map(({ name }: any) => ({ name })));
  assert.deepEqual(card.data.developer.projects.map((p: any) => p.title), projects.map((p: any) => p.title));
  assert.equal(card.sql, restSql, "GraphQL does not save SQL queries here");

  const custom = await (await fetch(`${baseUrl}/api/developers/1/card`)).json();
  assert.deepEqual(custom, card.data.developer, "the custom REST endpoint returns the same fields");
});

test("pages do not repeat or skip developers", async () => {
  const query = `query ($after: String) {
    developers(first: 5, after: $after) { nodes { id } pageInfo { endCursor hasNextPage } }
  }`;
  const ids: string[] = [];
  let after: string | null = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const { data } = await graphql(query, { variables: { after } });
    ids.push(...data.developers.nodes.map((d: any) => d.id));
    ({ endCursor: after, hasNextPage } = data.developers.pageInfo);
  }
  assert.equal(ids.length, 12);
  assert.equal(new Set(ids).size, 12);
});

test("addProject saves the project and tells the subscribers", async () => {
  const abort = new AbortController();
  const subscription = "subscription { projectAdded { title developer { name } skills { name } } }";
  const stream = await fetch(`${baseUrl}/graphql?query=${encodeURIComponent(subscription)}`, {
    headers: { accept: "text/event-stream" },
    signal: abort.signal,
  });

  const mutation = "mutation ($input: AddProjectInput!) { addProject(input: $input) { id title } }";
  const input = { developerId: "2", title: "Test Kettle", summary: "Made by a test", skillIds: ["1", "1"] };
  const added = await graphql(mutation, { variables: { input }, othersActive: true });
  assert.equal(added.data.addProject.title, "Test Kettle");

  let received = "";
  for await (const chunk of stream.body!) {
    received += new TextDecoder().decode(chunk);
    if (received.includes("Test Kettle")) break;
  }
  abort.abort();
  assert.match(received, /"developer":\{"name":"Ada Loopwell"\},"skills":\[\{"name":"TypeScript"\}\]/);

  const { data } = await graphql("{ developer(id: 2) { projects(first: 1) { title } } }");
  assert.equal(data.developer.projects[0].title, "Test Kettle");
});

test("bad input gives a clear error", async () => {
  const mutation = "mutation ($input: AddProjectInput!) { addProject(input: $input) { id } }";
  const valid = { developerId: "1", title: "T", summary: "S" };
  for (const input of [{ ...valid, developerId: "999" }, { ...valid, title: "  " }]) {
    const { errors } = await graphql(mutation, { variables: { input } });
    assert.equal(errors?.[0].extensions.code, "BAD_USER_INPUT");
  }
  const page = await graphql("{ developers(first: -1) { nodes { id } } }");
  assert.equal(page.errors?.[0].extensions.code, "BAD_USER_INPUT");
});

test("each request has its own loaders, so a new request never sees old cached data", async () => {
  const db = new RequestDb(pool);
  const first = createLoaders(db, true);
  const before = await first.developerById.load(3);
  await pool.query("UPDATE developers SET city = 'New Town' WHERE id = 3");

  const sameLoader = await first.developerById.load(3);
  assert.equal(sameLoader?.city, before?.city, "a loader that lives on keeps the old value");

  const nextRequest = await createLoaders(db, true).developerById.load(3);
  assert.equal(nextRequest?.city, "New Town");
});

test("REST can use normal HTTP caching: the second GET is a 304 with no body", async () => {
  const url = `${baseUrl}/api/developers/1`;
  const etag = (await fetch(url)).headers.get("etag")!;
  const second = await fetch(url, { headers: { "if-none-match": etag, "cache-control": "max-age=0" } });
  assert.equal(second.status, 304);
  assert.equal(await second.text(), "");
});

test("health check", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.deepEqual(await response.json(), { status: "ok" });
});
