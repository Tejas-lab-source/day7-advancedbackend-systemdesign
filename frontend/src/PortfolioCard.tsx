type Named = { name: string };
export type Card = {
  name: string;
  headline: string;
  city: string;
  skills: Named[];
  projects: { title: string; skills: Named[] }[];
  experience: { company: string; role: string; startYear: number; endYear: number | null }[];
  posts: { title: string; minutes: number }[];
};

/** The same component draws both cards. It does not know if the data came from REST or GraphQL. */
export function PortfolioCard({ card }: { card: Card }) {
  return (
    <article className="card">
      <h3>{card.name}</h3>
      <p>
        {card.headline}. <span className="muted">{card.city}</span>
      </p>
      <p className="tags">{card.skills.map((s) => <span key={s.name}>{s.name}</span>)}</p>
      <div className="columns">
        <section>
          <h4>Projects</h4>
          {card.projects.map((p, i) => (
            <p key={i}>
              {p.title} <span className="muted">{p.skills.map((s) => s.name).join(", ")}</span>
            </p>
          ))}
        </section>
        <section>
          <h4>Experience</h4>
          {card.experience.map((job, i) => (
            <p key={i}>
              {job.role}, {job.company}{" "}
              <span className="muted">
                {job.startYear} to {job.endYear ?? "now"}
              </span>
            </p>
          ))}
        </section>
        <section>
          <h4>Posts</h4>
          {card.posts.map((post, i) => (
            <p key={i}>
              {post.title} <span className="muted">{post.minutes} min</span>
            </p>
          ))}
        </section>
      </div>
    </article>
  );
}
