import type { RequestDb } from "./db.ts";

// All SQL lives here. REST and GraphQL call the same functions, so the comparison is fair.
// Most functions take a LIST of parent ids. That is what makes batching possible.

export type Developer = {
  id: number;
  name: string;
  headline: string;
  city: string;
  email: string;
  bio: string;
};
export type Skill = { id: number; name: string; category: string };
export type Project = {
  id: number;
  developerId: number;
  title: string;
  summary: string;
  stars: number;
};
export type Experience = {
  id: number;
  developerId: number;
  company: string;
  role: string;
  startYear: number;
  endYear: number | null;
};
export type BlogPost = {
  id: number;
  developerId: number;
  title: string;
  excerpt: string;
  minutes: number;
};

const PROJECT_COLUMNS = `p.id, p.developer_id AS "developerId", p.title, p.summary, p.stars`;

export function developersPage(db: RequestDb, limit: number, afterId: number) {
  return db.query<Developer>(
    "developersPage",
    "SELECT * FROM developers WHERE id > $1 ORDER BY id LIMIT $2",
    [afterId, limit],
  );
}

export function developersByIds(db: RequestDb, ids: readonly number[]) {
  return db.query<Developer>(
    "developersByIds",
    "SELECT * FROM developers WHERE id = ANY($1::int[])",
    [ids],
  );
}

export function skillsByDevelopers(db: RequestDb, developerIds: readonly number[]) {
  return db.query<Skill & { developerId: number }>(
    "skillsByDevelopers",
    `SELECT ds.developer_id AS "developerId", s.*
       FROM developer_skills ds JOIN skills s ON s.id = ds.skill_id
      WHERE ds.developer_id = ANY($1::int[]) ORDER BY s.id`,
    [developerIds],
  );
}

export function skillsByProjects(db: RequestDb, projectIds: readonly number[]) {
  return db.query<Skill & { projectId: number }>(
    "skillsByProjects",
    `SELECT ps.project_id AS "projectId", s.*
       FROM project_skills ps JOIN skills s ON s.id = ps.skill_id
      WHERE ps.project_id = ANY($1::int[]) ORDER BY s.id`,
    [projectIds],
  );
}

// LATERAL runs the inner SELECT once per developer, inside ONE SQL query.
// A plain LIMIT would limit the whole list, not each developer's list.
export function projectsByDevelopers(db: RequestDb, developerIds: readonly number[], first: number) {
  return db.query<Project>(
    "projectsByDevelopers",
    `SELECT p.* FROM unnest($1::int[]) AS d (id)
      CROSS JOIN LATERAL (
        SELECT ${PROJECT_COLUMNS} FROM projects p
         WHERE p.developer_id = d.id ORDER BY p.id DESC LIMIT $2
      ) p`,
    [developerIds, first],
  );
}

export function postsByDevelopers(db: RequestDb, developerIds: readonly number[], first: number) {
  return db.query<BlogPost>(
    "postsByDevelopers",
    `SELECT b.* FROM unnest($1::int[]) AS d (id)
      CROSS JOIN LATERAL (
        SELECT id, developer_id AS "developerId", title, excerpt, minutes FROM blog_posts
         WHERE developer_id = d.id ORDER BY id DESC LIMIT $2
      ) b`,
    [developerIds, first],
  );
}

export function experienceByDevelopers(db: RequestDb, developerIds: readonly number[]) {
  return db.query<Experience>(
    "experienceByDevelopers",
    `SELECT id, developer_id AS "developerId", company, role,
            start_year AS "startYear", end_year AS "endYear"
       FROM experience WHERE developer_id = ANY($1::int[]) ORDER BY start_year DESC, id`,
    [developerIds],
  );
}

export type NewProject = {
  developerId: number;
  title: string;
  summary: string;
  skillIds: number[];
};

// One statement, so the project and its skill links are saved together or not at all.
export async function insertProject(db: RequestDb, input: NewProject): Promise<Project> {
  const rows = await db.query<Project>(
    "insertProject",
    `WITH p AS (
       INSERT INTO projects (developer_id, title, summary) VALUES ($1, $2, $3) RETURNING *
     ), links AS (
       INSERT INTO project_skills (project_id, skill_id)
       SELECT p.id, s.id FROM p, (SELECT DISTINCT unnest($4::int[]) AS id) s
     )
     SELECT ${PROJECT_COLUMNS} FROM p`,
    [input.developerId, input.title, input.summary, input.skillIds],
  );
  return rows[0]!;
}
