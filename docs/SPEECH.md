# Speech

**Full version: 222 words, about 1.5 minutes**

Imagine you open a developer's portfolio page. To build one small card, the app calls the server five times. And it gets a lot of data that it never shows.

GraphQL has a simple idea for this. Think of a buffet. You take one plate, and you pick only what you want. In GraphQL, the client sends one query with the exact fields it needs.

I built a Developer Portfolio API to test this. Here is the same card, built two ways. REST makes five requests. GraphQL makes one, and gets less than half the bytes. But look, both run six SQL queries. And a custom REST endpoint does just as well.

Now let me break it. This query needs three SQL queries. I turn off DataLoader, a tool that groups database reads. Same query, same answer, but now it's forty-one SQL queries. This is called the N plus one problem.

Next, I send a very deep query, like an attacker would. The server rejects it before it runs. Zero SQL queries.

With many users, this matters even more, because all those queries hit the same database. Caching is also harder than in REST, because most GraphQL requests are POST calls to one address.

What I learned is this. GraphQL gives freedom to the client, so the server must set the limits.

---

**Short version: 80 words, about 30 seconds**

This small portfolio card needs five REST calls. With GraphQL, it needs one, because the client asks for the exact fields it wants.

But GraphQL has its own problems. This query runs three SQL queries. When I turn off DataLoader, the same query runs forty-one.

And this very deep query could overload the server. So the server rejects it before it runs.

What I learned is this. GraphQL gives freedom to the client, so the server must set the limits.
