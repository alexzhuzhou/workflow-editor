/**
 * Context available to expressions
 */
export interface ExpressionContext {
  input?: any;    // Single upstream output (for linear flows)
  inputs?: Record<string, any>;  // All upstream outputs keyed by node ID
  item?: any;     // Current array element (for filter operations)
}

/**
 * Evaluates a JavaScript expression with the provided context
 * Uses Function constructor to create a sandboxed evaluation environment
 *
 * @param expression - JavaScript expression to evaluate
 * @param context - Variables available in the expression scope
 * @returns The result of evaluating the expression
 */
export function evaluateExpression(
  expression: string,
  context: ExpressionContext
): any {
  // Create a function with all context variables in scope
  // The expression is wrapped in a return statement
  const fn = new Function(
    'input',
    'inputs',
    'item',
    `"use strict"; return (${expression})`
  );

  // Execute the function with the context values
  return fn(context.input, context.inputs, context.item);
}