# GraphQL from zero

## 1. The problem

Think of a restaurant with fixed meals.

You want rice and a salad. Meal A has rice, soup and bread. Meal B has salad, fish and cake.
You must order **two meals**, and you leave **half the food** on the table.

Many apps have the same problem when they load data from a server.

Our example is one small card about a developer: name, skills, projects, jobs and blog posts.

A common way to build a server is **REST**. In REST, each kind of data has its own address (**URL**). An address that a client can call is an **endpoint**. The **client** is the program that asks for data, for example our web page.

With normal REST endpoints, our page makes 5 calls:

```text
GET /api/developers/1
GET /api/developers/1/skills
GET /api/developers/1/projects?first=3
GET /api/developers/1/experience
GET /api/developers/1/posts?first=2
```

This shows two problems:

- **Under-fetching:** one call does not give enough data, so we need more calls.
- **Over-fetching:** a call gives more than we need. Our card does not show `email`, `bio` or `stars`, but REST sends them.

## 2. The simple idea

GraphQL is a **query language for APIs**. An **API** is the way one program talks to another program.

The client sends one query with the exact fields it wants.
The server sends back JSON with the same shape. (**JSON** is a simple text format for data.)

It is like a buffet: one plate, and you take only what you want.

## 3. How it works, step by step

```mermaid
sequenceDiagram
  participant C as Client (React page)
  participant G as GraphQL server
  participant L as DataLoader
  participant D as PostgreSQL

  C->>G: POST /graphql with one query
  G->>G: 1. Parse the text
  G->>G: 2. Validate against the schema
  G->>G: 3. Check depth and cost
  alt Too deep or too expensive
    G-->>C: 400 error, 0 SQL queries
  else Inside the limits
    G->>D: 4. Resolver: get 10 developers
    D-->>G: 10 rows
    G->>L: 10 resolvers each ask for one developer's projects
    L->>D: 5. ONE query for all 10 ids
    D-->>L: 30 projects
    L-->>G: Each resolver gets its own projects
    G-->>C: 6. JSON with only the requested fields
  end
```

1. **Parse.** The server reads the query text and checks the grammar.
2. **Validate.** It checks that every field exists in the schema. The **schema** is the list of everything a client may ask for.
3. **Check the limits.** Is the query too deep, or too expensive? If yes, stop here.
4. **Execute.** For each field, the server calls a **resolver**. A resolver is a function that gets the value of one field.
5. **Batch.** DataLoader collects many small reads and sends one SQL query. **SQL** is the language of the database.
6. **Answer.** The client gets the fields it asked for, and no others.

GraphQL has three kinds of operation:

- **Query:** read data.
- **Mutation:** change data. Ours is `addProject`.
- **Subscription:** the server keeps the connection open and sends news. Ours is `projectAdded`.

## 4. How our code does it

### Schema and types: `backend/src/schema.graphql`

A **type** describes one kind of thing and its fields.

```graphql
type Project {
  id: ID!
  title: String!
  skills: [Skill!]!
  developer: Developer!
}
```

- `String!` means text that is never null.
- `[Skill!]!` means a list that is never null, with no null items.
- `developer` points back to the owner. This makes a **loop**: developer → projects → developer → projects, and so on. Remember this for section 5.

### Resolvers: `backend/src/resolvers.ts`

```ts
Project: {
  skills: (project, _, ctx) => ctx.loaders.skillsByProject.load(project.id),
}
```

`title` needs no resolver. By default, GraphQL reads `project.title`.

`ctx` is the **context**: an object that all resolvers of one request share. It holds the database counter and the loaders.

### The N+1 problem

The `skills` resolver runs **once for each project**. It does not know about the other projects.

So without help, our demo query does this:

- 1 SQL query for the list of 10 developers
- 10 SQL queries for projects, one for each developer
- 30 SQL queries for skills, one for each project

That is 1 + 10 + 30 = **41**. The name "N+1" means: 1 query for a list, then N more queries, one for each item.

### DataLoader batching: `backend/src/loaders.ts`

**DataLoader** is a small library that solves this. It does two things:

- **Batching:** it waits a very short moment, until the resolvers that are ready have asked. Then it sends all ids in one SQL query. It does not use a fixed timer. It uses the JavaScript event loop, the part of Node.js that decides what runs next.
- **Caching:** if two resolvers ask for the same id, it reads that id only once.

```ts
skillsByProject: new DataLoader(async (ids) => {
  const rows = await queries.skillsByProjects(db, ids); // WHERE project_id = ANY(ids)
  return groupInKeyOrder(ids, rows, (row) => row.projectId);
}, options),
```

There is one strict rule: the result must have the **same length and order as the ids**. `groupInKeyOrder` does this. An id with no rows gets an empty list.

