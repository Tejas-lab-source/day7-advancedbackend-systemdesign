// The failure demo in the terminal. It talks to the running server, so all numbers are real.
import { buildDeepQuery, N_PLUS_ONE_QUERY, WIDE_QUERY } from "../../shared/demo-queries.ts";

const url = process.env.API_URL || `http://localhost:${process.env.PORT || 4000}/graphql`;

async function run(title: string, query: string, dataloader: "on" | "off") {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-dataloader": dataloader },
    body: JSON.stringify({ query }),
  });
  const { errors } = (await response.json()) as { errors?: { message: string }[] };
  console.log(`\n${title}`);
  console.log(`  HTTP status : ${response.status}`);
  console.log(`  SQL queries : ${response.headers.get("x-sql-count")}`);
  console.log(`  result      : ${errors ? `REJECTED - ${errors[0]?.message}` : "ok"}`);
}

await run("1. DataLoader ON", N_PLUS_ONE_QUERY, "on");
await run("2. DataLoader OFF, same query", N_PLUS_ONE_QUERY, "off");
await run("3. Deep abusive query", buildDeepQuery(12), "on");
await run("4. Wide abusive query", WIDE_QUERY, "on");
