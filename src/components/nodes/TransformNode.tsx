import { memo } from 'react';
import type { NodeProps } from 'reactflow';
import BaseNode from './BaseNode';
import type { TransformConfig } from '../../types/workflow';

const TransformNode = ({ id, data }: NodeProps) => {
  const config = data.config as TransformConfig;

  // Get a preview of the expression (first 50 chars)
  const getExpressionPreview = () => {
    if (!config.expression) return null;
    const preview = config.expression.trim();
    if (preview.length > 50) {
      return preview.substring(0, 50) + '...';
    }
    return preview;
  };

  const preview = getExpressionPreview();

  return (
    <BaseNode id={id} data={data}>
      <div className="space-y-2">
        {/* Transform Icon */}
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
          <span className="text-xs font-semibold text-purple-700">Transform</span>
        </div>

        {/* Expression Preview */}
        {preview && (
          <div className="bg-gray-50 border border-gray-200 rounded p-2">
            <code className="text-xs text-gray-700 font-mono break-all">
              {preview}
            </code>
          </div>
        )}

        {/* Empty State */}
        {!preview && (
          <div className="text-xs text-gray-400 italic">
            No expression defined
          </div>
        )}
      </div>
    </BaseNode>
  );
};

export default memo(TransformNode);