Now each level of the query needs one SQL query: developers, projects, skills. That is **3**.

The switch on the page sets `batch: false` and `cache: false`. The code stays the same, but each id becomes its own SQL query.

### A new DataLoader for every request: `backend/src/graphql.ts`

```ts
context: ({ req, res }) => {
  const loaderEnabled = req.get("x-dataloader") !== "off";
  const db = res.locals.db;
  return { db, loaderEnabled, loaders: createLoaders(db, loaderEnabled) };
},
```

This function runs for each request. A global loader would be wrong for two reasons:

1. **Old data.** The DataLoader cache never expires. After an update, users would still see the old value. One of our tests shows this.
2. **Private data.** Data loaded for user A could be shown to user B.

A subscription is a special case. It can stay open for hours, so we make fresh loaders for **each event**.

### Counting SQL for real: `backend/src/db.ts`

All SQL goes through one function, `query()`. It adds 1 to a counter. Each request has its own counter.
The server sends the number in the `X-SQL-Count` header. A **header** is extra information next to the body of a message.
Our tests count again at the database driver, and check that both numbers are equal.

### Query limits: `backend/src/limits.ts`

- **Depth** is how many fields are inside each other. `{ developer { name } }` has depth 2. Our limit is 8.
- **Cost** is an estimate of the work. Each field costs 1 point, and a list multiplies the cost of what is inside it. Our limit is 1000.

```ts
return 1 + items * childComplexity;
```

We need both. A query can be deep but small. A query can also be flat but ask for 50 × 50 items.

We check the cost just before execution, not during validation. Our GraphQL server, Yoga, remembers the validation result for each query text. But the cost also depends on **variables**, the values sent next to the query. A remembered "ok" for `first: 1` must not let `first: 50` through. One of our tests checks this.

## 5. What happens when things fail

| What goes wrong | What happens in our project |
|---|---|
| DataLoader is off | The answer is correct, but it needs 41 SQL queries, not 3. Nothing crashes, so this bug is easy to miss. |
| Query too deep | Status 400, `QUERY_TOO_DEEP`, 0 SQL queries. |
| Query too expensive | Status 400, `QUERY_TOO_EXPENSIVE`, 0 SQL queries. |
| Field does not exist | Validation fails. No resolver runs. |
| Wrong input, such as an unknown developer | An error with the code `BAD_USER_INPUT`. |
| Unexpected error in a resolver | The client sees "Unexpected error". The details stay in the server log. |
| Database is down | `/health` returns 503. |

**Important:** in GraphQL, HTTP status 200 does not always mean success. If a resolver fails, the answer can still be 200, with an `errors` list and maybe part of the data. So the client must always check `errors`.

Real log lines from the abusive query:

```text
[LIMIT]    DeepQuery REJECTED before it ran: Query depth 27 is over the limit of 8
[GRAPHQL]  POST /graphql -> 400 sql=0 dataloader=on
```

## 6. Many servers and many users

**The database feels N+1 first.** You can add more API servers, but they often share one database. If 1,000 users each send our demo query, that is 3,000 SQL queries with DataLoader and 41,000 without it.

**DataLoader works inside one request.** It does not share data between requests or servers. For that you need a shared cache, such as Redis (a fast store in memory).

**HTTP caching is harder.** A **cache** keeps a copy of an answer, so we do not make it again.

- In REST, each resource has its own URL, and we read it with GET. Browsers and CDNs know how to cache that. A **CDN** is a group of servers close to users that keep copies.
- In GraphQL, most requests are POST to the same URL, `/graphql`. The query is in the body. Browsers and CDNs normally do not cache POST answers. And two clients can ask for different fields of the same thing.

Our REST routes get an **ETag** from Express with no extra work. An ETag is a short label for one version of the data. On the second GET, the browser sends the label back. If nothing changed, the server says `304 Not Modified` and sends no body. The server still runs the SQL here. We save bytes, not database work.

Ways to cache with GraphQL:

- **Persisted queries:** the client sends a short id for a known query. This can be a GET request, so a CDN can cache it.
- **Client cache:** libraries such as Apollo Client and urql keep data in the browser.
- **Server cache:** keep results in Redis.

**Subscriptions need a shared broker.** Our PubSub lives in the memory of one server. (**PubSub** means publish and subscribe: one part sends a message, and all listeners get it.) If user A is on server 1 and user B is on server 2, B does not get A's news. Redis Pub/Sub can connect the servers. Each open subscription also keeps one connection busy.

**Limits need more than size.** One user can send many small queries. So big public APIs also use **rate limiting**: a maximum per user in a period of time. For GraphQL, it is better to count cost points than requests.

