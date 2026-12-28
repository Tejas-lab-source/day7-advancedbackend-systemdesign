import { useEffect, useState, type FormEvent } from "react";
import { graphqlData } from "./api.ts";
import { DeveloperPicker, type PickedDeveloper } from "./DeveloperPicker.tsx";
import { useAction } from "./useAction.ts";

type LiveProject = { id: string; title: string; summary: string; developer: { name: string } };

const SUBSCRIPTION = `subscription ProjectAdded {
  projectAdded { id title summary developer { name } }
}`;
const ADD_PROJECT = `mutation AddProject($input: AddProjectInput!) {
  addProject(input: $input) { id }
}`;

export function LiveTab() {
  const [dev, setDev] = useState<PickedDeveloper>();
  const [title, setTitle] = useState("Tiny Rocket Tracker");
  const [connected, setConnected] = useState(false);
  const [projects, setProjects] = useState<LiveProject[]>([]);
  const { busy, error, run } = useAction();

  // The list below is filled ONLY by the subscription, never by the answer of the mutation.
  // Yoga sends subscriptions as Server-Sent Events, and browsers support those without a library.
  useEffect(() => {
    const source = new EventSource(`/graphql?query=${encodeURIComponent(SUBSCRIPTION)}`);
    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false); // the browser reconnects by itself
    source.addEventListener("next", (event) => {
      const project: LiveProject | undefined = JSON.parse(event.data).data?.projectAdded;
      if (project) setProjects((old) => [project, ...old]);
    });
    return () => source.close();
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const input = { developerId: dev!.id, title, summary: "Added live in the demo (simulated data)." };
      await graphqlData(ADD_PROJECT, { input });
    });
  }

  return (
    <div className="two">
      <section>
        <h2>Mutation: add a project</h2>
        <DeveloperPicker picked={dev} onPick={setDev} />
        <form className="row" onSubmit={submit}>
          <input aria-label="Project title" value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
          <button className="primary" disabled={!dev || busy}>
            Add project
          </button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>
      <section>
        <h2>
          Subscription: <span className={connected ? "good" : "bad"}>{connected ? "connected" : "not connected"}</span>
        </h2>
        {projects.length === 0 && <p className="muted">Waiting for a new project. Try a second browser window too.</p>}
        {projects.map((project) => (
          <article key={project.id} className="card">
            <h3>{project.title}</h3>
            <p>
              by {project.developer.name}. <span className="muted">{project.summary}</span>
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
