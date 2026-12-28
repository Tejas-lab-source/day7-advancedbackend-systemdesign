import { useState } from "react";
import { CARD_QUERY, cardRestPaths } from "../../shared/demo-queries.ts";
import { graphqlData, restAll, type Stats } from "./api.ts";
import { DeveloperPicker, type PickedDeveloper } from "./DeveloperPicker.tsx";
import { PortfolioCard, type Card } from "./PortfolioCard.tsx";
import { useAction } from "./useAction.ts";

type Loaded = { card: Card; stats: Stats };
type Results = { rest: Loaded; graphql: Loaded; custom: Loaded };

async function loadWithRest(id: string): Promise<Loaded> {
  const { bodies, stats } = await restAll(cardRestPaths(id));
  const [developer, skills, projects, experience, posts] = bodies;
  return { card: { ...developer, skills, projects, experience, posts }, stats };
}

async function loadWithGraphql(id: string): Promise<Loaded> {
  const { data, stats } = await graphqlData<{ developer: Card }>(CARD_QUERY, { id });
  return { card: data.developer, stats };
}

async function loadWithCustomRest(id: string): Promise<Loaded> {
  const { bodies, stats } = await restAll([`/api/developers/${id}/card`]);
  return { card: bodies[0], stats };
}

const ROWS: { label: string; key: keyof Stats }[] = [
  { label: "HTTP requests", key: "requests" },
  { label: "Bytes received", key: "bytes" },
  { label: "SQL queries", key: "sql" },
];

export function CompareTab() {
  const [dev, setDev] = useState<PickedDeveloper>();
  const [results, setResults] = useState<Results>();
  const { busy, error, run } = useAction();

  function pick(next: PickedDeveloper) {
    setDev(next);
    setResults(undefined);
  }

  const load = (id: string) =>
    run(async () => {
      // One after the other, so the server logs are easy to follow.
      const rest = await loadWithRest(id);
      const graphql = await loadWithGraphql(id);
      const custom = await loadWithCustomRest(id);
      setResults({ rest, graphql, custom });
    });

  return (
    <>
      <div className="row spread">
        <DeveloperPicker picked={dev} onPick={pick} />
        <button className="primary" disabled={!dev || busy} onClick={() => load(dev!.id)}>
          Load the card both ways
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      <table className="numbers">
        <thead>
          <tr>
            <th />
            <th className="rest">REST, one call per resource</th>
            <th className="graphql">GraphQL, one query</th>
            <th className="muted">REST, custom /card endpoint</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ label, key }) => (
            <tr key={key}>
              <th>{label}</th>
              <td className="rest">{results?.rest.stats[key].toLocaleString("en") ?? "-"}</td>
              <td className="graphql">{results?.graphql.stats[key].toLocaleString("en") ?? "-"}</td>
              <td className="muted">{results?.custom.stats[key].toLocaleString("en") ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Bytes are response bodies only, without headers or compression. GraphQL also sends its query text (
        {CARD_QUERY.length} characters) with the request.
      </p>

      {results && (
        <div className="two">
          <section>
            <h2 className="rest">Built with REST</h2>
            <PortfolioCard card={results.rest.card} />
          </section>
          <section>
            <h2 className="graphql">Built with GraphQL</h2>
            <PortfolioCard card={results.graphql.card} />
          </section>
        </div>
      )}
    </>
  );
}
