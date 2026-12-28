import assert from "node:assert/strict";
import { test } from "node:test";
import { getIntrospectionQuery, parse } from "graphql";
import { buildDeepQuery, CARD_QUERY, N_PLUS_ONE_QUERY, WIDE_QUERY } from "../../shared/demo-queries.ts";
import { schema } from "../src/graphql.ts";
import { checkLimits, queryCost, queryDepth } from "../src/limits.ts";

const limits = { maxDepth: 8, maxCost: 1000 };
const check = (query: string, variables = {}) =>
  checkLimits({ schema, document: parse(query), variables }, limits);
const cost = (query: string, variables = {}) => queryCost(schema, parse(query), variables);

test("depth counts nested fields", () => {
  assert.equal(queryDepth(parse("{ developer(id: 1) { name } }")), 2);
  assert.equal(queryDepth(parse(buildDeepQuery(12))), 27);
});

test("depth cannot be hidden inside fragments", () => {
  const query = `
    { developer(id: 1) { ...A } }
    fragment A on Developer { projects { ... on Project { developer { ...B } } } }
    fragment B on Developer { name }`;
  assert.equal(queryDepth(parse(query)), 4);
});

test("many repeated fragments are checked quickly", () => {
  // Without remembering fragment depths, this would take 2^40 steps.
  const levels = Array.from({ length: 40 }, (_, i) => `fragment F${i} on Developer { ...F${i + 1} ...F${i + 1} }`);
  const query = `{ developer(id: 1) { ...F0 } } ${levels.join(" ")} fragment F40 on Developer { name }`;
  assert.equal(queryDepth(parse(query)), 2);
});

test("cost multiplies by the page size, also when it comes from a variable", () => {
  const query = "query ($n: Int!) { developers(first: $n) { nodes { name } } }";
  assert.equal(cost(query, { n: 1 }), 3);
  assert.equal(cost(query, { n: 50 }), 101);
});

test("a negative page size does not make a query cheaper", () => {
  const cheap = cost("{ developers(first: 1) { nodes { name } } }");
  assert.equal(cost("{ developers(first: -1000) { nodes { name } } }"), cheap);
});

test("asking for the same list many times with aliases adds up", () => {
  const aliases = Array.from({ length: 50 }, (_, i) => `a${i}: developers(first: 50) { nodes { name } }`);
  assert.throws(() => check(`{ ${aliases.join(" ")} }`), /cost/);
});

test("normal queries pass, abusive queries fail", () => {
  check(CARD_QUERY, { id: "1" });
  check(N_PLUS_ONE_QUERY);
  check(buildDeepQuery(1));
  check(getIntrospectionQuery()); // GraphiQL needs this one
  assert.throws(() => check(buildDeepQuery(12)), { message: "Query depth 27 is over the limit of 8" });
  assert.throws(() => check(WIDE_QUERY), /Query cost \d+ is over the limit of 1000/);
});
