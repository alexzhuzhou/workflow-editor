import { memo } from 'react';
import type { NodeProps } from 'reactflow';
import BaseNode from './BaseNode';
import type { HttpRequestConfig } from '../../types/workflow';

const HttpRequestNode = ({ id, data }: NodeProps) => {
  const config = data.config as HttpRequestConfig;

  return (
    <BaseNode id={id} data={data}>
      <div className="space-y-2">
        {/* Method Badge */}
        <div className="flex items-center gap-2">
          <span className={`
            px-2 py-1 text-xs font-bold rounded
            ${config.method === 'GET' ? 'bg-blue-100 text-blue-700' : ''}
            ${config.method === 'POST' ? 'bg-green-100 text-green-700' : ''}
            ${config.method === 'PUT' ? 'bg-yellow-100 text-yellow-700' : ''}
            ${config.method === 'DELETE' ? 'bg-red-100 text-red-700' : ''}
          `}>
            {config.method}
          </span>
        </div>

        {/* URL Display */}
        {config.url && (
          <div className="text-xs text-gray-600 font-mono truncate max-w-[180px]" title={config.url}>
            {config.url}
          </div>
        )}

        {/* Headers Count */}
        {Object.keys(config.headers || {}).length > 0 && (
          <div className="text-xs text-gray-500">
            {Object.keys(config.headers).length} header(s)
          </div>
        )}

        {/* Body Indicator */}
        {config.body && (
          <div className="text-xs text-gray-500">
            Has request body
          </div>
        )}

        {/* Empty State */}
        {!config.url && (
          <div className="text-xs text-gray-400 italic">
            Not configured
          </div>
        )}
      </div>
    </BaseNode>
  );
};

export default memo(HttpRequestNode);