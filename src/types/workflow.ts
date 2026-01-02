// Core type definitions for the workflow editor

export type NodeType = 'http_request' | 'transform' | 'filter';

// HTTP Request Node Configuration
export interface HttpRequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  headers: Record<string, string>;
  body?: string;
}

// Transform Node Configuration
export interface TransformConfig {
  expression: string;
}

// Filter Condition (for visual builder)
export interface FilterCondition {
  id: string;
  field: string;
  operator: string;
  value: string;
  logicalOp?: 'AND' | 'OR';
}

// Filter Node Configuration
export interface FilterConfig {
  mode: 'array' | 'object';
  condition?: string;
  keepFields?: string[];
  removeFields?: string[];
  // Visual builder support
  conditions?: FilterCondition[];
  isAdvancedMode?: boolean;
}

// Union type for all node configurations
export type NodeConfig = HttpRequestConfig | TransformConfig | FilterConfig;

// Execution result for a single node
export interface ExecutionResult {
  nodeId: string;
  output: any;
  duration: number;
  error?: string;
}

// Overall workflow execution result
export interface WorkflowExecutionResult {
  success: boolean;
  results: Map<string, ExecutionResult>;
  finalOutput: any;
  totalDuration: number;
}
