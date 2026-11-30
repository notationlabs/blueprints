/** Every node that can be reached from `start` by following `next`, including `start`. */
export function reachable<T>(start: T, next: (node: T) => T[]): T[] {
  const nodes = [start];
  const seen = new Set(nodes);
  for (const node of nodes) {
    for (const child of next(node)) {
      if (seen.has(child)) continue;
      seen.add(child);
      nodes.push(child);
    }
  }
  return nodes;
}

/**
 * The nodes of one cycle in a directed graph, with the first node repeated at
 * the end, or undefined when there is none. Edges to nodes that are not keys of
 * `edges` are ignored.
 */
export function findCycle<T>(edges: Map<T, T[]>): T[] | undefined {
  const done = new Set<T>();
  const path: T[] = [];
  const visit = (node: T): T[] | undefined => {
    const index = path.indexOf(node);
    if (index !== -1) return [...path.slice(index), node];
    if (done.has(node) || !edges.has(node)) return undefined;
    path.push(node);
    for (const next of edges.get(node)!) {
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    path.pop();
    done.add(node);
    return undefined;
  };
  for (const node of edges.keys()) {
    const cycle = visit(node);
    if (cycle) return cycle;
  }
  return undefined;
}
