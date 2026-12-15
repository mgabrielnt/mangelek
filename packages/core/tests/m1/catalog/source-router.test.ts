import assert from "node:assert/strict";
import test from "node:test";
import { routeCatalog } from "../../../src/modules/catalog/source-router.ts";

type Query = { q?: string };

function source(name: string) {
  return {
    name,
    async readPlans() { return this.name; },
    async readTemplates(query: Query) { return { source: this.name, query }; },
  };
}

test("select the source on each call and preserve the receiver and query", async () => {
  let remote: ReturnType<typeof source> | undefined;
  const catalog = routeCatalog(source("local"), () => remote, (): Query => ({}));
  assert.equal(await catalog.listPlans(), "local");
  remote = source("rust");
  assert.equal(await catalog.listPlans(), "rust");
  const query = { q: "kopi" };
  assert.deepEqual(await catalog.listTemplates(query), { source: "rust", query });
  remote = undefined;
  assert.deepEqual(await catalog.listTemplates(), { source: "local", query: {} });
});

test("each unfiltered request gets a separate query object", async () => {
  const catalog = routeCatalog(source("local"), () => undefined, (): Query => ({}));
  const first = await catalog.listTemplates();
  first.query.q = "changed";
  assert.deepEqual((await catalog.listTemplates()).query, {});
});

test("remote failures propagate without reading the local source", async () => {
  let reads = 0;
  const local = async () => ++reads;
  const error = new Error("catalog unavailable");
  const fail = async (): Promise<number> => { throw error; };
  const catalog = routeCatalog(
    { readPlans: local, readTemplates: local },
    () => ({ readPlans: fail, readTemplates: fail }),
    (): Query => ({}),
  );
  await assert.rejects(catalog.listPlans(), error);
  await assert.rejects(catalog.listTemplates(), error);
  assert.equal(reads, 0);
});
