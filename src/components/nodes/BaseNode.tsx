import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { useExecutionStore } from '../../store/executionStore';
import { useWorkflowStore } from '../../store/workflowStore';

interface BaseNodeProps {
  id: string;
  data: {
    label: string;
    config: any;
  };
  children?: React.ReactNode;
}

const BaseNode = ({ id, data, children }: BaseNodeProps) => {
  const { currentNodeId, results, status } = useExecutionStore();
  const { selectedNodeId, setSelectedNodeId } = useWorkflowStore();

  // Determine node execution state
  const isExecuting = status === 'running' && currentNodeId === id;
  const result = results.get(id);
  const hasError = result?.error !== undefined;
  const isCompleted = result && !hasError;
  const isSelected = selectedNodeId === id;

  // Determine border color based on state
  const getBorderColor = () => {
    if (hasError) return 'border-red-500';
    if (isCompleted) return 'border-green-500';
    if (isSelected) return 'border-blue-500';
    return 'border-gray-300';
  };

  // Determine background color
  const getBackgroundColor = () => {
    if (hasError) return 'bg-red-50';
    if (isCompleted) return 'bg-green-50';
    return 'bg-white';
  };

  return (
    <div
      className={`
        rounded-lg border-2 ${getBorderColor()} ${getBackgroundColor()}
        shadow-md min-w-[200px] transition-all duration-200
        ${isSelected ? 'ring-2 ring-blue-300' : ''}
      `}
      onClick={() => setSelectedNodeId(id)}
    >
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 !bg-gray-400 border-2 border-white"
      />

      {/* Node Header */}
      <div className="px-4 py-2 border-b border-gray-200 bg-gray-50 rounded-t-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm text-gray-700">{data.label}</span>

          {/* Execution State Indicators */}
          {isExecuting && (
            <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
          )}
          {isCompleted && (
            <svg className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          )}
          {hasError && (
            <svg className="h-4 w-4 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
        </div>
      </div>

      {/* Node Content */}
      <div className="px-4 py-3">
        {children}
      </div>

      {/* Error Display */}
      {hasError && (
        <div className="px-4 py-2 bg-red-100 border-t border-red-200 rounded-b-md">
          <p className="text-xs text-red-700 font-mono">{result.error}</p>
        </div>
      )}

      {/* Execution Duration */}
      {result && !hasError && (
        <div className="px-4 py-1 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 rounded-b-md">
          Executed in {result.duration}ms
        </div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-gray-400 border-2 border-white"
      />
    </div>
  );
};

export default memo(BaseNode);