If only your own apps use the API, you can go further and accept **only** queries you know. These are called trusted documents.

## 7. When to use it, and when not to

**GraphQL is a good choice when:**

- Many different clients need different parts of the same data, such as web, mobile and partners.
- Screens need nested data from many places.
- Frontend teams change screens often and do not want to wait for new endpoints.

**REST is the better choice when:**

- The API is small, or has only one client.
- You need simple HTTP or CDN caching, for example for public pages.
- You mostly send files, or do simple create, read, update and delete.
- Outside developers want something easy to test with a browser or `curl`.
- Your team has no time to manage query limits, N+1 and permissions for each field.

| | REST | REST with a custom endpoint for each screen | GraphQL | gRPC |
|---|---|---|---|---|
| Who chooses the fields | Server | Server | Client | Server |
| Requests for one screen | Often several | One | One | Often several |
| Over-fetching | Common | Little | Little | Possible |
| HTTP caching | Easy | Easy | Harder | Hard |
| New screen needs backend work | Sometimes | Often | Rarely | Sometimes |
| Main risk | Many calls | Many endpoints to maintain | N+1 and expensive queries | Browsers need an extra layer |
| Good for | Public and simple APIs | One important screen | Many clients, nested data | Service to service calls |

**gRPC** is a way for servers to call each other with small binary messages.

In our own test, the custom REST endpoint was as good as GraphQL: 1 request and 774 bytes, against 1 request and 797 bytes. GraphQL's advantage is that we did not need to write that endpoint.

## 8. Common mistakes and wrong beliefs

- **"GraphQL is always faster than REST."** No. It can save round trips and bytes. It does not make the database faster. In our card, both used 6 SQL queries.
- **"GraphQL is a database."** No. It is a layer in front of your data. The data can be in PostgreSQL, a REST API or a file.
- **"GraphQL replaces REST."** No. Many companies use both.
- **"DataLoader is a cache like Redis."** No. It lives for one request. Batching is its main job.
- **"DataLoader is part of GraphQL."** No. It is a separate library. You can use it in REST code too.
- **"REST cannot return exact fields."** It can, with a custom endpoint or a `?fields=` option. You must build that yourself.
- **"A depth limit is enough."** No. A flat query can ask for very long lists. You also need a cost limit.
- **Mistake: one global DataLoader.** It causes old data and data leaks.
- **Mistake: checking only the HTTP status.** Check `errors` too.
- **Mistake: checking permission only at the top.** In GraphQL, a client can reach the same data by many paths. Check access close to the data.

## 9. Interview questions

**1. What is over-fetching, and what is under-fetching?**
Over-fetching is getting fields you do not need. Under-fetching is not getting enough in one call, so you must call again. GraphQL helps with both, because the client chooses the fields.

**2. What is a resolver?**
A function that returns the value of one field. It gets the parent object, the arguments, the shared context, and information about the query. If you do not write one, GraphQL reads the property with the same name.

**3. What is the N+1 problem?**
You load a list with 1 query, then run one more query for each item. It is common in GraphQL because each resolver works alone. In my project, one query went from 3 to 41 SQL queries.

**4. How does DataLoader fix it?**
It collects the ids that resolvers ask for at about the same time. Then it calls one batch function with all ids. The function must return results in the same order as the ids.

**5. Why create a new DataLoader for each request?**
Its cache never expires, so a shared one would return old data. It could also show one user's data to another user.

**6. Why is caching harder with GraphQL than with REST?**
HTTP caches work best with GET and one URL for each resource. GraphQL normally uses POST to one URL, with the query in the body. You can use persisted queries over GET, a client cache, or a server cache.

**7. How do you protect a public GraphQL API?**
Limit depth and cost before execution. Limit page sizes. Add timeouts and rate limits, best counted in cost points. Check permissions for each object. If only your own apps use it, allow only known queries.

**8. When would you choose REST over GraphQL?**
When the API is simple, has one client, or needs easy HTTP caching. Also when the team does not want the extra work of limits, batching and field permissions.

## 10. Summary to read just before recording

1. REST often needs many calls for one screen, and sends fields we do not use.
2. GraphQL: one request, and the client chooses the exact fields.
3. The schema says what is possible. Resolvers get the data for each field.
4. Our card: 5 requests against 1, and 1,818 bytes against 797. SQL is the same: 6 and 6.
5. Be fair: a custom REST endpoint also needs 1 request, and 774 bytes.
6. N+1: each resolver works alone, so one query became 41 SQL queries.
7. DataLoader puts the ids together, so it needs only 3.
8. A new DataLoader for each request: no old data, no data leaks.
9. Depth and cost limits reject abusive queries before they run: 0 SQL queries.
10. GraphQL gives freedom to the client, so the server must set the limits.
