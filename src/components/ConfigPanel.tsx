import { useState, useEffect } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import type {
  HttpRequestConfig,
  TransformConfig,
  FilterConfig,
  NodeConfig,
  FilterCondition
} from '../types/workflow';
import FilterConditionBuilder, { conditionsToExpression } from './ConfigPanel/FilterConditionBuilder';

const ConfigPanel = () => {
  const { nodes, selectedNodeId, updateNodeConfig, deleteNode } = useWorkflowStore();

  const selectedNode = nodes.find((node) => node.id === selectedNodeId);

  if (!selectedNode) {
    return (
      <div className="w-80 bg-gray-50 border-l border-gray-200 p-4">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Configuration</h2>
        <div className="text-sm text-gray-500 italic">
          Select a node to configure it
        </div>
      </div>
    );
  }

  const handleConfigChange = (newConfig: NodeConfig) => {
    updateNodeConfig(selectedNode.id, newConfig);
  };

  const handleDelete = () => {
    deleteNode(selectedNode.id);
  };

  return (
    <div className="w-80 bg-gray-50 border-l border-gray-200 p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800">Configuration</h2>
        <button
          onClick={handleDelete}
          className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
        >
          Delete
        </button>
      </div>

      <div className="mb-4 pb-4 border-b border-gray-200">
        <div className="text-sm font-semibold text-gray-700">{selectedNode.data.label}</div>
        <div className="text-xs text-gray-500">ID: {selectedNode.id.slice(0, 8)}...</div>
      </div>

      {selectedNode.type === 'http_request' && (
        <HttpRequestConfigForm
          config={selectedNode.data.config as HttpRequestConfig}
          onChange={handleConfigChange}
        />
      )}

      {selectedNode.type === 'transform' && (
        <TransformConfigForm
          config={selectedNode.data.config as TransformConfig}
          onChange={handleConfigChange}
        />
      )}

      {selectedNode.type === 'filter' && (
        <FilterConfigForm
          config={selectedNode.data.config as FilterConfig}
          onChange={handleConfigChange}
        />
      )}
    </div>
  );
};

// HTTP Request Configuration Form
interface HttpRequestConfigFormProps {
  config: HttpRequestConfig;
  onChange: (config: HttpRequestConfig) => void;
}

