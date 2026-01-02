import type { FilterConfig } from '../../types/workflow';
import { evaluateExpression } from '../expressionEvaluator';

/**
 * Executes a filter operation on arrays or objects
 *
 * @param config - Filter configuration
 * @param inputs - Upstream node outputs keyed by node ID
 * @returns Filtered data
 */
export async function executeFilter(
  config: FilterConfig,
  inputs: Record<string, any>
): Promise<any> {
  const { mode, condition, keepFields, removeFields } = config;

  // Get the input data (assumes single upstream input)
  const inputKeys = Object.keys(inputs);
  if (inputKeys.length === 0) {
    throw new Error('Filter node requires at least one input');
  }

  const input = inputKeys.length === 1 ? inputs[inputKeys[0]] : inputs;

  if (mode === 'array') {
    // Array filtering mode
    if (!condition || condition.trim() === '') {
      throw new Error('Condition is required for array filtering');
    }

    if (!Array.isArray(input)) {
      throw new Error('Input must be an array for array filtering mode');
    }

    try {
      // Filter the array using the condition
      const result = input.filter((item) => {
        // Evaluate condition with item in context
        const conditionResult = evaluateExpression(condition, {
          input,    // Full array
          inputs,   // All upstream outputs
          item      // Current item being filtered
        });
        return Boolean(conditionResult);
      });

      return result;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Array filter condition failed: ${error.message}`);
      }
      throw new Error('Array filter condition failed with unknown error');
    }
  } else {
    // Object filtering mode
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new Error('Input must be an object for object filtering mode');
    }

    if (keepFields && keepFields.length > 0) {
      // Keep only specified fields
      const result: Record<string, any> = {};
      keepFields.forEach((field) => {
        if (field in input) {
          result[field] = input[field];
        }
      });
      return result;
    } else if (removeFields && removeFields.length > 0) {
      // Remove specified fields
      const result = { ...input };
      removeFields.forEach((field) => {
        delete result[field];
      });
      return result;
    } else {
      throw new Error('Either keepFields or removeFields must be specified for object filtering');
    }
  }
}