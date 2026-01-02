import { create } from 'zustand';
import type { ExecutionResult, WorkflowExecutionResult } from '../types/workflow';

// Execution state type
type ExecutionStatus = 'idle' | 'running' | 'success' | 'error';

// Execution state interface
interface ExecutionState {
  status: ExecutionStatus;
  currentNodeId: string | null;
  results: Map<string, ExecutionResult>;
  finalOutput: any;
  totalDuration: number;
  error?: string;

  // Actions
  setStatus: (status: ExecutionStatus) => void;
  setCurrentNode: (nodeId: string | null) => void;
  setNodeResult: (nodeId: string, result: ExecutionResult) => void;
  setFinalResult: (result: WorkflowExecutionResult) => void;
  setError: (error: string) => void;
  reset: () => void;
}

// Create the execution store
export const useExecutionStore = create<ExecutionState>((set) => ({
  status: 'idle',
  currentNodeId: null,
  results: new Map(),
  finalOutput: null,
  totalDuration: 0,
  error: undefined,

  setStatus: (status: ExecutionStatus) => {
    set({ status });
  },

  setCurrentNode: (nodeId: string | null) => {
    set({ currentNodeId: nodeId });
  },

  setNodeResult: (nodeId: string, result: ExecutionResult) => {
    set((state) => {
      const newResults = new Map(state.results);
      newResults.set(nodeId, result);
      return { results: newResults };
    });
  },

  setFinalResult: (result: WorkflowExecutionResult) => {
    set({
      status: result.success ? 'success' : 'error',
      currentNodeId: null,
      results: result.results,
      finalOutput: result.finalOutput,
      totalDuration: result.totalDuration,
      error: result.success ? undefined : 'Workflow execution failed'
    });
  },

  setError: (error: string) => {
    set({
      status: 'error',
      currentNodeId: null,
      error
    });
  },

  reset: () => {
    set({
      status: 'idle',
      currentNodeId: null,
      results: new Map(),
      finalOutput: null,
      totalDuration: 0,
      error: undefined
    });
  }
}));
