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
