import { useWorkflowStore } from './store/workflowStore';
import { useExecutionStore } from './store/executionStore';
import { executeWorkflow } from './engine/executor';
import NodePalette from './components/NodePalette';
import Canvas from './components/Canvas';
import ConfigPanel from './components/ConfigPanel';
import ResultsPanel from './components/ResultsPanel';

function App() {
  const { nodes, edges, clearWorkflow } = useWorkflowStore();
  const {
    status,
    reset,
    setStatus,
    setCurrentNode,
    setNodeResult,
    setFinalResult,
    setError
  } = useExecutionStore();

  const handleRun = async () => {
    // Validate workflow
    if (nodes.length === 0) {
      setError('Cannot run empty workflow. Add some nodes first.');
      return;
    }

    // Reset execution state
    reset();
    setStatus('running');

    try {
      // Execute workflow with callbacks
      const result = await executeWorkflow(
        nodes,
        edges,
        // onNodeStart callback
        (nodeId) => setCurrentNode(nodeId),
        // onNodeComplete callback
        (nodeId, result) => setNodeResult(nodeId, result)
      );

      // Set final result
      setFinalResult(result);
    } catch (error) {
      // Handle unexpected errors
      setError(error instanceof Error ? error.message : 'Unknown error occurred');
    }
  };

  const handleClear = () => {
    if (confirm('Clear the entire workflow? This cannot be undone.')) {
      clearWorkflow();
      reset();
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-100">
      {/* Toolbar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-gray-800">Workflow Editor</h1>
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {nodes.length} node{nodes.length !== 1 ? 's' : ''}, {edges.length} connection{edges.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleClear}
            disabled={status === 'running'}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Clear
          </button>

          <button
            onClick={handleRun}
            disabled={status === 'running' || nodes.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {status === 'running' ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                Running...
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Run
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Node Palette */}
        <NodePalette />

        {/* Canvas */}
        <Canvas />

        {/* Config Panel */}
        <ConfigPanel />
      </div>

      {/* Results Panel */}
      <ResultsPanel />
    </div>
  );
}

export default App;
