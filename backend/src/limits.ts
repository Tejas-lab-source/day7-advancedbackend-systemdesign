import {
  GraphQLError,
  Kind,
  getNamedType,
  getNullableType,
  isListType,
  type DocumentNode,
  type FragmentDefinitionNode,
  type GraphQLSchema,
  type SelectionSetNode,
} from "graphql";
import { getComplexity, type ComplexityEstimator } from "graphql-query-complexity";

/** Depth = how many fields are inside each other. `{ developer { name } }` has depth 2. */
export function queryDepth(document: DocumentNode, operationName?: string | null): number {
  const fragments = new Map<string, FragmentDefinitionNode>();
  for (const node of document.definitions) {
    if (node.kind === Kind.FRAGMENT_DEFINITION) fragments.set(node.name.value, node);
  }
  // Remember each fragment's depth, so a query that repeats fragments stays cheap to check.
  const fragmentDepths = new Map<string, number>();

  function depthOf(selectionSet: SelectionSetNode | undefined): number {
    let deepest = 0;
    for (const node of selectionSet?.selections ?? []) {
      let depth: number;
      if (node.kind === Kind.FIELD) {
        // Fields like __schema describe the API itself and never touch our database.
        depth = node.name.value.startsWith("__") ? 0 : 1 + depthOf(node.selectionSet);
      } else if (node.kind === Kind.INLINE_FRAGMENT) {
        depth = depthOf(node.selectionSet);
      } else {
        const name = node.name.value;
        if (!fragmentDepths.has(name)) {
          fragmentDepths.set(name, depthOf(fragments.get(name)?.selectionSet));
        }
        depth = fragmentDepths.get(name)!;
      }
      deepest = Math.max(deepest, depth);
    }
    return deepest;
  }

  let deepest = 0;
  for (const node of document.definitions) {
    if (node.kind !== Kind.OPERATION_DEFINITION) continue;
    if (operationName && node.name?.value !== operationName) continue;
    deepest = Math.max(deepest, depthOf(node.selectionSet));
  }
  return deepest;
}

// Lists without a "first" argument (skills, experience) are short. We guess 5 items.
const GUESSED_LIST_SIZE = 5;

/** Cost = 1 point for each field we may have to return, so lists multiply what is inside them. */
const estimateFieldCost: ComplexityEstimator = ({ field, args, childComplexity }) => {
  if (getNamedType(field.type).name.startsWith("__")) return 0;
  let items = 1;
  if (typeof args.first === "number") {
    // A negative page size must not make a query look cheaper.
    items = Math.max(args.first, 1);
  } else if (field.name !== "nodes" && isListType(getNullableType(field.type))) {
    // "nodes" is skipped because its parent already multiplied by "first".
    items = GUESSED_LIST_SIZE;
  }
  return 1 + items * childComplexity;
};

export function queryCost(
  schema: GraphQLSchema,
  query: DocumentNode,
  variables: Record<string, unknown> = {},
  operationName?: string | null,
): number {
  return getComplexity({
    schema,
    query,
    variables,
    operationName: operationName ?? undefined,
    estimators: [estimateFieldCost],
  });
}

function limitError(code: string, message: string, details: Record<string, number>) {
  return new GraphQLError(message, { extensions: { code, ...details, http: { status: 400 } } });
}

type Limits = { maxDepth: number; maxCost: number };
type Operation = {
  schema: GraphQLSchema;
  document: DocumentNode;
  variables?: Record<string, unknown>;
  operationName?: string | null;
};

/** Throws if the query is too deep or too expensive. It reads only the query text, never the data. */
export function checkLimits(op: Operation, limits: Limits): { depth: number; cost: number } {
  // Depth first, because it is the cheapest check.
  const depth = queryDepth(op.document, op.operationName);
  if (depth > limits.maxDepth) {
    throw limitError("QUERY_TOO_DEEP", `Query depth ${depth} is over the limit of ${limits.maxDepth}`, {
      depth,
      maxDepth: limits.maxDepth,
    });
  }
  const cost = queryCost(op.schema, op.document, op.variables, op.operationName);
  if (cost > limits.maxCost) {
    throw limitError("QUERY_TOO_EXPENSIVE", `Query cost ${cost} is over the limit of ${limits.maxCost}`, {
      cost,
      maxCost: limits.maxCost,
    });
  }
  return { depth, cost };
}
