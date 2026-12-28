import { useEffect, useState } from "react";
import { graphqlData } from "./api.ts";
import { useAction } from "./useAction.ts";

export type PickedDeveloper = { id: string; name: string };
type Page = {
  developers: { nodes: PickedDeveloper[]; pageInfo: { endCursor: string; hasNextPage: boolean } };
};

const PAGE_QUERY = `query DeveloperNames($after: String) {
  developers(first: 4, after: $after) {
    nodes { id name }
    pageInfo { endCursor hasNextPage }
  }
}`;

/** Cursor pagination: we send back the endCursor of this page to get the next page. */
export function DeveloperPicker(props: { picked?: PickedDeveloper; onPick: (dev: PickedDeveloper) => void }) {
  const [page, setPage] = useState<Page["developers"]>();
  const { error, run } = useAction();

  const loadPage = (after: string | null) =>
    run(async () => {
      const { data } = await graphqlData<Page>(PAGE_QUERY, { after });
      setPage(data.developers);
      props.onPick(data.developers.nodes[0]!);
    });

  useEffect(() => void loadPage(null), []);

  if (error) return <p className="error">{error}</p>;
  return (
    <div className="row">
      {page?.nodes.map((dev) => (
        <button key={dev.id} aria-pressed={dev.id === props.picked?.id} onClick={() => props.onPick(dev)}>
          {dev.name}
        </button>
      ))}
      {page && (
        <button className="quiet" onClick={() => loadPage(page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null)}>
          {page.pageInfo.hasNextPage ? "Next page →" : "First page"}
        </button>
      )}
    </div>
  );
}
