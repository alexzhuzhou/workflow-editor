import type { Node, Edge } from 'reactflow';

/**
 * Performs topological sort using Kahn's algorithm
 * Returns an array of node IDs in execution order
 * Throws an error if the graph contains a cycle (not a valid DAG)
 */
export function topologicalSort(nodes: Node[], edges: Edge[]): string[] {
  // Initialize in-degree map and adjacency list
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  // Initialize all nodes with 0 in-degree and empty adjacency list
  nodes.forEach((node) => {
    inDegree.set(node.id, 0);
    adjacency.set(node.id, []);
  });

  // Build the graph
  edges.forEach((edge) => {
    // Add edge to adjacency list
    adjacency.get(edge.source)!.push(edge.target);
    // Increment in-degree of target node
    inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
  });

  // Start with nodes that have no incoming edges (in-degree = 0)
  const queue = nodes
    .filter((node) => inDegree.get(node.id) === 0)
    .map((node) => node.id);

  const result: string[] = [];

  // Process nodes in topological order
  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);

    // For each neighbor of current node
    for (const neighbor of adjacency.get(current) || []) {
      // Decrease in-degree
      inDegree.set(neighbor, inDegree.get(neighbor)! - 1);

      // If in-degree becomes 0, add to queue
      if (inDegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }

  // If we haven't processed all nodes, there's a cycle
  if (result.length !== nodes.length) {
    throw new Error('Workflow contains a cycle - not a valid DAG');
  }

  return result;
}
