import { useState } from 'react';
import { useExecutionStore } from '../store/executionStore';

const ResultsPanel = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { status, results, finalOutput, totalDuration, error } = useExecutionStore();

  // Don't show panel if idle
  if (status === 'idle') {
    return null;
  }

  return (
    <div className="border-t border-gray-200 bg-white">
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200 cursor-pointer hover:bg-gray-100"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-gray-800">Results</h3>

          {/* Status Badge */}
          {status === 'running' && (
            <span className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">
              <div className="animate-spin h-3 w-3 border-2 border-blue-600 border-t-transparent rounded-full" />
              Running
            </span>
          )}
          {status === 'success' && (
            <span className="flex items-center gap-1 px-2 py-1 text-xs bg-green-100 text-green-700 rounded">
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Success
            </span>
          )}
          {status === 'error' && (
            <span className="flex items-center gap-1 px-2 py-1 text-xs bg-red-100 text-red-700 rounded">
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Error
            </span>
          )}

          {/* Duration */}
          {(status === 'success' || status === 'error') && (
            <span className="text-xs text-gray-500">
              {totalDuration}ms
            </span>
          )}
        </div>

        {/* Collapse Toggle */}
        <button className="text-gray-500 hover:text-gray-700">
          {isCollapsed ? (
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          ) : (
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          )}
        </button>
      </div>

      {/* Content */}
      {!isCollapsed && (
        <div className="p-4 max-h-96 overflow-y-auto">
          {/* Error Display */}
          {status === 'error' && error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
              <p className="text-sm font-semibold text-red-800 mb-1">Error:</p>
              <p className="text-sm text-red-700 font-mono">{error}</p>
            </div>
          )}

          {/* Node Results */}
          {results.size > 0 && (
            <div className="mb-4">
              <h4 className="text-xs font-semibold text-gray-700 mb-2">Node Results:</h4>
              <div className="space-y-2">
                {Array.from(results.entries()).map(([nodeId, result]) => (
                  <div
                    key={nodeId}
                    className={`p-3 rounded border ${
                      result.error
                        ? 'bg-red-50 border-red-200'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-gray-700">
                        {nodeId.slice(0, 8)}...
                      </span>
                      <span className="text-xs text-gray-500">{result.duration}ms</span>
                    </div>

                    {result.error ? (
                      <div className="text-xs text-red-700 font-mono">{result.error}</div>
                    ) : (
                      <pre className="text-xs text-gray-700 font-mono overflow-x-auto">
                        {JSON.stringify(result.output, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Final Output */}
          {status === 'success' && finalOutput !== null && (
            <div>
              <h4 className="text-xs font-semibold text-gray-700 mb-2">Final Output:</h4>
              <div className="p-3 bg-green-50 border border-green-200 rounded">
                <pre className="text-xs text-gray-800 font-mono overflow-x-auto">
                  {JSON.stringify(finalOutput, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ResultsPanel;