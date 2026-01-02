import { memo } from 'react';
import type { NodeProps } from 'reactflow';
import BaseNode from './BaseNode';
import type { FilterConfig } from '../../types/workflow';

const FilterNode = ({ id, data }: NodeProps) => {
  const config = data.config as FilterConfig;

  // Get a preview of the condition (first 40 chars)
  const getConditionPreview = () => {
    if (!config.condition) return null;
    const preview = config.condition.trim();
    if (preview.length > 40) {
      return preview.substring(0, 40) + '...';
    }
    return preview;
  };

  const conditionPreview = getConditionPreview();

  return (
    <BaseNode id={id} data={data}>
      <div className="space-y-2">
        {/* Filter Icon and Mode */}
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          <span className="text-xs font-semibold text-orange-700">
            Filter ({config.mode})
          </span>
        </div>

        {/* Array Mode - Condition */}
        {config.mode === 'array' && conditionPreview && (
          <div className="bg-gray-50 border border-gray-200 rounded p-2">
            <div className="text-xs text-gray-500 mb-1">Condition:</div>
            <code className="text-xs text-gray-700 font-mono break-all">
              {conditionPreview}
            </code>
          </div>
        )}

        {/* Object Mode - Keep Fields */}
        {config.mode === 'object' && config.keepFields && config.keepFields.length > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded p-2">
            <div className="text-xs text-gray-500 mb-1">Keep fields:</div>
            <div className="flex flex-wrap gap-1">
              {config.keepFields.map((field, idx) => (
                <span key={idx} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                  {field}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Object Mode - Remove Fields */}
        {config.mode === 'object' && config.removeFields && config.removeFields.length > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded p-2">
            <div className="text-xs text-gray-500 mb-1">Remove fields:</div>
            <div className="flex flex-wrap gap-1">
              {config.removeFields.map((field, idx) => (
                <span key={idx} className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">
                  {field}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {config.mode === 'array' && !conditionPreview && (
          <div className="text-xs text-gray-400 italic">
            No condition defined
          </div>
        )}
        {config.mode === 'object' &&
         (!config.keepFields || config.keepFields.length === 0) &&
         (!config.removeFields || config.removeFields.length === 0) && (
          <div className="text-xs text-gray-400 italic">
            No fields specified
          </div>
        )}
      </div>
    </BaseNode>
  );
};

export default memo(FilterNode);