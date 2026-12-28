import { useState } from "react";
import { N_PLUS_ONE_QUERY } from "../../shared/demo-queries.ts";
import { graphql } from "./api.ts";
import { useAction } from "./useAction.ts";

export function NPlusOneTab() {
  const [enabled, setEnabled] = useState(true);
  const [counts, setCounts] = useState<{ on?: number; off?: number }>({});
  const { busy, error, run } = useAction();

  const runQuery = () =>
    run(async () => {
      const { stats, errors } = await graphql(N_PLUS_ONE_QUERY, {}, enabled);
      if (errors) throw new Error(errors[0]!.message);
      setCounts((old) => ({ ...old, [enabled ? "on" : "off"]: stats.sql }));
    });

  return (
    <div className="two narrow-left">
      <section>
        <h2>One query: 10 developers, 3 projects each</h2>
        <pre>{N_PLUS_ONE_QUERY}</pre>
      </section>
      <section>
        <div className="row spread">
          <button role="switch" aria-checked={enabled} className="switch" onClick={() => setEnabled(!enabled)}>
            DataLoader is {enabled ? "ON" : "OFF"}
          </button>
          <button className="primary" disabled={busy} onClick={runQuery}>
            Run the query
          </button>
        </div>
        {error && <p className="error">{error}</p>}
        <SqlResult title="With DataLoader" className="good" count={counts.on} />
        <SqlResult title="Without DataLoader" className="bad" count={counts.off} />
      </section>
    </div>
  );
}

function SqlResult({ title, className, count }: { title: string; className: string; count?: number }) {
  return (
    <div className={`result ${className}`}>
      <h3>{title}</h3>
      <p>
        <strong className="big">{count ?? "-"}</strong> SQL queries
      </p>
      <div className="dots" aria-hidden="true">
        {Array.from({ length: count ?? 0 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </div>
  );
}
