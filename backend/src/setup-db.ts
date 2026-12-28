import { readFileSync } from "node:fs";
import type pg from "pg";
import { log } from "./log.ts";
import { developers, skills } from "./seed-data.ts";

const schemaSql = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");

/** Creates the tables, and adds the sample data if the database is empty. Safe to run many times. */
export async function setupDatabase(pool: pg.Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Only one server at a time may do the setup. The lock ends with the transaction.
    await client.query("SELECT pg_advisory_xact_lock(7)");
    await client.query(schemaSql);
    const { rows } = await client.query("SELECT 1 FROM developers LIMIT 1");
    if (rows.length === 0) {
      await seed(client);
      log("BOOT", `added ${developers.length} fictional developers (simulated data)`);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function seed(client: pg.PoolClient) {
  const skillIds = new Map<string, number>();
  for (const [name, category] of skills) {
    skillIds.set(name, await insert(client, "skills", { name, category }));
  }

  for (const dev of developers) {
    const { name, headline, city, bio } = dev;
    const email = `${name.toLowerCase().replaceAll(" ", ".")}@example.com`;
    const developer_id = await insert(client, "developers", { name, headline, city, email, bio });

    for (const skill of dev.skills) {
      await client.query("INSERT INTO developer_skills VALUES ($1, $2)", [developer_id, skillIds.get(skill)]);
    }
    for (const [index, title] of dev.projects.entries()) {
      const summary = `${title} is a made-up sample project for this demo.`;
      const stars = (developer_id * 37 + index * 11) % 200;
      const project_id = await insert(client, "projects", { developer_id, title, summary, stars });
      // Each project uses two of the developer's skills.
      for (const skill of [dev.skills[index % 4]!, dev.skills[(index + 1) % 4]!]) {
        await client.query("INSERT INTO project_skills VALUES ($1, $2)", [project_id, skillIds.get(skill)]);
      }
    }
    for (const [company, role, start_year, end_year] of dev.experience) {
      await insert(client, "experience", { developer_id, company, role, start_year, end_year });
    }
    for (const [index, title] of dev.posts.entries()) {
      const excerpt = `"${title}" is a made-up sample post for this demo.`;
      await insert(client, "blog_posts", { developer_id, title, excerpt, minutes: 4 + index * 3 });
    }
  }
}

// Table and column names come only from the code above, never from a user. Values use $1, $2...
async function insert(client: pg.PoolClient, table: string, row: Record<string, unknown>): Promise<number> {
  const columns = Object.keys(row);
  const placeholders = columns.map((_, i) => `$${i + 1}`);
  const { rows } = await client.query(
    `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING id`,
    Object.values(row),
  );
  return rows[0].id;
}
