type Source<Plans, Query, Cards> = {
  readPlans(): Promise<Plans>;
  readTemplates(query: Query): Promise<Cards>;
};

/** Resolve the source per request. Errors from a configured source must propagate. */
export function routeCatalog<Plans, Query, Cards>(
  local: Source<Plans, Query, Cards>,
  remote: () => Source<Plans, Query, Cards> | undefined,
  emptyQuery: () => Query,
) {
  return {
    listPlans() {
      return (remote() ?? local).readPlans();
    },
    listTemplates(query: Query = emptyQuery()) {
      return (remote() ?? local).readTemplates(query);
    },
  };
}
