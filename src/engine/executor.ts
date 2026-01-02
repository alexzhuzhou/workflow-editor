import type { Node, Edge } from 'reactflow';
import type {
  ExecutionResult,
  WorkflowExecutionResult,
  HttpRequestConfig,
  TransformConfig,
  FilterConfig
} from '../types/workflow';
import { topologicalSort } from './topologicalSort';
import { executeHttpRequest } from './handlers/httpRequestHandler';
import { executeTransform } from './handlers/transformHandler';
import { executeFilter } from './handlers/filterHandler';

/**
 * Gets the outputs from all upstream nodes
 */
function getUpstreamOutputs(
  nodeId: string,
  edges: Edge[],
  results: Map<string, ExecutionResult>
): Record<string, any> {
  // Find all edges that point to this node
  const upstreamEdges = edges.filter((edge) => edge.target === nodeId);

  // Build inputs object keyed by source node ID
  const inputs: Record<string, any> = {};
  upstreamEdges.forEach((edge) => {
    const result = results.get(edge.source);
    if (result) {
      inputs[edge.source] = result.output;
    }
  });

  return inputs;
}

/**
 * Executes a single node based on its type
 */
async function executeNode(
  node: Node,
  inputs: Record<string, any>
): Promise<any> {
  const config = node.data.config;

  switch (node.type) {
    case 'http_request':
      return await executeHttpRequest(config as HttpRequestConfig, inputs);

    case 'transform':
      return await executeTransform(config as TransformConfig, inputs);

    case 'filter':
      return await executeFilter(config as FilterConfig, inputs);

    default:
      throw new Error(`Unknown node type: ${node.type}`);
  }
}

/**
 * Finds terminal nodes (nodes with no outgoing edges)
 */
function findTerminalNodes(nodes: Node[], edges: Edge[]): string[] {
  const nodesWithOutgoingEdges = new Set(edges.map((edge) => edge.source));
  return nodes
    .filter((node) => !nodesWithOutgoingEdges.has(node.id))
    .map((node) => node.id);
}

/**
 * Executes the entire workflow
 *
 * @param nodes - All workflow nodes
 * @param edges - All workflow edges
 * @param onNodeStart - Callback called when a node starts executing
 * @param onNodeComplete - Callback called when a node finishes executing
 * @returns Workflow execution result
 */
export async function executeWorkflow(
  nodes: Node[],
  edges: Edge[],
  onNodeStart?: (nodeId: string) => void,
  onNodeComplete?: (nodeId: string, result: ExecutionResult) => void
): Promise<WorkflowExecutionResult> {
  const startTime = performance.now();
  const results = new Map<string, ExecutionResult>();

  try {
    // Validate workflow has nodes
    if (nodes.length === 0) {
      throw new Error('Workflow has no nodes');
    }

    // Get execution order using topological sort
    const executionOrder = topologicalSort(nodes, edges);

    // Execute nodes in topological order
    for (const nodeId of executionOrder) {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) continue;

      // Notify that node is starting
      onNodeStart?.(nodeId);

      const nodeStartTime = performance.now();

      try {
        // Get inputs from upstream nodes
        const inputs = getUpstreamOutputs(nodeId, edges, results);

        // Execute the node
        const output = await executeNode(node, inputs);

        const nodeDuration = performance.now() - nodeStartTime;

        // Create result
        const result: ExecutionResult = {
          nodeId,
          output,
          duration: Math.round(nodeDuration)
        };

        // Store result
        results.set(nodeId, result);

        // Notify that node is complete
        onNodeComplete?.(nodeId, result);
      } catch (error) {
        const nodeDuration = performance.now() - nodeStartTime;

        // Create error result
        const result: ExecutionResult = {
          nodeId,
          output: null,
          duration: Math.round(nodeDuration),
          error: error instanceof Error ? error.message : 'Unknown error'
        };

        // Store error result
        results.set(nodeId, result);

        // Notify that node is complete (with error)
        onNodeComplete?.(nodeId, result);

        // Stop execution on error
        throw error;
      }
    }

    // Find terminal nodes and get their outputs
    const terminalNodeIds = findTerminalNodes(nodes, edges);
    let finalOutput: any = null;

    if (terminalNodeIds.length === 1) {
      // Single terminal node - use its output
      finalOutput = results.get(terminalNodeIds[0])?.output;
    } else if (terminalNodeIds.length > 1) {
      // Multiple terminal nodes - combine outputs
      finalOutput = {};
      terminalNodeIds.forEach((nodeId) => {
        const result = results.get(nodeId);
        if (result) {
          finalOutput[nodeId] = result.output;
        }
      });
    }

    const totalDuration = performance.now() - startTime;

    return {
      success: true,
      results,
      finalOutput,
      totalDuration: Math.round(totalDuration)
    };
  } catch (error) {
    const totalDuration = performance.now() - startTime;

    return {
      success: false,
      results,
      finalOutput: null,
      totalDuration: Math.round(totalDuration)
    };
  }
}