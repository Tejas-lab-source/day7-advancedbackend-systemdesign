import { useState } from "react";
import { buildDeepQuery, WIDE_QUERY } from "../../shared/demo-queries.ts";
import { graphql, type GraphqlResult } from "./api.ts";
import { useAction } from "./useAction.ts";

const QUERIES = [
  { name: "Normal query", text: buildDeepQuery(1) },
  { name: "Deep abusive query", text: buildDeepQuery(12) },
  { name: "Wide abusive query", text: WIDE_QUERY },
];

export function AbuseTab() {
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<GraphqlResult<unknown>>();
  const { busy, error, run } = useAction();
  const query = QUERIES[selected]!;

  function select(index: number) {
    setSelected(index);
    setResult(undefined);
  }

  return (
    <div className="two">
      <section>
        <div className="row">
          {QUERIES.map(({ name }, index) => (
            <button key={name} aria-pressed={index === selected} onClick={() => select(index)}>
              {name}
            </button>
          ))}
        </div>
        <pre className="tall">{query.text}</pre>
      </section>
      <section>
        <button
          className="primary"
          disabled={busy}
          onClick={() => run(async () => setResult(await graphql(query.text)))}
        >
          Send this query
        </button>
        {error && <p className="error">{error}</p>}
        {result && (
          <div className={`result ${result.errors ? "bad" : "good"}`}>
            <strong className="big">{result.errors ? "REJECTED" : "ACCEPTED"}</strong>
            <p>{result.errors?.[0]?.message ?? "The query is inside the limits, so it ran."}</p>
            <p>
              HTTP status <strong className="medium">{result.status}</strong>
            </p>
            <p>
              SQL queries run <strong className="medium">{result.stats.sql}</strong>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
