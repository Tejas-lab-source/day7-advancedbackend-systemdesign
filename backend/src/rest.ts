import { Router, type Response } from "express";
import type { RequestDb } from "./db.ts";
import * as queries from "./queries.ts";

// A normal REST API over the same data and the same SQL functions as GraphQL.
// To be fair, it has page limits, puts skills inside projects, and avoids N+1.
export const rest = Router();

function send(res: Response, body: unknown) {
  res.set("X-SQL-Count", String((res.locals.db as RequestDb).sqlCount)).json(body);
}

function pageSize(value: unknown, fallback: number): number {
  const size = Number(value ?? fallback);
  return Number.isInteger(size) && size >= 1 && size <= 50 ? size : fallback;
}

rest.param("id", (_req, res, next, value) => {
  if (/^[1-9]\d{0,8}$/.test(value)) next();
  else res.status(400).json({ error: "id must be a positive whole number" });
});

async function projectsWithSkills(db: RequestDb, developerId: number, first: number) {
  const projects = await queries.projectsByDevelopers(db, [developerId], first);
  const skills = await queries.skillsByProjects(db, projects.map((p) => p.id));
  return projects.map((project) => ({
    ...project,
    skills: skills
      .filter((s) => s.projectId === project.id)
      .map(({ id, name, category }) => ({ id, name, category })),
  }));
}

rest.get("/developers/:id", async (req, res) => {
  const [developer] = await queries.developersByIds(res.locals.db, [Number(req.params.id)]);
  if (!developer) return void res.status(404).json({ error: "Developer not found" });
  send(res, developer);
});

rest.get("/developers/:id/skills", async (req, res) => {
  const rows = await queries.skillsByDevelopers(res.locals.db, [Number(req.params.id)]);
  send(res, rows.map(({ id, name, category }) => ({ id, name, category })));
});

rest.get("/developers/:id/projects", async (req, res) => {
  send(res, await projectsWithSkills(res.locals.db, Number(req.params.id), pageSize(req.query.first, 3)));
});

rest.get("/developers/:id/experience", async (req, res) => {
  send(res, await queries.experienceByDevelopers(res.locals.db, [Number(req.params.id)]));
});

rest.get("/developers/:id/posts", async (req, res) => {
  const first = pageSize(req.query.first, 2);
  send(res, await queries.postsByDevelopers(res.locals.db, [Number(req.params.id)], first));
});

// REST can also do it in one small request, if the backend team builds an endpoint for this screen.
rest.get("/developers/:id/card", async (req, res) => {
  const db: RequestDb = res.locals.db;
  const id = Number(req.params.id);
  const [[developer], skills, projects, experience, posts] = await Promise.all([
    queries.developersByIds(db, [id]),
    queries.skillsByDevelopers(db, [id]),
    projectsWithSkills(db, id, 3),
    queries.experienceByDevelopers(db, [id]),
    queries.postsByDevelopers(db, [id], 2),
  ]);
  if (!developer) return void res.status(404).json({ error: "Developer not found" });
  send(res, {
    name: developer.name,
    headline: developer.headline,
    city: developer.city,
    skills: skills.map(({ name }) => ({ name })),
    projects: projects.map((p) => ({ title: p.title, skills: p.skills.map(({ name }) => ({ name })) })),
    experience: experience.map(({ company, role, startYear, endYear }) => ({ company, role, startYear, endYear })),
    posts: posts.map(({ title, minutes }) => ({ title, minutes })),
  });
});