const HttpRequestConfigForm = ({ config, onChange }: HttpRequestConfigFormProps) => {
  const [headers, setHeaders] = useState(JSON.stringify(config.headers || {}, null, 2));

  useEffect(() => {
    setHeaders(JSON.stringify(config.headers || {}, null, 2));
  }, [config.headers]);

  const handleHeadersChange = (value: string) => {
    setHeaders(value);
    try {
      const parsed = JSON.parse(value);
      onChange({ ...config, headers: parsed });
    } catch {
      // Invalid JSON, don't update
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
        <select
          value={config.method}
          onChange={(e) => onChange({ ...config, method: e.target.value as any })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
        <input
          type="text"
          value={config.url}
          onChange={(e) => onChange({ ...config, url: e.target.value })}
          placeholder="https://api.example.com/data"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Headers (JSON)
        </label>
        <textarea
          value={headers}
          onChange={(e) => handleHeadersChange(e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
          placeholder='{"Content-Type": "application/json"}'
        />
      </div>

      {(config.method === 'POST' || config.method === 'PUT') && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Body (JSON)
          </label>
          <textarea
            value={config.body || ''}
            onChange={(e) => onChange({ ...config, body: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            placeholder='{"key": "value"}'
          />
        </div>
      )}
    </div>
  );
};

// Transform Configuration Form
interface TransformConfigFormProps {
  config: TransformConfig;
  onChange: (config: TransformConfig) => void;
}

const TransformConfigForm = ({ config, onChange }: TransformConfigFormProps) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Expression
        </label>
        <textarea
          value={config.expression}
          onChange={(e) => onChange({ expression: e.target.value })}
          rows={8}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
          placeholder="{ result: input.value * 2 }"
        />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded p-3">
        <p className="text-xs text-blue-800 mb-2">
          <strong>Available variables:</strong>
        </p>
        <ul className="text-xs text-blue-700 space-y-1">
          <li><code className="bg-blue-100 px-1 rounded">input</code> - Single upstream output</li>
          <li><code className="bg-blue-100 px-1 rounded">inputs</code> - All upstream outputs (by node ID)</li>
        </ul>
        <p className="text-xs text-blue-800 mt-2">
          <strong>Example:</strong>
        </p>
        <code className="text-xs text-blue-700 block mt-1">
          {`{ season: input.temp > 20 ? 'summer' : 'winter' }`}
        </code>
      </div>
    </div>
  );
};

// Filter Configuration Form
interface FilterConfigFormProps {
  config: FilterConfig;
  onChange: (config: FilterConfig) => void;
}

const FilterConfigForm = ({ config, onChange }: FilterConfigFormProps) => {
  const [keepFieldsText, setKeepFieldsText] = useState(
    (config.keepFields || []).join(', ')
  );
  const [removeFieldsText, setRemoveFieldsText] = useState(
    (config.removeFields || []).join(', ')
  );

  // Track whether user is in advanced mode
  const isAdvanced = config.isAdvancedMode ?? false;

  useEffect(() => {
    setKeepFieldsText((config.keepFields || []).join(', '));
    setRemoveFieldsText((config.removeFields || []).join(', '));
  }, [config.keepFields, config.removeFields]);

  const handleKeepFieldsChange = (value: string) => {
    setKeepFieldsText(value);
    const fields = value
      .split(',')
      .map((f) => f.trim())
      .filter((f) => f.length > 0);
    onChange({ ...config, keepFields: fields });
  };

  const handleRemoveFieldsChange = (value: string) => {
    setRemoveFieldsText(value);
    const fields = value
      .split(',')
      .map((f) => f.trim())
      .filter((f) => f.length > 0);
    onChange({ ...config, removeFields: fields });
  };

  // Handle visual builder condition changes
  const handleConditionsChange = (conditions: FilterCondition[]) => {
    const expression = conditionsToExpression(conditions);
    onChange({
      ...config,
      conditions,
      condition: expression
    });
  };

  // Toggle between simple and advanced mode
  const toggleMode = () => {
    if (!isAdvanced && config.conditions && config.conditions.length > 0) {
      // Switching to advanced: generate expression from conditions
      const expression = conditionsToExpression(config.conditions);
      onChange({
        ...config,
        condition: expression,
        isAdvancedMode: true
      });
    } else {
      // Switching to simple: keep existing conditions or create empty
      onChange({
        ...config,
        isAdvancedMode: !isAdvanced
      });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
        <select
          value={config.mode}
          onChange={(e) => onChange({ ...config, mode: e.target.value as 'array' | 'object' })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="array">Array</option>
          <option value="object">Object</option>
        </select>
      </div>

      {config.mode === 'array' && (
        <>
          {/* Simple/Advanced Toggle */}
          <div className="flex items-center justify-between p-2 bg-gray-100 rounded">
            <span className="text-xs font-medium text-gray-700">
              {isAdvanced ? 'Advanced Mode' : 'Simple Mode'}
            </span>
            <button
              onClick={toggleMode}
              className="px-3 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded transition-colors"
            >
              Switch to {isAdvanced ? 'Simple' : 'Advanced'}
            </button>
          </div>

          {/* Simple Mode: Visual Builder */}
          {!isAdvanced && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter Conditions
              </label>
              <FilterConditionBuilder
                conditions={config.conditions || []}
                onChange={handleConditionsChange}
              />
            </div>
          )}

          {/* Advanced Mode: Raw Expression */}
          {isAdvanced && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Condition (JavaScript)
              </label>
              <textarea
                value={config.condition || ''}
                onChange={(e) => onChange({ ...config, condition: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
                placeholder="item.price < 100"
              />
              <p className="text-xs text-gray-500 mt-1">
                Use <code className="bg-gray-100 px-1 rounded">item</code> to reference each array element
              </p>
            </div>
          )}
        </>
      )}

      {config.mode === 'object' && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Keep Fields (comma-separated)
            </label>
            <input
              type="text"
              value={keepFieldsText}
              onChange={(e) => handleKeepFieldsChange(e.target.value)}
              placeholder="id, name, email"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Remove Fields (comma-separated)
            </label>
            <input
              type="text"
              value={removeFieldsText}
              onChange={(e) => handleRemoveFieldsChange(e.target.value)}
              placeholder="password, secret"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <p className="text-xs text-gray-500">
            Use either keep or remove fields, not both
          </p>
        </>
      )}

      <div className="bg-orange-50 border border-orange-200 rounded p-3">
        <p className="text-xs text-orange-800">
          <strong>Tip:</strong> {config.mode === 'array'
            ? 'Filter arrays by evaluating a condition for each item'
            : 'Filter object properties by keeping or removing specific fields'
          }
        </p>
      </div>
    </div>
  );
};

export default ConfigPanel;