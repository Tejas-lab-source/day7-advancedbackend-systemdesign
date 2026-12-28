// Every number on the page comes from here: bytes are measured in the browser,
// and the SQL count is read from the X-SQL-Count header that the server sends.

export type Stats = { requests: number; bytes: number; sql: number };

async function measuredFetch(url: string, init?: RequestInit) {
  // no-store: a cached answer would make the numbers look better than a first visit.
  const response = await fetch(url, { ...init, cache: "no-store" });
  const body = await response.arrayBuffer();
  const stats: Stats = {
    requests: 1,
    bytes: body.byteLength,
    sql: Number(response.headers.get("x-sql-count") ?? 0),
  };
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error(`Server answered ${response.status} without JSON`);
  return { status: response.status, json: JSON.parse(new TextDecoder().decode(body)), stats };
}

export type GraphqlResult<Data> = {
  status: number;
  data?: Data;
  errors?: { message: string }[];
  stats: Stats;
};

export async function graphql<Data>(
  query: string,
  variables: Record<string, unknown> = {},
  dataloader = true,
): Promise<GraphqlResult<Data>> {
  const { status, json, stats } = await measuredFetch("/graphql", {
    method: "POST",
    headers: { "content-type": "application/json", "x-dataloader": dataloader ? "on" : "off" },
    body: JSON.stringify({ query, variables }),
  });
  return { status, data: json.data, errors: json.errors, stats };
}

/** For screens that need the data: turns a GraphQL error into a normal exception. */
export async function graphqlData<Data>(query: string, variables?: Record<string, unknown>) {
  const result = await graphql<Data>(query, variables);
  if (result.errors || !result.data) throw new Error(result.errors?.[0]?.message ?? "No data");
  return { data: result.data, stats: result.stats };
}

/** Sends all calls at the same time, like a good REST client does. */
export async function restAll(paths: string[]) {
  const results = await Promise.all(paths.map((path) => measuredFetch(path)));
  const failed = results.find((r) => r.status !== 200);
  if (failed) throw new Error(failed.json.error ?? `HTTP ${failed.status}`);
  const stats = results.reduce<Stats>(
    (sum, { stats }) => ({
      requests: sum.requests + stats.requests,
      bytes: sum.bytes + stats.bytes,
      sql: sum.sql + stats.sql,
    }),
    { requests: 0, bytes: 0, sql: 0 },
  );
  return { bodies: results.map((r) => r.json), stats };
}
