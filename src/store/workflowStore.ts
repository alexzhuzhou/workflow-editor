import { create } from 'zustand';
import { addEdge, applyNodeChanges, applyEdgeChanges } from 'reactflow';
import type { Node, Edge, NodeChange, EdgeChange, Connection } from 'reactflow';
import type { NodeType, NodeConfig, HttpRequestConfig, TransformConfig, FilterConfig } from '../types/workflow';

// Helper function to create default configurations for each node type
const createDefaultConfig = (type: NodeType): NodeConfig => {
  switch (type) {
    case 'http_request':
      return {
        method: 'GET',
        url: '',
        headers: {}
      } as HttpRequestConfig;
    case 'transform':
      return {
        expression: ''
      } as TransformConfig;
    case 'filter':
      return {
        mode: 'array',
        condition: '',
        conditions: [],
        isAdvancedMode: false
      } as FilterConfig;
  }
};

// Workflow state interface
interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;

  // Node operations
  addNode: (type: NodeType, position: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, config: NodeConfig) => void;
  deleteNode: (nodeId: string) => void;
  setSelectedNodeId: (nodeId: string | null) => void;

  // React Flow change handlers
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;

  // Workflow operations
  clearWorkflow: () => void;
  loadWorkflow: (nodes: Node[], edges: Edge[]) => void;
}

// Create the Zustand store
export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,

  addNode: (type: NodeType, position: { x: number; y: number }) => {
    const newNode: Node = {
      id: crypto.randomUUID(),
      type,
      position,
      data: {
        label: type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        config: createDefaultConfig(type)
      }
    };

    set({ nodes: [...get().nodes, newNode] });
  },

  updateNodeConfig: (nodeId: string, config: NodeConfig) => {
    set({
      nodes: get().nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, config } }
          : node
      )
    });
  },

  deleteNode: (nodeId: string) => {
    set({
      nodes: get().nodes.filter((node) => node.id !== nodeId),
      edges: get().edges.filter(
        (edge) => edge.source !== nodeId && edge.target !== nodeId
      ),
      selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId
    });
  },

  setSelectedNodeId: (nodeId: string | null) => {
    set({ selectedNodeId: nodeId });
  },

  onNodesChange: (changes: NodeChange[]) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes: EdgeChange[]) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection: Connection) => {
    set({ edges: addEdge(connection, get().edges) });
  },

  clearWorkflow: () => {
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null
    });
  },

  loadWorkflow: (nodes: Node[], edges: Edge[]) => {
    set({
      nodes,
      edges,
      selectedNodeId: null
    });
  }
}));
