# Day 07: GraphQL → Developer Portfolio API

Part of my series **21 Days of Advanced Backend & System Design**.

The main idea of GraphQL: **the client asks for exactly the fields it needs, in one request.**

This project shows the same portfolio card built with REST and with GraphQL, and compares them with real numbers.
Then it breaks GraphQL in two ways: the N+1 problem, and an abusive query.

All developers, companies, projects and posts are **simulated data**. Nobody here is real.

## Video and screenshots

<!-- TODO (Tejas): add your video link and screenshots here -->

- Video: _add link here_
- Screenshot, REST vs GraphQL: _add image here_
- Screenshot, N+1 problem: _add image here_
- Screenshot, rejected query: _add image here_

## Architecture

```mermaid
flowchart LR
  UI["React page"]
  subgraph app["Node.js server (one container)"]
    REST["REST routes<br/>/api/..."]
    LIMIT["Depth and cost limits"]
    RES["GraphQL resolvers"]
    DL["DataLoaders<br/>new for each request"]
    SQL["queries.ts + SQL counter"]
    PS["PubSub, in memory"]
  end
  DB[("PostgreSQL")]

  UI -- "5 GET requests" --> REST --> SQL
  UI -- "1 POST /graphql" --> LIMIT
  LIMIT -- "ok" --> RES --> DL --> SQL
  LIMIT -- "too big: 400 error, 0 SQL" --> UI
  RES -- "addProject" --> PS -- "live update (SSE)" --> UI
  SQL --> DB
```

## How to run

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows, macOS) or Docker Engine with the Compose plugin (Linux).
The command is the same on all three systems. Run it in the project folder:

```bash
docker compose up --build
```

Then open **http://localhost:4000**.

- **Windows:** start Docker Desktop first. The command works in PowerShell, Command Prompt and Git Bash.
- **macOS:** start Docker Desktop first. It works on Intel and Apple chips.
- **Linux:** if you see "permission denied", add your user to the `docker` group, or use `sudo`.

You can write your own queries in GraphiQL, at http://localhost:4000/graphql. It loads its page from the internet, so it needs a connection.

Stop with `Ctrl+C`. To delete the database and start fresh:

```bash
docker compose down -v
```

You do not need a `.env` file. To change ports or limits, copy `.env.example` to `.env` and edit it.

## The failure demo

**On the page**

1. Open **2. N+1 problem**. Click **Run the query**. You see **3** SQL queries.
2. Click the switch so it says **DataLoader is OFF**. Run again. You see **41** SQL queries for the same answer.
3. Open **3. Abusive query**. Choose **Deep abusive query** and click **Send this query**. You see **REJECTED**, and **0** SQL queries.

**Or with one command**, while the app is running:

```bash
docker compose exec app npm run demo
```

Real output:

```text
1. DataLoader ON
  HTTP status : 200
  SQL queries : 3
  result      : ok

2. DataLoader OFF, same query
  HTTP status : 200
  SQL queries : 41
  result      : ok

3. Deep abusive query
  HTTP status : 400
  SQL queries : 0
  result      : REJECTED - Query depth 27 is over the limit of 8

4. Wide abusive query
  HTTP status : 400
  SQL queries : 0
  result      : REJECTED - Query cost 17601 is over the limit of 1000
```

## REST vs GraphQL: the real numbers

For the first developer, with a fresh database. To repeat it, click **Load the card both ways** on tab 1.

| | REST, one call per resource | GraphQL, one query | REST, custom `/card` endpoint |
|---|---|---|---|
| HTTP requests | 5 | 1 | 1 |
| Bytes received | 1,818 | 797 | 774 |
| SQL queries | 6 | 6 | 6 |

How this stays fair to REST:

- REST and GraphQL use the same SQL functions.
- The five REST calls go out at the same time. They have page limits, and projects already include their skills.
- The third column shows that a REST endpoint made for this screen is just as good. The price is a new endpoint for each new screen.
- Bytes are response bodies only, without headers or compression. GraphQL also sends its query text (264 characters).
- GraphQL did **not** save SQL queries. It saved round trips and unused fields.

There are no timings here on purpose. On a laptop there is almost no network delay, so they would say little about real users.

## Tests

The tests need Postgres and Node.js 24 or newer:

```bash
docker compose up -d --wait db
```

```bash
cd backend && npm ci && npm test
```

In old Windows PowerShell, `&&` does not work, so run those three commands one by one.

The tests use their own database and delete it afterwards. They cover the 3 → 41 jump, the rejected queries, the limits, pagination, the mutation, the subscription and HTTP caching.
A second counter at the database driver checks that the SQL count we show is true.
GitHub Actions runs all tests, then starts the full Docker stack and runs the failure demo.

## Folder structure

```text
backend/
  db/schema.sql           tables and indexes
  src/schema.graphql      the GraphQL contract: types, queries, mutation, subscription
  src/resolvers.ts        one small function for each field that needs data
  src/loaders.ts          DataLoaders, created new for every request
  src/limits.ts           depth and cost checks
  src/graphql.ts          connects schema, limits and loaders to the server
  src/rest.ts             the REST version
  src/queries.ts          all SQL, shared by REST and GraphQL
  src/db.ts               database connection and the SQL counter
  src/app.ts              routes, health check, one log line per request
  src/server.ts           starts and stops the server
  src/setup-db.ts         creates tables and adds the sample data
  src/seed-data.ts        the fictional developers
  src/config.ts, log.ts   settings and tagged logs
  scripts/failure-demo.ts the failure demo in the terminal
  test/                   tests
frontend/src/
  App.tsx                 tabs and light/dark mode
  api.ts                  fetch functions that measure requests, bytes and SQL
  CompareTab.tsx          tab 1, REST vs GraphQL
  NPlusOneTab.tsx         tab 2, DataLoader switch
  AbuseTab.tsx            tab 3, rejected queries
  LiveTab.tsx             tab 4, mutation and subscription
  PortfolioCard.tsx       the card, used for both versions
  DeveloperPicker.tsx     developer list with pagination
  useAction.ts            busy and error state
shared/demo-queries.ts    queries used by the page, the demo script and the tests
docs/                     CONCEPT, SPEECH, DEMO, LINKEDIN_POST
```

## Known limits

- There is no login. Anyone who can open the page can add a project. The ports are open only on your own computer.
- The client can switch DataLoader off with a header. This is for the demo. A real API must not allow it.
- Subscriptions use memory inside one server. With more servers, you need a shared broker such as Redis.
- The cost is an estimate. Lists without a page size are counted as 5 items.
- Nested lists (`projects`, `posts`) have a page size, but no "next page" cursor. Only `developers` has full pagination.
- There is no rate limiting. The limits check one query at a time, not many small queries from one user.

## Docs

- [docs/CONCEPT.md](docs/CONCEPT.md): GraphQL from zero
- [docs/SPEECH.md](docs/SPEECH.md): what I say in the video
- [docs/DEMO.md](docs/DEMO.md): recording plan
- [docs/LINKEDIN_POST.md](docs/LINKEDIN_POST.md): the post
