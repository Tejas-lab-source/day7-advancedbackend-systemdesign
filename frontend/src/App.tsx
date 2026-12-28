import { useState } from "react";
import { AbuseTab } from "./AbuseTab.tsx";
import { CompareTab } from "./CompareTab.tsx";
import { LiveTab } from "./LiveTab.tsx";
import { NPlusOneTab } from "./NPlusOneTab.tsx";

const TABS = [
  { name: "1. REST vs GraphQL", Tab: CompareTab },
  { name: "2. N+1 problem", Tab: NPlusOneTab },
  { name: "3. Abusive query", Tab: AbuseTab },
  { name: "4. Live updates", Tab: LiveTab },
];

export function App() {
  const [active, setActive] = useState(0);
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const { Tab } = TABS[active]!;

  return (
    <div className="app" data-theme={dark ? "dark" : "light"}>
      <header>
        <div>
          <h1>Developer Portfolio API</h1>
          <p className="muted">Day 07: GraphQL. All developers are fictional (simulated data).</p>
        </div>
        <button onClick={() => setDark(!dark)}>{dark ? "Light mode" : "Dark mode"}</button>
      </header>
      <nav>
        {TABS.map(({ name }, index) => (
          <button key={name} aria-current={index === active ? "page" : undefined} onClick={() => setActive(index)}>
            {name}
          </button>
        ))}
      </nav>
      <main>
        <Tab />
      </main>
    </div>
  );
}
