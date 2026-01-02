import type { TransformConfig } from '../../types/workflow';
import { evaluateExpression, type ExpressionContext } from '../expressionEvaluator';

/**
 * Executes a transform operation by evaluating a JavaScript expression
 *
 * @param config - Transform configuration containing the expression
 * @param inputs - Upstream node outputs keyed by node ID
 * @returns The result of evaluating the transform expression
 */
export async function executeTransform(
  config: TransformConfig,
  inputs: Record<string, any>
): Promise<any> {
  const { expression } = config;

  // Validate expression
  if (!expression || expression.trim() === '') {
    throw new Error('Expression is required for transform');
  }

  // Prepare context based on number of inputs
  const inputKeys = Object.keys(inputs);
  let context: ExpressionContext;

  if (inputKeys.length === 1) {
    // Single input: provide BOTH 'input' and 'inputs'
    // This allows users to use either variable name
    context = {
      input: inputs[inputKeys[0]],
      inputs: inputs
    };
  } else if (inputKeys.length > 1) {
    // Multiple inputs: only 'inputs'
    context = { inputs };
  } else {
    // No inputs (start node)
    context = {};
  }

  try {
    // Evaluate the expression with the prepared context
    const result = evaluateExpression(expression, context);
    return result;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Transform expression failed: ${error.message}`);
    }
    throw new Error('Transform expression failed with unknown error');
  }
}