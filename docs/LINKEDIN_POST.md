🚀 Day 07/21 (Advanced Backend & System Design) — GraphQL → Developer Portfolio API

Problem

One small portfolio card. Five REST calls. And many fields the page never shows.

REST
Page → /developers/1
Page → /developers/1/skills
Page → /developers/1/projects
Page → /developers/1/experience
Page → /developers/1/posts

GraphQL
Page → /graphql { only the fields I need }

The Concept

1. The client asks for the exact fields it needs, in one request.
2. A schema says what clients can ask for. Resolvers get the data for each field.
3. Each resolver works alone, so one query can quietly become many SQL queries. This is the N+1 problem.
4. DataLoader puts those small reads together. I create a new one for every request, so users never share cached data.
5. Clients have a lot of freedom, so the server must limit query depth and cost.

Definitions

Over-fetching: getting fields you do not need.
Under-fetching: one call is not enough, so you call again.
Resolver: a function that gets the value of one field.
Query cost: an estimate of the work, checked before the query runs.

The Project

I built the same card two ways and measured both:
• Requests: REST 5, GraphQL 1
• Response bytes: REST 1,818, GraphQL 797
• SQL queries: 6 and 6

To be fair, a custom REST endpoint did it in 1 request and 774 bytes. GraphQL's advantage is that I did not need to write a new endpoint for the screen.

Then I broke it:
• DataLoader off: 3 SQL queries became 41, for the same answer
• A query 27 levels deep: rejected, with 0 SQL queries

Real log lines (the developers are simulated data):

[GRAPHQL] POST /graphql -> 200 sql=3 dataloader=on
[GRAPHQL] POST /graphql -> 200 sql=41 dataloader=OFF
[LIMIT] DeepQuery REJECTED before it ran: Query depth 27 is over the limit of 8
[GRAPHQL] POST /graphql -> 400 sql=0 dataloader=on

Built with Node.js, TypeScript, GraphQL Yoga, DataLoader, PostgreSQL, React and Docker.

My lesson: GraphQL gives freedom to the client, so the server must set the limits.

💼 Open to Backend & Distributed Systems opportunities

Code -> https://github.com/Tejas-lab-source/day7-advancedbackend-systemdesign

#GraphQL #BackendDevelopment #SystemDesign #NodeJS #TypeScript #PostgreSQL
