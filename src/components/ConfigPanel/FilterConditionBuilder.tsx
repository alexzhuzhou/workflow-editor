import { useState, useEffect } from 'react';

// Operator definitions
export const OPERATORS = {
  equals: { label: 'equals', symbol: '===' },
  notEquals: { label: 'not equals', symbol: '!==' },
  greaterThan: { label: 'greater than', symbol: '>' },
  lessThan: { label: 'less than', symbol: '<' },
  greaterThanOrEqual: { label: 'greater than or equal', symbol: '>=' },
  lessThanOrEqual: { label: 'less than or equal', symbol: '<=' },
  contains: { label: 'contains', symbol: 'includes' },
  notContains: { label: 'does not contain', symbol: '!includes' },
  startsWith: { label: 'starts with', symbol: 'startsWith' },
  endsWith: { label: 'ends with', symbol: 'endsWith' },
  isEmpty: { label: 'is empty', symbol: 'isEmpty' },
  isNotEmpty: { label: 'is not empty', symbol: 'isNotEmpty' }
} as const;

export type OperatorKey = keyof typeof OPERATORS;

export interface FilterCondition {
  id: string;
  field: string;
  operator: OperatorKey;
  value: string;
  logicalOp?: 'AND' | 'OR';
}

interface FilterConditionBuilderProps {
  conditions: FilterCondition[];
  onChange: (conditions: FilterCondition[]) => void;
}

/**
 * Converts visual conditions to JavaScript expression
 */
export function conditionsToExpression(conditions: FilterCondition[]): string {
  if (conditions.length === 0) return '';

  const expressions = conditions.map((condition) => {
    const { field, operator, value } = condition;
    const op = OPERATORS[operator];

    // Handle special operators
    if (operator === 'isEmpty') {
      return `(!${field} || ${field}.length === 0)`;
    }
    if (operator === 'isNotEmpty') {
      return `(${field} && ${field}.length > 0)`;
    }
    if (operator === 'contains') {
      return `${field}.toLowerCase().includes(${JSON.stringify(value.toLowerCase())})`;
    }
    if (operator === 'notContains') {
      return `!${field}.toLowerCase().includes(${JSON.stringify(value.toLowerCase())})`;
    }
    if (operator === 'startsWith') {
      return `${field}.toLowerCase().startsWith(${JSON.stringify(value.toLowerCase())})`;
    }
    if (operator === 'endsWith') {
      return `${field}.toLowerCase().endsWith(${JSON.stringify(value.toLowerCase())})`;
    }

    // Handle numeric comparisons
    if (['greaterThan', 'lessThan', 'greaterThanOrEqual', 'lessThanOrEqual'].includes(operator)) {
      return `${field} ${op.symbol} ${value}`;
    }

    // Handle equality (with type coercion for strings and numbers)
    if (operator === 'equals' || operator === 'notEquals') {
      // Try to parse as number, otherwise treat as string
      const isNumeric = !isNaN(Number(value));
      const formattedValue = isNumeric ? value : JSON.stringify(value);
      return `${field} ${op.symbol} ${formattedValue}`;
    }

    return `${field} ${op.symbol} ${JSON.stringify(value)}`;
  });

  // Combine with logical operators
  return expressions.reduce((acc, expr, index) => {
    if (index === 0) return expr;
    const logicalOp = conditions[index].logicalOp || 'AND';
    return `${acc} ${logicalOp === 'AND' ? '&&' : '||'} ${expr}`;
  }, '');
}

const FilterConditionBuilder = ({ conditions, onChange }: FilterConditionBuilderProps) => {
  const addCondition = () => {
    const newCondition: FilterCondition = {
      id: crypto.randomUUID(),
      field: 'item.',
      operator: 'equals',
      value: '',
      logicalOp: conditions.length > 0 ? 'AND' : undefined
    };
    onChange([...conditions, newCondition]);
  };

  const updateCondition = (id: string, updates: Partial<FilterCondition>) => {
    onChange(
      conditions.map((condition) =>
        condition.id === id ? { ...condition, ...updates } : condition
      )
    );
  };

  const removeCondition = (id: string) => {
    onChange(conditions.filter((condition) => condition.id !== id));
  };

  // Auto-add first condition if empty
  useEffect(() => {
    if (conditions.length === 0) {
      addCondition();
    }
  }, []);

  return (
    <div className="space-y-3">
      {conditions.map((condition, index) => (
        <div key={condition.id}>
          {/* Logical Operator (AND/OR) for conditions after the first */}
          {index > 0 && (
            <div className="flex items-center gap-2 mb-2">
              <div className="flex-1 h-px bg-gray-300" />
              <select
                value={condition.logicalOp || 'AND'}
                onChange={(e) =>
                  updateCondition(condition.id, { logicalOp: e.target.value as 'AND' | 'OR' })
                }
                className="px-2 py-1 text-xs font-semibold border border-gray-300 rounded bg-white"
              >
                <option value="AND">AND</option>
                <option value="OR">OR</option>
              </select>
              <div className="flex-1 h-px bg-gray-300" />
            </div>
          )}

          {/* Condition Row */}
          <div className="flex items-start gap-2 p-3 bg-gray-50 border border-gray-200 rounded">
            <div className="flex-1 space-y-2">
              {/* Field Input */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Field</label>
                <input
                  type="text"
                  value={condition.field}
                  onChange={(e) => updateCondition(condition.id, { field: e.target.value })}
                  placeholder="item.price"
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Operator Selector */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Operator</label>
                <select
                  value={condition.operator}
                  onChange={(e) =>
                    updateCondition(condition.id, { operator: e.target.value as OperatorKey })
                  }
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(OPERATORS).map(([key, { label }]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Value Input (hidden for isEmpty/isNotEmpty) */}
              {condition.operator !== 'isEmpty' && condition.operator !== 'isNotEmpty' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Value</label>
                  <input
                    type="text"
                    value={condition.value}
                    onChange={(e) => updateCondition(condition.id, { value: e.target.value })}
                    placeholder={
                      ['contains', 'notContains', 'startsWith', 'endsWith'].includes(
                        condition.operator
                      )
                        ? 'text to search'
                        : '100'
                    }
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>

            {/* Remove Button */}
            <button
              onClick={() => removeCondition(condition.id)}
              className="mt-5 p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Remove condition"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      ))}

      {/* Add Condition Button */}
      <button
        onClick={addCondition}
        className="w-full px-3 py-2 text-sm font-medium text-blue-600 border-2 border-dashed border-blue-300 rounded hover:bg-blue-50 transition-colors"
      >
        + Add Condition
      </button>

      {/* Generated Expression Preview */}
      {conditions.length > 0 && conditions[0].field && (
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
          <p className="text-xs font-semibold text-blue-800 mb-1">Generated Expression:</p>
          <code className="text-xs text-blue-700 font-mono break-all">
            {conditionsToExpression(conditions)}
          </code>
        </div>
      )}
    </div>
  );
};

export default FilterConditionBuilder;