// The page, the demo script and the tests all use these queries, so they always show the same thing.

/** Everything the portfolio card shows, and nothing more. */
export const CARD_QUERY = `query PortfolioCard($id: ID!) {
  developer(id: $id) {
    name
    headline
    city
    skills { name }
    projects(first: 3) {
      title
      skills { name }
    }
    experience { company role startYear endYear }
    posts(first: 2) { title minutes }
  }
}`;

/** The same card with normal REST endpoints: one call for each resource. */
export const cardRestPaths = (id: string) => [
  `/api/developers/${id}`,
  `/api/developers/${id}/skills`,
  `/api/developers/${id}/projects?first=3`,
  `/api/developers/${id}/experience`,
  `/api/developers/${id}/posts?first=2`,
];

/** 1 list of developers -> 10 lists of projects -> 30 lists of skills. */
export const N_PLUS_ONE_QUERY = `query DevelopersWithProjects {
  developers(first: 10) {
    nodes {
      name
      projects(first: 3) {
        title
        skills { name }
      }
    }
  }
}`;

/** Goes around the loop developer -> projects -> developer as many times as we want. */
export function buildDeepQuery(loops: number): string {
  const lines = ["developers(first: 10) {", "nodes {"];
  for (let i = 0; i < loops; i++) lines.push("projects(first: 10) {", "developer {");
  const opening = lines.map((line, i) => "  ".repeat(i + 1) + line);
  const name = "  ".repeat(lines.length + 1) + "name";
  const closing = lines.map((_, i) => "  ".repeat(i + 1) + "}").reverse();
  return ["query DeepQuery {", ...opening, name, ...closing, "}"].join("\n");
}

/** Not deep at all, but it asks for very long lists. Only the cost limit catches this one. */
export const WIDE_QUERY = `query WideQuery {
  developers(first: 50) {
    nodes {
      projects(first: 50) {
        title
        skills { name }
      }
    }
  }
}`;
