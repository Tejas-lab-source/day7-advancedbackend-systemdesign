import DataLoader from "dataloader";
import type { RequestDb } from "./db.ts";
import * as queries from "./queries.ts";

// DataLoader needs the results in the SAME ORDER as the keys, with an empty list for no match.
function groupInKeyOrder<Row>(
  keys: readonly number[],
  rows: Row[],
  keyOf: (row: Row) => number,
): Row[][] {
  const groups = new Map<number, Row[]>(keys.map((key) => [key, []]));
  for (const row of rows) groups.get(keyOf(row))?.push(row);
  return keys.map((key) => groups.get(key)!);
}

/**
 * Called once for EVERY request, never once for the whole server. Two reasons:
 *  1. The cache has no expiry. A shared loader would keep serving old data.
 *  2. A shared cache could show data loaded for one user to another user.
 *
 * enabled=false is the demo switch: no batching and no cache, so every key is its own SQL query.
 */
export function createLoaders(db: RequestDb, enabled: boolean) {
  const options = { batch: enabled, cache: enabled };

  // A page size ("first") changes the SQL, so each size gets its own loader.
  function perPageSize<Row>(load: (ids: readonly number[], first: number) => Promise<Row[][]>) {
    const loaders = new Map<number, DataLoader<number, Row[]>>();
    return (first: number) => {
      let loader = loaders.get(first);
      if (!loader) {
        loader = new DataLoader<number, Row[]>((ids) => load(ids, first), options);
        loaders.set(first, loader);
      }
      return loader;
    };
  }

  return {
    developerById: new DataLoader<number, queries.Developer | null>(async (ids) => {
      const rows = await queries.developersByIds(db, ids);
      const byId = new Map(rows.map((row) => [row.id, row]));
      return ids.map((id) => byId.get(id) ?? null);
    }, options),

    skillsByDeveloper: new DataLoader<number, queries.Skill[]>(async (ids) => {
      const rows = await queries.skillsByDevelopers(db, ids);
      return groupInKeyOrder(ids, rows, (row) => row.developerId);
    }, options),

    skillsByProject: new DataLoader<number, queries.Skill[]>(async (ids) => {
      const rows = await queries.skillsByProjects(db, ids);
      return groupInKeyOrder(ids, rows, (row) => row.projectId);
    }, options),

    experienceByDeveloper: new DataLoader<number, queries.Experience[]>(async (ids) => {
      const rows = await queries.experienceByDevelopers(db, ids);
      return groupInKeyOrder(ids, rows, (row) => row.developerId);
    }, options),

    projectsByDeveloper: perPageSize(async (ids, first) => {
      const rows = await queries.projectsByDevelopers(db, ids, first);
      return groupInKeyOrder(ids, rows, (row) => row.developerId);
    }),

    postsByDeveloper: perPageSize(async (ids, first) => {
      const rows = await queries.postsByDevelopers(db, ids, first);
      return groupInKeyOrder(ids, rows, (row) => row.developerId);
    }),
  };
}

export type Loaders = ReturnType<typeof createLoaders>;
